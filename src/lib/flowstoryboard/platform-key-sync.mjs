import { providerContext } from './openai-diagnostics.mjs';
import {
  LLM_PROVIDER_CATALOG,
  GEMINI_IMAGE_MODELS,
  OPENAI_IMAGE_MODELS,
  isGeminiApiKey,
} from './llm-config.mjs';

export const KEY_NAMES = Object.freeze({
  primary: 'OPENAI_API_KEY',
  image: 'OPENAI_IMAGE_API_KEY',
  gemini: 'GEMINI_API_KEY',
  resend: 'RESEND_API_KEY',
});
const PROJECT = 'prj_2dhanmJizklHlpBSA1zuDj1Uv6Qt';
const TEAM = 'team_Bfao7folU66AonNEpLywx7b7';
const targets = ['production', 'preview', 'development'];
const catalog = [...LLM_PROVIDER_CATALOG, ...GEMINI_IMAGE_MODELS]
  .map((m) => m.id)
  .concat(['gpt-image-2.6-sunburst', 'gpt-image-2.5-sunburst', 'gpt-image-2']);

async function request(url, options, retry = true) {
  for (let attempt = 0; attempt < (retry ? 2 : 1); attempt++) {
    try {
      const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(5500) });
      const data = response.status === 204 ? {} : await response.json().catch(() => null);
      if ((response.status < 500 && response.status !== 429) || attempt === 1)
        return { ok: response.ok && !!data, status: response.status, data, headers: response.headers };
    } catch {
      /* Never expose request headers or upstream errors. */
    }
    if (!attempt && retry) await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return { ok: false, status: 0 };
}

export async function checkProvider(slot, key) {
  const gemini = slot === 'gemini' || (slot === 'image' && isGeminiApiKey(key)),
    mail = slot === 'resend';
  const url = mail
    ? 'https://api.resend.com/domains'
    : gemini
      ? 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000'
      : 'https://api.openai.com/v1/models';
  const { ok, status, data, headers } = await request(url, {
    headers: gemini ? { 'x-goog-api-key': key } : { Authorization: 'Bearer ' + key },
  });
  const restricted = mail && status === 403 && data?.name === 'restricted_api_key';
  const models = gemini ? data?.models : data?.data;
  if (!restricted && (!ok || !Array.isArray(models) || (!mail && !models.length))) {
    return {
      ok: false,
      message: [400, 401, 403].includes(status)
        ? 'Penyedia menolak kunci atau izin pemeriksaan.'
        : 'Koneksi belum dapat diverifikasi. Coba lagi.',
    };
  }
  if (mail)
    return {
      ok: true,
      message: restricted ? 'Kunci khusus pengiriman dikenali.' : 'Koneksi Resend berhasil.',
    };
  const ids = new Set(models.map((m) => (gemini ? m.name?.replace(/^models\//, '') : m.id)));
  const listed = gemini
    ? [...ids].filter((id) => /^gemini(?:-|$)/i.test(String(id || ''))).sort()
    : catalog.filter((id) => ids.has(id));
  return {
    ok: true,
    ...(!gemini ? providerContext(headers) : {}),
    message: listed.length
      ? 'Model terdaftar · ' + listed.join(', ')
      : 'Tersambung. Model Fixprom tidak terlihat di daftar penyedia.',
  };
}

export async function listAvailableImageModels(provider, key) {
  const isGemini = provider === 'gemini' || isGeminiApiKey(key);
  const fallbackModels = (isGemini ? GEMINI_IMAGE_MODELS : OPENAI_IMAGE_MODELS).map((m) => ({
    id: m.id,
    label: m.label,
    provider: isGemini ? 'gemini' : 'openai',
  }));
  if (!key) {
    return { ok: true, provider: isGemini ? 'gemini' : 'openai', models: fallbackModels, fallback: true };
  }
  const url = isGemini
    ? 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000'
    : 'https://api.openai.com/v1/models';
  const { ok, data } = await request(
    url,
    { headers: isGemini ? { 'x-goog-api-key': key } : { Authorization: 'Bearer ' + key } },
    false,
  );
  const rawModels = isGemini ? data?.models : data?.data;
  if (!ok || !Array.isArray(rawModels)) {
    return { ok: true, provider: isGemini ? 'gemini' : 'openai', models: fallbackModels, fallback: true };
  }
  const filtered = rawModels
    .map((m) => {
      const id = String(isGemini ? m?.name?.replace(/^models\//, '') : m?.id || '').trim();
      const display = String(m?.displayName || '').trim();
      return { id, display };
    })
    .filter(({ id }) =>
      isGemini
        ? /image|imagen|banana/i.test(id)
        : /(?:^gpt-image|^dall-e|image-generation|^gpt-6\.|^gpt-5\.)/i.test(id)
    )
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(({ id, display }) => ({
      id,
      label: display && display !== id ? `${display} (${id})` : id,
      provider: isGemini ? 'gemini' : 'openai',
    }));
  if (!filtered.length) {
    return { ok: true, provider: isGemini ? 'gemini' : 'openai', models: fallbackModels, fallback: true };
  }
  return {
    ok: true,
    provider: isGemini ? 'gemini' : 'openai',
    models: filtered,
    fallback: false,
  };
}

export function syncReady(env = process.env) {
  return (
    env.VERCEL_ENV === 'production' &&
    (!env.VERCEL_PROJECT_ID || env.VERCEL_PROJECT_ID === PROJECT) &&
    Boolean(env.FIXPROM_VERCEL_TOKEN)
  );
}
function vercel(env, path, method = 'GET', body, retry = true) {
  if (!syncReady(env)) throw new Error('Sync unavailable');
  const url = new URL('https://api.vercel.com' + path);
  url.searchParams.set('teamId', TEAM);
  return request(
    url,
    {
      method,
      headers: { Authorization: 'Bearer ' + env.FIXPROM_VERCEL_TOKEN, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    },
    retry,
  );
}
const envPath = '/v10/projects/' + PROJECT + '/env';

export async function syncProject(changes, env = process.env) {
  const state = { targets: Object.fromEntries(targets.map((t) => [t, 'pending'])), deployment: 'pending' };
  if (!syncReady(env)) return { ...state, reason: 'Token sinkronisasi Production belum tersedia.' };
  const list = await vercel(env, envPath + '?decrypt=false');
  if (!list.ok || !Array.isArray(list.data.envs))
    return { ...state, reason: 'Gagal membaca konfigurasi Vercel. Periksa izin token.' };
  const writes = [];
  for (const [slot, value] of Object.entries(changes)) {
    if (!Object.hasOwn(KEY_NAMES, slot)) throw new Error('Unknown slot');
    const key = KEY_NAMES[slot];
    const existing = list.data.envs.filter((e) => e.key === key);
    if (
      existing.some(
        (e) =>
          e.gitBranch ||
          e.customEnvironmentIds?.length ||
          !e.id ||
          !Array.isArray(e.target) ||
          !e.target.length ||
          e.target.some((t) => !targets.includes(t)) ||
          e.configurationId ||
          (e.target.includes('development') && e.target.length > 1),
      )
    ) {
      return {
        ...state,
        reason: 'Pisahkan variabel Development, integrasi, atau cabang khusus di Vercel lalu ulangi.',
      };
    }
    for (const item of existing) writes.push({ key, value, id: item.id, target: item.target });
    if (value)
      for (const t of targets)
        if (!existing.some((e) => e.target.includes(t))) writes.push({ key, value, target: [t] });
  }
  const results = await Promise.all(
    writes.map(async ({ key, value, id, target }) => {
      const path = id
        ? '/v9/projects/' + PROJECT + '/env/' + encodeURIComponent(id)
        : envPath + '?upsert=true';
      const body = value
        ? {
            value,
            type: target.includes('development') ? 'encrypted' : 'sensitive',
            target,
            ...(!id ? { key } : {}),
          }
        : undefined;
      const result = await vercel(env, path, !value ? 'DELETE' : id ? 'PATCH' : 'POST', body);
      const ok =
        (!value && result.status === 404) ||
        (result.ok &&
          !result.data?.error &&
          !result.data?.failed?.length &&
          (id ||
            (!!result.data.created &&
              (!Array.isArray(result.data.created) || result.data.created.length > 0))));
      return { target, ok };
    }),
  );
  for (const t of targets)
    state.targets[t] = results.some((r) => r.target.includes(t) && !r.ok) ? 'failed' : 'ok';
  if (results.some((r) => !r.ok))
    return {
      ...state,
      reason: 'Sebagian variabel Vercel gagal diperbarui. Periksa izin dan sinkronkan ulang.',
    };

  // Build from the exact public revision with the new project settings, never from an old deployment snapshot.
  const project = await vercel(env, '/v9/projects/' + PROJECT);
  const live = project.data?.targets?.production;
  const sha = env.VERCEL_GIT_COMMIT_SHA;
  if (
    !project.ok ||
    !sha ||
    (live?.meta?.githubCommitSha || live?.gitSource?.sha) !== sha ||
    (live?.meta?.githubCommitRef || live?.gitSource?.ref) !== 'main' ||
    project.data.latestDeployments?.some(
      (d) =>
        d.target === 'production' && ['QUEUED', 'INITIALIZING', 'BUILDING'].includes(d.readyState || d.state),
    )
  ) {
    return {
      ...state,
      reason:
        'Versi produksi berubah, belum terverifikasi, atau sedang dibangun. Muat ulang dan sinkronkan lagi.',
    };
  }
  const deploy = await vercel(
    env,
    '/v13/deployments?forceNew=1',
    'POST',
    {
      name: 'fixprom',
      project: PROJECT,
      target: 'production',
      gitSource: { type: 'github', org: 'rzl89', repo: 'fixprom.com', ref: 'main', sha },
    },
    false,
  );
  if (!deploy.ok || !deploy.data?.id)
    return { ...state, reason: 'Redeploy belum terkonfirmasi. Periksa Vercel sebelum mencoba lagi.' };
  return { ...state, deployment: 'building', deploymentId: deploy.data.id };
}

export async function deploymentStatus(id, env = process.env) {
  if (!syncReady(env) || !/^dpl_[\w-]+$/.test(id)) return 'unknown';
  const result = await vercel(env, '/v13/deployments/' + id, 'GET', undefined, false);
  if (!result.ok) return 'unknown';
  const state = result.data?.readyState;
  return ['ERROR', 'CANCELED'].includes(state) ? 'failed' : state === 'READY' ? 'ready' : 'building';
}
