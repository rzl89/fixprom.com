import { randomBytes, randomUUID, createHash } from 'node:crypto';

export function identifier(value) {
  return typeof value === 'string' && /^[a-z0-9_.:-]{1,120}$/i.test(value) && !/sk-|AIza|AQ\.|fxp_/i.test(value)
    ? value
    : null;
}

function count(n) {
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function isGeminiGenerateUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[^/:]+:generateContent/i.test(url)
  );
}

function geminiModelFromUrl(url) {
  const m = /\/models\/([^/:]+):generateContent/i.exec(String(url || ''));
  return m ? decodeURIComponent(m[1]) : null;
}

export function reportedUsage(body) {
  // Google Gemini native REST response
  if (body?.usageMetadata || Array.isArray(body?.candidates)) {
    const gm = body?.usageMetadata;
    const input = count(gm?.promptTokenCount);
    const candidates = count(gm?.candidatesTokenCount);
    const thoughts = count(gm?.thoughtsTokenCount);
    const output = candidates == null ? null : candidates + (thoughts ?? 0);
    const cached = count(gm?.cachedContentTokenCount);
    const parts = Array.isArray(body?.candidates)
      ? body.candidates.flatMap(candidate=>candidate?.content?.parts || []) : [];
    const inlineImages = parts.filter(p => p?.inlineData?.data && /^image\//i.test(p?.inlineData?.mimeType || '')).length;
    return {
      actual_model: identifier(body?.modelVersion),
      image_model: inlineImages > 0 ? identifier(body?.modelVersion) : null,
      input_tokens: input,
      cached_tokens: cached,
      output_tokens: output,
      total_tokens: count(gm?.totalTokenCount) ?? (input != null && output != null ? input + output : null),
      images: inlineImages,
    };
  }

  const u = body?.usage;
  const input = count(u?.input_tokens ?? u?.prompt_tokens);
  const output = count(u?.output_tokens ?? u?.completion_tokens);
  const images = Array.isArray(body?.output)
    ? body.output.filter((x) => x?.type === 'image_generation_call')
    : [];
  return {
    actual_model: identifier(body?.model),
    image_model: identifier(
      images[0]?.model || body?.tools?.find?.((x) => x?.type === 'image_generation')?.model,
    ),
    input_tokens: input,
    cached_tokens: count(u?.input_tokens_details?.cached_tokens ?? u?.prompt_tokens_details?.cached_tokens),
    output_tokens: output,
    total_tokens: count(u?.total_tokens) ?? (input != null && output != null ? input + output : null),
    images: Array.isArray(body?.output)
      ? images.filter((x) => x.result).length
      : Array.isArray(body?.choices)
        ? 0
        : Array.isArray(body?.data) ? body.data.filter(item=>item?.b64_json || item?.url).length : null,
  };
}

// A request attempt has a stable row ID. A provider call cannot be dispatched until
// its pending row is recorded.
// If completion cannot be written, the pending row remains as a reconciliation marker.
const ADMIN_SOURCES = new Set(['admin_primary', 'admin_image', 'admin_gemini', 'server_env', 'server_env_failover']);
const OPENAI_GENERATION = new Set([
  'https://api.openai.com/v1/chat/completions',
  'https://api.openai.com/v1/responses',
  'https://api.openai.com/v1/images/generations',
  'https://api.openai.com/v1/images/edits',
]);
function parseRequest(init) {
  try {
    if (typeof init?.body === 'string') return JSON.parse(init.body) || {};
    if (typeof init?.body?.get === 'function') return {model:init.body.get('model')};
  } catch { /* metadata is optional; still create the attempt */ }
  return {};
}
async function boundedWrite(factory, duplicateIsSuccess = false) {
  for (let i=0;i<2;i++) {
    try {
      const q = factory();
      const {error} = await (q.abortSignal?.(AbortSignal.timeout(2000)) ?? q);
      if (!error || (duplicateIsSuccess && error.code === '23505')) return true;
    } catch { /* retry the same ID, never a new provider call */ }
  }
  return false;
}
function auditWarning(phase, id) {
  // No prompt, secret, HTTP body, user email or other private content is written.
  console.warn('[usage] ' + phase + ' attempt=' + id);
}

export function createMeter(db, userId, feature, category) {
  const meter = {
    actionId: randomBytes(12).toString('hex'),
    category: identifier(category),
    blocked: false,
    dispatchedCount: 0,
    assertRecorded() {
      if (!meter.blocked) return;
      const error = new Error('Pencatatan penggunaan AI belum tersedia. Permintaan provider tidak dikirim; silakan coba lagi.');
      error.code = 'USAGE_METER_UNAVAILABLE';
      error.status = 503;
      throw error;
    },
    fetchFor(source, phase, fallbackKey) {
      if (source === 'client_custom') return globalThis.fetch;
      return async (url, init) => {
        let endpoint;
        try { const u=new URL(String(url)); endpoint=u.origin+u.pathname; }
        catch { return globalThis.fetch(url,init); }
        const isOpenAi = OPENAI_GENERATION.has(endpoint);
        const isGemini = isGeminiGenerateUrl(endpoint);
        if (!isOpenAi && !isGemini) return globalThis.fetch(url, init);
        if (!ADMIN_SOURCES.has(source)) {
          meter.blocked=true;
          auditWarning('unrecognized_source',meter.actionId);
        }
        meter.assertRecorded();
        const start = Date.now();
        const id = randomUUID();
        const headers = new Headers(init?.headers);
        if (isOpenAi && !headers.has('x-client-request-id')) headers.set('X-Client-Request-Id',id);
        const clientRequestId = identifier(headers.get('x-client-request-id'));
        const key = isGemini ? headers.get('x-goog-api-key')?.trim()
          : headers.get('authorization')?.replace(/^Bearer /i, '').trim();
        const request = parseRequest(init);
        const geminiReqModel = isGemini ? geminiModelFromUrl(endpoint) : null;
        const base = {
          id, created_at: new Date(start).toISOString(), user_id: userId || null,
          action_id: meter.actionId, feature: identifier(feature) || 'other',
          category_id: meter.category, phase: identifier(phase) || 'other',
          source: fallbackKey && key === fallbackKey.trim() ? 'server_env_failover' : source,
          fingerprint: key ? createHash('sha256').update(key).digest('hex').slice(0, 10) : null,
          requested_model: identifier(isGemini ? geminiReqModel : request.model),
          requested_image_model: identifier(isGemini && phase === 'image' ? geminiReqModel :
            request.tools?.find?.(t=>t?.type==='image_generation')?.model || (endpoint.includes('/images/') ? request.model : null)),
          status:'pending', duration_ms:0, request_id:clientRequestId,
        };
        const persisted = await boundedWrite(()=>db.from('openai_usage_calls').insert(base), true);
        if (!persisted) {
          auditWarning('reservation_failed',id);
          meter.blocked = true;
          meter.assertRecorded();
        }
        let response, failure;
        try {
          meter.dispatchedCount++;
          response = await globalThis.fetch(url, {...init,headers});
          return response;
        } catch (error) {
          failure = ['AbortError','TimeoutError'].includes(error?.name) ? 'timeout' : 'network_error';
          throw error;
        } finally {
          let body = null;
          try { body = await response?.clone?.().json().catch(()=>null); } catch { /* record incomplete */ }
          const status = failure || (!response?.ok || body?.error || ['failed','cancelled'].includes(body?.status)
            ? 'failed' : !body || body.status==='incomplete' ? 'incomplete' : 'success');
          const result = {
            ...reportedUsage(body), status, http_status: response?.status ?? null,
            duration_ms: Date.now()-start,
            request_id: identifier(response?.headers?.get?.('x-request-id') || body?.responseId) || clientRequestId,
          };
          const updated = await boundedWrite(()=>db.from('openai_usage_calls').update(result).eq('id',id));
          if (!updated) auditWarning('completion_unconfirmed',id);
        }
      };
    },
  };
  return meter;
}
