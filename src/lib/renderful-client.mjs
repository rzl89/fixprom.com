/**
 * Renderful BYOK client (https://renderful.ai/docs).
 * Uses only the server-side user API key. Generation is asynchronous:
 * POST /generations returns a task id, then GET /generations/:id is polled.
 * Media inputs must be public http(s) URLs; data URIs/base64 are rejected upstream.
 */
export const RENDERFUL_BASE_URL = 'https://api.renderful.ai/api/v1';
export const DEFAULT_RENDERFUL_IMAGE_MODEL = 'flux-schnell';

export class RenderfulApiError extends Error {
  constructor(message, status = 502, code = 'RENDERFUL_API_ERROR') {
    super(message);
    this.name = 'RenderfulApiError';
    this.status = status;
    this.code = code;
  }
}

function getFetch(fetchImpl) {
  const fn = fetchImpl || globalThis.fetch;
  if (typeof fn !== 'function') throw new RenderfulApiError('Layanan Renderful tidak tersedia.', 503, 'RENDERFUL_UNAVAILABLE');
  return fn;
}

async function renderfulRequest(apiKey, path, { method = 'GET', body, fetchImpl, timeoutMs = 25_000 } = {}) {
  const key = String(apiKey || '').trim();
  if (!key) throw new RenderfulApiError('API key Renderful belum dihubungkan.', 401, 'RENDERFUL_KEY_MISSING');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await getFetch(fetchImpl)(`${RENDERFUL_BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: 'error',
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error?.name === 'AbortError' || error?.name === 'TimeoutError';
    throw new RenderfulApiError(
      timedOut ? 'Renderful tidak merespons dalam batas waktu.' : 'Tidak dapat terhubung ke Renderful.',
      timedOut ? 504 : 502,
      timedOut ? 'RENDERFUL_TIMEOUT' : 'RENDERFUL_NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = {}; }
  if (!response.ok) {
    const message = (data && typeof data === 'object' && (data.error?.message || data.error || data.message)) || `Renderful menolak permintaan (HTTP ${response.status}).`;
    throw new RenderfulApiError(String(message), response.status === 401 || response.status === 403 ? 401 : response.status === 429 ? 429 : 502, response.status === 401 || response.status === 403 ? 'RENDERFUL_KEY_REJECTED' : response.status === 429 ? 'RENDERFUL_RATE_LIMITED' : 'RENDERFUL_UPSTREAM_ERROR');
  }
  return data && typeof data === 'object' ? data : {};
}

export async function verifyRenderfulKey(apiKey, fetchImpl) {
  const prefix = String(apiKey || '').trim().slice(0, 3).toLowerCase();
  const path = prefix === 'rf_' ? '/agents/balance' : '/account/balance';
  try {
    const data = await renderfulRequest(apiKey, path, { fetchImpl });
    const balance = data.balance ?? data.remaining ?? data.credits ?? data.amount ?? null;
    return { ok: true, verifiedEndpoint: `${RENDERFUL_BASE_URL}${path}`, balance };
  } catch (error) {
    return { ok: false, status: error?.status || 502, message: error?.message || 'Renderful API key tidak dapat diverifikasi.' };
  }
}

function normalizeModelList(payload) {
  const raw = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.models) ? payload.models : Array.isArray(payload?.items) ? payload.items : [];
  const seen = new Set();
  const models = [];
  for (const item of raw) {
    const id = typeof item === 'string' ? item : String(item?.id || item?.model || item?.model_id || item?.slug || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    models.push({
      id,
      name: String(item?.name || item?.display_name || item?.title || id),
      provider: String(item?.provider || item?.vendor || item?.family || ''),
      type: String(item?.type || item?.mode || ''),
      price: item?.price ?? item?.pricing ?? null,
    });
  }
  return models;
}

export async function listRenderfulModels(apiKey, type, fetchImpl) {
  const safeType = String(type || 'text-to-image').trim();
  const payload = await renderfulRequest(apiKey, `/models?type=${encodeURIComponent(safeType)}`, { fetchImpl });
  return normalizeModelList(payload);
}

export async function createRenderfulGeneration(apiKey, requestBody, fetchImpl) {
  const body = requestBody && typeof requestBody === 'object' ? requestBody : {};
  if (!body.type || !body.model) throw new RenderfulApiError('type dan model Renderful wajib diisi.', 400, 'RENDERFUL_INVALID_REQUEST');
  const data = await renderfulRequest(apiKey, '/generations', { method: 'POST', body, fetchImpl });
  const taskId = String(data.id || data.task_id || data.taskId || data.generation_id || '').trim();
  if (!taskId) throw new RenderfulApiError('Renderful tidak mengembalikan ID tugas.', 502, 'RENDERFUL_INVALID_RESPONSE');
  return { id: taskId, status: normalizeRenderfulStatus(data.status), outputs: normalizeOutputs(data.outputs), raw: data };
}

export function normalizeRenderfulStatus(status) {
  const value = String(status || '').toLowerCase();
  if (value === 'completed' || value === 'succeeded' || value === 'success') return 'completed';
  if (value === 'failed' || value === 'error' || value === 'cancelled' || value === 'canceled') return 'failed';
  if (value === 'processing' || value === 'running') return 'processing';
  return 'queued';
}

export function normalizeOutputs(outputs) {
  if (!Array.isArray(outputs)) return [];
  return outputs.map((item) => typeof item === 'string' ? item : item?.url || item?.output_url || item?.uri || '').filter((url) => /^https:\/\//i.test(url));
}

export async function getRenderfulGeneration(apiKey, taskId, fetchImpl) {
  const id = String(taskId || '').trim();
  if (!/^[A-Za-z0-9_-]{3,200}$/.test(id)) throw new RenderfulApiError('ID tugas Renderful tidak valid.', 400, 'RENDERFUL_INVALID_TASK_ID');
  const data = await renderfulRequest(apiKey, `/generations/${encodeURIComponent(id)}`, { fetchImpl });
  const errorValue = data.error;
  const errorMessage = typeof errorValue === 'string' ? errorValue : errorValue?.message || data.message || '';
  return {
    id,
    status: normalizeRenderfulStatus(data.status),
    outputs: normalizeOutputs(data.outputs),
    error: errorMessage ? String(errorMessage).slice(0, 300) : null,
  };
}
