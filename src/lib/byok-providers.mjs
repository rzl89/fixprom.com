/**
 * Official December 2026 AI Video Provider Specifications & SSRF Allowlist.
 * Shared across Server Vault, API Handshake/Dispatch, and Frontend UI metadata.
 */
export const BYOK_PROVIDERS = [
  {
    id: 'google_veo',
    credId: 'cred-veo',
    modelId: 'google-veo-3-1',
    name: 'Google Gemini (Veo API retired)',
    vendor: 'Google DeepMind',
    authType: 'single_key',
    fields: [
      {
        key: 'apiKey',
        label: 'Gemini API Key (Google AI Studio)',
        placeholder: 'AQ. atau AIza...',
        secret: true,
      },
    ],
    headerSummary: 'x-goog-api-key; Veo API retired',
    docsUrl: 'https://aistudio.google.com/docs/deprecations#veo-deprecated-models',
    allowedOrigins: [
      'https://generativelanguage.googleapis.com/',
      'https://us-central1-aiplatform.googleapis.com/',
      'https://vertexai.googleapis.com/',
    ],
    defaultRemoteModel: 'veo-3.1-generate-preview',
  },
  {
    id: 'kling',
    credId: 'cred-kling',
    modelId: 'kling-3-0',
    name: 'Kling (legacy Text-to-Video)',
    vendor: 'Kuaishou Technology',
    authType: 'ak_sk_jwt',
    fields: [
      {
        key: 'accessKey',
        label: 'Kling Access Key (AK)',
        placeholder: 'Masukkan Access Key dari klingai.com/dev...',
        secret: false,
      },
      {
        key: 'secretKey',
        label: 'Kling Secret Key (SK)',
        placeholder: 'Masukkan Secret Key untuk signing JWT HS256...',
        secret: true,
      },
    ],
    headerSummary: 'JWT HS256 Signed (iss=AK, exp=+30m) → Authorization: Bearer',
    docsUrl: 'https://app.klingai.com/global/dev/document-api',
    allowedOrigins: ['https://api.klingai.com/v1/'],
    defaultRemoteModel: 'kling-v2-1-master',
  },
  {
    id: 'runway',
    credId: 'cred-runway',
    modelId: 'runway-gen4-5',
    name: 'Runway Gen-4.5 / Gen-4 Turbo',
    vendor: 'RunwayML',
    authType: 'bearer_versioned',
    fields: [
      {
        key: 'apiKey',
        label: 'Runway Organization API Key',
        placeholder: 'key_...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer + X-Runway-Version: 2024-11-06',
    docsUrl: 'https://docs.dev.runwayml.com/',
    allowedOrigins: ['https://api.dev.runwayml.com/v1/'],
    defaultRemoteModel: 'gen4.5',
  },
  {
    id: 'seedance',
    credId: 'cred-seedance',
    modelId: 'seedance-2-5',
    name: 'ByteDance Seedance 1.0 Pro (BytePlus ModelArk)',
    vendor: 'ByteDance / BytePlus',
    authType: 'bearer_with_endpoint',
    fields: [
      {
        key: 'apiKey',
        label: 'BytePlus ModelArk API Key',
        placeholder: 'ARK API Key (UUID / Bearer)...',
        secret: true,
      },
      {
        key: 'endpointId',
        label: 'Model / Endpoint ID (Opsional)',
        placeholder: 'seedance-1-0-pro-250528 atau ep-...',
        secret: false,
        optional: true,
      },
    ],
    headerSummary: 'Authorization: Bearer → /api/v3/contents/generations/tasks',
    docsUrl: 'https://docs.byteplus.com/en/docs/ModelArk',
    allowedOrigins: [
      'https://ark.ap-southeast.bytepluses.com/api/v3/',
      'https://ark.cn-beijing.volces.com/api/v3/',
    ],
    defaultRemoteModel: 'seedance-1-0-pro-250528',
  },
  {
    id: 'luma',
    credId: 'cred-luma',
    modelId: 'luma-ray3-2',
    name: 'Luma Ray 2 (Dream Machine legacy)',
    vendor: 'Luma AI',
    authType: 'single_key',
    fields: [
      {
        key: 'apiKey',
        label: 'Luma Dream Machine API Key',
        placeholder: 'luma-...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer → /dream-machine/v1/generations',
    docsUrl: 'https://docs.lumalabs.ai/docs/video-generation',
    allowedOrigins: ['https://api.lumalabs.ai/dream-machine/v1/'],
    defaultRemoteModel: 'ray-2',
  },
  {
    id: 'wan',
    credId: 'cred-wan',
    modelId: 'wan-2-2',
    name: 'Alibaba Wan 2.2 (DashScope legacy)',
    vendor: 'Alibaba Cloud',
    authType: 'dashscope_async',
    fields: [
      {
        key: 'apiKey',
        label: 'Alibaba DashScope API Key (Singapore/Intl)',
        placeholder: 'sk-...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer + X-DashScope-Async: enable',
    docsUrl: 'https://www.alibabacloud.com/help/en/model-studio/text-to-video-api-reference',
    allowedOrigins: [
      'https://dashscope-intl.aliyuncs.com/api/v1/',
      'https://dashscope.aliyuncs.com/api/v1/',
    ],
    defaultRemoteModel: 'wan2.2-t2v-plus',
  },
  {
    id: 'minimax',
    credId: 'cred-minimax',
    modelId: 'minimax-hailuo-2-3',
    name: 'MiniMax Hailuo (Global API legacy)',
    vendor: 'MiniMax AI',
    authType: 'single_key',
    fields: [
      {
        key: 'apiKey',
        label: 'MiniMax Global API Key (api.minimax.io)',
        placeholder: 'eyJ... / sk-...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer → api.minimax.io/v1/video_generation',
    docsUrl: 'https://platform.minimax.io/docs/api-reference/video-generation-t2v',
    allowedOrigins: ['https://api.minimax.io/v1/'],
    defaultRemoteModel: 'MiniMax-Hailuo-02',
  },
  {
    id: 'openai',
    credId: 'cred-sora',
    modelId: 'openai-sora-2',
    name: 'OpenAI (Sora API retired)',
    vendor: 'OpenAI',
    authType: 'single_key',
    fields: [
      {
        key: 'apiKey',
        label: 'OpenAI API Key',
        placeholder: 'sk-proj-...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer; Videos API retired',
    docsUrl: 'https://developers.openai.com/api/docs/deprecations',
    allowedOrigins: ['https://api.openai.com/v1/'],
    defaultRemoteModel: 'sora-2',
  },
  {
    id: 'pika',
    credId: 'cred-pika',
    modelId: 'pika-2-2',
    name: 'Pika (legacy video API unavailable)',
    vendor: 'Pika Labs',
    authType: 'pika_or_fal',
    fields: [
      {
        key: 'apiKey',
        label: 'Pika API Key atau fal.ai Key (key_id:secret)',
        placeholder: 'pika_... atau fal key_id:key_secret',
        secret: true,
      },
    ],
    headerSummary: 'X-API-Key (api.dev.pika.art) atau Key (queue.fal.run)',
    docsUrl: 'https://fal.ai/changelog',
    allowedOrigins: [
      'https://api.dev.pika.art/v1/',
      'https://queue.fal.run/fal-ai/pika/',
    ],
    defaultRemoteModel: 'fal-ai/pika/v2.2/text-to-video',
  },
  {
    id: 'pixverse',
    credId: 'cred-pixverse',
    modelId: 'pixverse-v4',
    name: 'PixVerse (OpenAPI v2)',
    vendor: 'PixVerse AI',
    authType: 'pixverse_headers',
    fields: [
      {
        key: 'apiKey',
        label: 'PixVerse OpenAPI Key',
        placeholder: 'pv-...',
        secret: true,
      },
    ],
    headerSummary: 'API-KEY + Ai-trace-id (UUID) → app-api.pixverse.ai/openapi/v2',
    docsUrl: 'https://docs.platform.pixverse.ai/',
    allowedOrigins: ['https://app-api.pixverse.ai/openapi/v2/'],
    defaultRemoteModel: 'v4.5',
  },
  {
    id: 'tencent_hunyuan',
    credId: 'cred-hunyuan',
    modelId: 'hunyuan-turbo',
    name: 'Tencent Hunyuan (TokenHub migration required)',
    vendor: 'Tencent Cloud',
    authType: 'tc3_hmac',
    fields: [
      {
        key: 'secretId',
        label: 'Tencent Cloud SecretId (AKID...)',
        placeholder: 'AKID...',
        secret: false,
      },
      {
        key: 'secretKey',
        label: 'Tencent Cloud SecretKey',
        placeholder: 'Masukkan SecretKey untuk TC3-HMAC-SHA256...',
        secret: true,
      },
    ],
    headerSummary: 'TC3-HMAC-SHA256 Signed + X-TC-Action / X-TC-Version',
    docsUrl: 'https://indonesia.tencentcloud.com/ind/document/product/1300/83716',
    allowedOrigins: [
      'https://hunyuan.tencentcloudapi.com/',
      'https://vclm.tencentcloudapi.com/',
    ],
    defaultRemoteModel: 'hunyuan-video',
  },
  {
    id: 'openrouter', credId: 'cred-openrouter', modelId: 'openrouter',
    name: 'OpenRouter — Teks, Gambar & Video', vendor: 'OpenRouter',
    authType: 'single_key',
    fields: [{key:'apiKey',label:'OpenRouter API Key',placeholder:'sk-or-v1-...',secret:true}],
    headerSummary: 'Authorization: Bearer → openrouter.ai/api/v1',
    docsUrl: 'https://openrouter.ai/docs/quickstart',
    allowedOrigins: ['https://openrouter.ai/api/v1/'],
    defaultRemoteModel: '',
  },
  {
    id: 'renderful',
    credId: 'cred-renderful',
    modelId: 'renderful-flux-schnell',
    name: 'Renderful — Gambar & Video Multi-Model (BYOK)',
    vendor: 'Renderful AI',
    authType: 'single_key',
    fields: [
      {
        key: 'apiKey',
        label: 'Renderful API Key (sk_..., vega_..., atau rf_...)',
        placeholder: 'sk_... / vega_... / rf_...',
        secret: true,
      },
    ],
    headerSummary: 'Authorization: Bearer → api.renderful.ai/api/v1/generations',
    docsUrl: 'https://renderful.ai/docs',
    allowedOrigins: ['https://api.renderful.ai/api/v1/'],
    defaultRemoteModel: 'flux-schnell',
  },
];

export const ALLOWED_PROVIDER_ORIGINS_MAP = Object.fromEntries(
  BYOK_PROVIDERS.map((p) => [p.id, p.allowedOrigins])
);

/**
 * Providers whose models can be listed dynamically for the unified BYOK studio.
 * Capabilities are declared per provider; no model is hardcoded as a default.
 */
export const BYOK_DYNAMIC_CAPABILITIES = Object.freeze({
  google_veo: Object.freeze([]),
  kling: Object.freeze(['text-to-video']),
  runway: Object.freeze(['text-to-video','image-to-video']),
  seedance: Object.freeze(['text-to-video','image-to-video']),
  luma: Object.freeze(['text-to-video','image-to-video']),
  wan: Object.freeze(['text-to-video','image-to-video']),
  minimax: Object.freeze(['text-to-video','image-to-video']),
  openai: Object.freeze([]),
  pika: Object.freeze([]),
  pixverse: Object.freeze(['text-to-video', 'image-to-video']),
  tencent_hunyuan: Object.freeze([]),
  openrouter: Object.freeze(['text-to-image','image-to-image','text-to-video','image-to-video']),
  renderful: Object.freeze(['text-to-image', 'image-to-image', 'text-to-video', 'image-to-video', 'upscale']),
});

// Keep retired specs for historical jobs and removal of saved credentials only.
export const CONNECTABLE_BYOK_PROVIDERS = Object.freeze(
  BYOK_PROVIDERS.filter(spec => BYOK_DYNAMIC_CAPABILITIES[spec.id]?.length)
    .sort((a, b) => BYOK_DYNAMIC_CAPABILITIES[b.id].length - BYOK_DYNAMIC_CAPABILITIES[a.id].length)
);

export function supportsByokScene(modelId) {
  return CONNECTABLE_BYOK_PROVIDERS.some(spec =>
    spec.modelId === modelId && spec.id !== 'openrouter' &&
    BYOK_DYNAMIC_CAPABILITIES[spec.id].includes('text-to-video')
  );
}

const BYOK_COMPATIBILITY_MODELS = Object.freeze({
  google_veo: Object.freeze([{ id: 'veo-3.1-generate-preview', name: 'Google Veo 3.1' }]),
  kling: Object.freeze([{ id: 'kling-v2-1-master', name: 'Kling Master' }]),
  runway: Object.freeze([{ id: 'gen4.5', name: 'Runway Gen-4.5' }, { id: 'gen4_turbo', name: 'Runway Gen-4 Turbo (image-to-video)' }]),
  seedance: Object.freeze([{ id: 'seedance-1-0-pro-250528', name: 'Seedance Pro' }]),
  luma: Object.freeze([{ id: 'ray-2', name: 'Luma Ray 2' }]),
  wan: Object.freeze([{ id: 'wan2.2-t2v-plus', name: 'Wan 2.2 T2V Plus' }, { id: 'wan2.2-i2v-plus', name: 'Wan 2.2 I2V Plus' }]),
  minimax: Object.freeze([{ id: 'MiniMax-Hailuo-02', name: 'MiniMax Hailuo 02' }]),
  openai: Object.freeze([{ id: 'sora-2', name: 'OpenAI Sora 2' }]),
  pika: Object.freeze([{ id: 'fal-ai/pika/v2.2/text-to-video', name: 'Pika 2.2 Text-to-Video' }]),
  pixverse: Object.freeze([
    { id: 'v7', name: 'PixVerse V7' },
    { id: 'v6-max', name: 'PixVerse V6 Max' },
    { id: 'c1', name: 'PixVerse C1' },
    { id: 'v6', name: 'PixVerse V6' },
    { id: 'v5.6', name: 'PixVerse V5.6' },
    { id: 'v5.5', name: 'PixVerse V5.5' },
    { id: 'v5-fast', name: 'PixVerse V5 Fast' },
    { id: 'v5', name: 'PixVerse V5' },
    { id: 'v4.5', name: 'PixVerse V4.5 Pro' },
    { id: 'v4', name: 'PixVerse V4' },
    { id: 'v3.5', name: 'PixVerse V3.5' },
  ]),
  tencent_hunyuan: Object.freeze([{ id: 'hunyuan-video', name: 'Tencent Hunyuan Video' }]),
});

export function getByokCompatibilityModels(providerId, service) {
  const spec = getByokProviderSpec(providerId);
  if (!spec || !BYOK_DYNAMIC_CAPABILITIES[spec.id]?.includes(String(service || ''))) return [];
  if (['renderful','openrouter'].includes(spec.id)) return [];
  const configured = BYOK_COMPATIBILITY_MODELS[spec.id];
  if (configured) return configured.filter(model => !(spec.id === 'runway' && service === 'text-to-video' && model.id === 'gen4_turbo') && !(spec.id === 'wan' && !model.id.includes(service === 'image-to-video' ? '-i2v-' : '-t2v-'))).map(model => ({ ...model }));
  return spec.defaultRemoteModel
    ? [{ id: spec.defaultRemoteModel, name: spec.name }]
    : [];
}

export const BYOK_SERVICE_LABELS = Object.freeze({
  'text-to-image': 'Text to Image',
  'image-to-image': 'Image to Image',
  'text-to-video': 'Text to Video',
  'image-to-video': 'Image to Video',
  upscale: 'Upscale Gambar / Video',
});

export function getByokProviderSpec(idOrModelOrName = '') {
  const needle = String(idOrModelOrName || '').trim().toLowerCase();
  if (!needle) return null;
  return (
    BYOK_PROVIDERS.find(
      (p) =>
        p.id.toLowerCase() === needle ||
        p.credId.toLowerCase() === needle ||
        p.modelId.toLowerCase() === needle ||
        p.name.toLowerCase() === needle
    ) ||
    BYOK_PROVIDERS.find(
      (p) =>
        needle.includes(p.id.toLowerCase()) ||
        p.name.toLowerCase().includes(needle)
    ) ||
    null
  );
}

export function isUrlAllowlistedForProvider(providerId, targetUrl) {
  const spec = getByokProviderSpec(providerId);
  if (!spec || typeof targetUrl !== 'string') return false;
  try {
    const u = new URL(targetUrl);
    if (u.protocol !== 'https:' || u.username || u.password || u.hash) return false;
    return spec.allowedOrigins.some(origin => {const a=new URL(origin); return u.origin===a.origin && u.pathname.startsWith(a.pathname);});
  } catch { return false; }
}
