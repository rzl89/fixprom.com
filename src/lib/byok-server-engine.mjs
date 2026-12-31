import { BYOK_VIDEO_CONNECT_RELEASED } from './connect-release.mjs';
import crypto from 'node:crypto';
import { verifyOpenRouterKey, publicOpenRouterCatalog, generateOpenRouterImage, submitOpenRouterVideo, pollOpenRouterVideo, signOpenRouterJob, verifyOpenRouterJob } from './openrouter-byok.mjs';
import {
  BYOK_PROVIDERS,
  CONNECTABLE_BYOK_PROVIDERS,
  BYOK_DYNAMIC_CAPABILITIES,
  getByokCompatibilityModels,
  getByokProviderSpec,
  isUrlAllowlistedForProvider,
} from './byok-providers.mjs';
import {
  RenderfulApiError,
  verifyRenderfulKey,
  listRenderfulModels,
  createRenderfulGeneration,
  getRenderfulGeneration,
} from './renderful-client.mjs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VERIFICATION_STATUS_KEY = '__fixpromVerificationStatus';
const VERIFICATION_MESSAGE_KEY = '__fixpromVerificationMessage';

export function readCredentialVerification(row) {
  try {
    const decrypted = decryptEnvelopePayload(row);
    const savedStatus = String(decrypted?.[VERIFICATION_STATUS_KEY] || '');
    const status = ['active', 'unverified', 'failed'].includes(savedStatus) ? savedStatus : 'active';
    return { status, verificationMessage: String(decrypted?.[VERIFICATION_MESSAGE_KEY] || '').slice(0, 400) };
  } catch {
    return {
      status: 'unverified',
      verificationMessage: 'Kredensial tersimpan tetapi belum dapat dibaca oleh Vault. Periksa konfigurasi Vault atau simpan ulang API key.',
    };
  }
}

function credentialError(message, status = 400, code = 'BYOK_CREDENTIAL_ERROR') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/**
 * Generates official Kling Open Platform JWT (HS256) from Access Key (AK) & Secret Key (SK).
 */
export function signKlingJwt(accessKey, secretKey, nowSec = Math.floor(Date.now() / 1000)) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    iss: String(accessKey || '').trim(),
    exp: nowSec + 1800,
    nbf: nowSec - 5,
  };
  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
  const sig = crypto
    .createHmac('sha256', String(secretKey || '').trim())
    .update(signingInput)
    .digest();
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

/**
 * Generates official Tencent Cloud API v3 TC3-HMAC-SHA256 authorization headers.
 */
export function buildTencentTc3Headers({
  secretId,
  secretKey,
  service = 'hunyuan',
  host = 'hunyuan.tencentcloudapi.com',
  action = 'SubmitHunyuanToVideoJob',
  version = '2023-09-01',
  region = 'ap-singapore',
  payloadJson = '{}',
  timestampSec = Math.floor(Date.now() / 1000),
}) {
  const date = new Date(timestampSec * 1000).toISOString().slice(0, 10);
  const contentType = 'application/json; charset=utf-8';
  const hashedPayload = crypto.createHash('sha256').update(payloadJson, 'utf8').digest('hex');
  const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-tc-action:${action.toLowerCase()}\n`;
  const signedHeaders = 'content-type;host;x-tc-action';
  const canonicalRequest = ['POST', '/', '', canonicalHeaders, signedHeaders, hashedPayload].join('\n');

  const credentialScope = `${date}/${service}/tc3_request`;
  const hashedCanonical = crypto.createHash('sha256').update(canonicalRequest, 'utf8').digest('hex');
  const stringToSign = ['TC3-HMAC-SHA256', String(timestampSec), credentialScope, hashedCanonical].join('\n');

  const hmac = (key, msg) => crypto.createHmac('sha256', key).update(msg, 'utf8').digest();
  const kDate = hmac(`TC3${String(secretKey || '').trim()}`, date);
  const kService = hmac(kDate, service);
  const kSigning = hmac(kService, 'tc3_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const authorization =
    `TC3-HMAC-SHA256 Credential=${String(secretId || '').trim()}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    Authorization: authorization,
    'Content-Type': contentType,
    Host: host,
    'X-TC-Action': action,
    'X-TC-Version': version,
    'X-TC-Timestamp': String(timestampSec),
    'X-TC-Region': region,
  };
}

/**
 * Resolves the 32-byte Master Key for AES-256-GCM Envelope Encryption.
 * Priority: KMS_MASTER_KEY -> derived key from OAUTH_SIGNING_SECRET / SUPABASE_SERVICE_ROLE_KEY.
 */
export function resolveVaultMasterKey(env = process.env) {
  const explicitKms = String(env.KMS_MASTER_KEY || '').trim();
  if (explicitKms.length >= 32) {
    return {
      configured: true,
      mode: 'kms_master_key',
      keyBuffer: crypto.scryptSync(explicitKms, 'fixprom_kms_master_v1', 32),
    };
  }
  const serverSecret = String(
    env.OAUTH_SIGNING_SECRET || env.MCP_VERIFY_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();
  if (serverSecret.length >= 24) {
    return {
      configured: true,
      mode: 'managed_server_secret',
      keyBuffer: crypto.scryptSync(serverSecret, 'fixprom_envelope_vault_v1', 32),
    };
  }
  return { configured: false, mode: 'unconfigured', keyBuffer: null };
}

export function maskCredentialValue(secretPayload = {}) {
  const primary = String(
    secretPayload.apiKey ||
      secretPayload.secretKey ||
      secretPayload.accessKey ||
      secretPayload.secretId ||
      ''
  ).trim();
  if (!primary) return '****';
  const tail = primary.length > 4 ? primary.slice(-4) : primary;
  const prefix =
    secretPayload.accessKey
      ? `AK:${String(secretPayload.accessKey).slice(0, 4)}…`
      : secretPayload.secretId
        ? `AKID…`
        : primary.length > 8
          ? `${primary.slice(0, 4)}…`
          : '';
  return `${prefix}••••${tail}`;
}

export function encryptEnvelopePayload(secretObject, env = process.env) {
  const kms = resolveVaultMasterKey(env);
  if (!kms.configured || !kms.keyBuffer) {
    throw new Error('ENVELOPE_KMS_UNCONFIGURED');
  }

  const plaintext = JSON.stringify(secretObject);
  const dataKey = crypto.randomBytes(32);
  const dataIv = crypto.randomBytes(12);
  const dataCipher = crypto.createCipheriv('aes-256-gcm', dataKey, dataIv);
  const encryptedData = Buffer.concat([dataCipher.update(plaintext, 'utf8'), dataCipher.final()]);
  const authTag = dataCipher.getAuthTag();

  const kekIv = crypto.randomBytes(12);
  const kekCipher = crypto.createCipheriv('aes-256-gcm', kms.keyBuffer, kekIv);
  const wrappedKey = Buffer.concat([kekCipher.update(dataKey), kekCipher.final()]);
  const kekTag = kekCipher.getAuthTag();
  const encryptedDataKey = Buffer.concat([kekIv, kekTag, wrappedKey]);

  return {
    masked_suffix: maskCredentialValue(secretObject),
    iv: dataIv.toString('hex'),
    auth_tag: authTag.toString('hex'),
    encrypted_data: encryptedData.toString('hex'),
    encrypted_data_key: encryptedDataKey.toString('hex'),
  };
}

export function decryptEnvelopePayload(row, env = process.env) {
  const kms = resolveVaultMasterKey(env);
  if (!kms.configured || !kms.keyBuffer) {
    throw new Error('ENVELOPE_KMS_UNCONFIGURED');
  }

  const wrappedBuf = Buffer.from(row.encrypted_data_key, 'hex');
  const kekIv = wrappedBuf.subarray(0, 12);
  const kekTag = wrappedBuf.subarray(12, 28);
  const wrappedKey = wrappedBuf.subarray(28);

  const kekDecipher = crypto.createDecipheriv('aes-256-gcm', kms.keyBuffer, kekIv);
  kekDecipher.setAuthTag(kekTag);
  const dataKey = Buffer.concat([kekDecipher.update(wrappedKey), kekDecipher.final()]);

  const dataDecipher = crypto.createDecipheriv(
    'aes-256-gcm',
    dataKey,
    Buffer.from(row.iv, 'hex')
  );
  dataDecipher.setAuthTag(Buffer.from(row.auth_tag, 'hex'));
  const plainBuf = Buffer.concat([
    dataDecipher.update(Buffer.from(row.encrypted_data, 'hex')),
    dataDecipher.final(),
  ]);

  return JSON.parse(plainBuf.toString('utf8'));
}

async function safeFetchAllowlisted(providerId, url, init = {}, fetchImpl = globalThis.fetch) {
  if (!isUrlAllowlistedForProvider(providerId, url)) {
    throw new Error(`SSRF_BLOCKED: Endpoint ${url} tidak terdaftar pada allowlist resmi ${providerId}.`);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14_000);
  try {
    return await fetchImpl(url, { ...init, redirect: 'error', signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function validateProviderFields(spec, credentials = {}) {
  if (!spec) return { ok: false, message: 'Provider video tidak dikenal.' };
  const cleaned = {};
  for (const field of spec.fields) {
    const val = String(credentials[field.key] || '').trim();
    if (!field.optional && !val) {
      return { ok: false, message: `Kolom "${field.label}" wajib diisi.` };
    }
    if (val.length > 512) {
      return { ok: false, message: `Kolom "${field.label}" melebihi batas panjang karakter.` };
    }
    cleaned[field.key] = val;
  }
  return { ok: true, cleaned };
}

/**
 * Performs live upstream authentication handshake according to Dec 2026 official docs.
 */
export async function verifyByokProviderHandshake(
  providerId,
  creds,
  fetchImpl = globalThis.fetch
) {
  const spec = getByokProviderSpec(providerId);
  if (!spec) return { ok: false, status: 400, message: 'Provider tidak dikenal.' };

  try {
    if (spec.id === 'openrouter') {
      await verifyOpenRouterKey(creds.apiKey, fetchImpl);
      return {ok:true,verifiedEndpoint:'https://openrouter.ai/api/v1/key'};
    }
    if (['pika','tencent_hunyuan'].includes(spec.id)) return {ok:false,status:410,message:'Konektor video lama tidak tersedia. Pilih provider kompatibel atau OpenRouter.'};
    if (spec.id === 'renderful') {
      const verified = await verifyRenderfulKey(creds.apiKey, fetchImpl);
      if (!verified.ok) {
        return { ok: false, status: verified.status || 401, message: verified.message || 'Renderful API Key ditolak.' };
      }
      return { ok: true, verifiedEndpoint: verified.verifiedEndpoint };
    }

    if (spec.id === 'google_veo') {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { 'x-goog-api-key': creds.apiKey },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'Gemini API Key ditolak oleh Google AI Studio (HTTP ' + res.status + ').' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'kling') {
      const jwt = signKlingJwt(creds.accessKey, creds.secretKey);
      const url = 'https://api.klingai.com/v1/videos/text2video?pageNum=1&pageSize=1';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${jwt}` },
      }, fetchImpl);
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.code !== 0) {
        return {
          ok: false,
          status: res.status===401||res.status===403?401:res.status===429?429:502,
          message: body?.message || 'Access Key / Secret Key Kling AI tidak valid (JWT ditolak).',
        };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'runway') {
      const url = 'https://api.dev.runwayml.com/v1/organization';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${creds.apiKey}`,
          'X-Runway-Version': '2024-11-06',
        },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'Runway API Key tidak valid atau belum memiliki akses organisasi.' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'seedance') {
      const url = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks?page_size=1';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${creds.apiKey}` },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'BytePlus ModelArk API Key ditolak (HTTP ' + res.status + ').' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'luma') {
      const url = 'https://api.lumalabs.ai/dream-machine/v1/generations?limit=1';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${creds.apiKey}`, Accept: 'application/json' },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'Luma Dream Machine API Key tidak valid.' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'wan') {
      const url = 'https://dashscope-intl.aliyuncs.com/api/v1/models';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${creds.apiKey}` },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'Alibaba DashScope API Key ditolak. Pastikan menggunakan key Model Studio (Intl/Singapore).' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'minimax') {
      const url = 'https://api.minimax.io/v1/query/video_generation?task_id=fixprom_handshake_probe';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${creds.apiKey}` },
      }, fetchImpl);
      const body = await res.json().catch(() => ({}));
      const errCode = body?.base_resp?.status_code;
      if (!res.ok || errCode !== 0) {
        return {
          ok: false,
          status: res.status===401||res.status===403?401:res.status===429?429:502,
          message: body?.base_resp?.status_msg || 'MiniMax API Key (api.minimax.io) tidak valid.',
        };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'openai') {
      const url = 'https://api.openai.com/v1/models';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${creds.apiKey}` },
      }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'OpenAI API Key tidak valid atau telah dicabut.' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'pika') {
      const isFalKey = creds.apiKey.includes(':');
      const url = isFalKey
        ? 'https://queue.fal.run/fal-ai/pika/v2.2/text-to-video/requests/00000000-0000-0000-0000-000000000000/status'
        : 'https://api.dev.pika.art/v1/media/jobs/00000000-0000-0000-0000-000000000000';
      const headers = isFalKey
        ? { Authorization: `Key ${creds.apiKey}` }
        : { 'X-API-Key': creds.apiKey };
      const res = await safeFetchAllowlisted(spec.id, url, { method: 'GET', headers }, fetchImpl);
      if (!res.ok) {
        return { ok: false, status: res.status===401||res.status===403?401:res.status===429?429:502, message: 'Kredensial Pika / fal.ai ditolak (HTTP ' + res.status + ').' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'pixverse') {
      const url = 'https://app-api.pixverse.ai/openapi/v2/account/balance';
      const res = await safeFetchAllowlisted(spec.id, url, {
        method: 'GET',
        headers: {
          'API-KEY': creds.apiKey,
          'Ai-trace-id': crypto.randomUUID(),
        },
      }, fetchImpl);
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ErrCode !== 0) {
        return { ok: false, status: res.ok ? 502 : res.status, message: 'Validasi PixVerse tidak berhasil.' };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    if (spec.id === 'tencent_hunyuan') {
      const url = 'https://hunyuan.tencentcloudapi.com/';
      const payloadJson = JSON.stringify({ JobId: 'fixprom-handshake-probe' });
      const headers = buildTencentTc3Headers({
        secretId: creds.secretId,
        secretKey: creds.secretKey,
        service: 'hunyuan',
        host: 'hunyuan.tencentcloudapi.com',
        action: 'QueryHunyuanToVideoJob',
        version: '2023-09-01',
        payloadJson,
      });
      const res = await safeFetchAllowlisted(
        spec.id,
        url,
        { method: 'POST', headers, body: payloadJson },
        fetchImpl
      );
      const body = await res.json().catch(() => ({}));
      const errCode = String(body?.Response?.Error?.Code || '');
      if (errCode.startsWith('AuthFailure')) {
        return {
          ok: false,
          status: res.status===401||res.status===403?401:res.status===429?429:502,
          message: body?.Response?.Error?.Message || 'SecretId / SecretKey Tencent Cloud tidak valid (TC3-HMAC AuthFailure).',
        };
      }
      return { ok: true, verifiedEndpoint: url };
    }

    return { ok: false, status: 502, message: 'Verifikasi provider tidak tersedia.' };
  } catch (err) {
    return {
      ok: false,
      status: Number(err?.status) || 502,
      message: 'Gagal memverifikasi kredensial di endpoint resmi provider.',
    };
  }
}

/**
 * Dispatches an asynchronous video generation job to the official upstream vendor endpoint.
 */
export async function dispatchByokVideoJob({
  providerId,
  creds,
  prompt,
  aspectRatio = '9:16',
  durationSec = 5,
  imageUrl = '',
  imageId = '',
  modelId = '',
  fetchImpl = globalThis.fetch,
}) {
  const spec = getByokProviderSpec(providerId);
  if (!spec) throw new Error('Provider BYOK tidak ditemukan.');
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Prompt video tidak boleh kosong.');
  if (!['16:9','9:16','1:1'].includes(aspectRatio)) throw credentialError('Rasio video tidak didukung.',400,'INVALID_ASPECT_RATIO');
  const normRatio=aspectRatio, seconds=Number(durationSec);
  if(!Number.isInteger(seconds)||seconds<1||seconds>60)throw credentialError('Durasi tidak valid.',400,'INVALID_VIDEO_DURATION');
  const hasReference=Boolean(String(imageUrl||'').trim()||String(imageId||'').trim());
  const videoService=hasReference?'image-to-video':'text-to-video';
  if(!BYOK_DYNAMIC_CAPABILITIES[spec.id]?.includes(videoService) || spec.id==='openrouter')throw credentialError('Layanan belum tersedia di konektor ini, tanpa fallback.',400,'UNSUPPORTED_PROVIDER_SERVICE');
  if(imageUrl){let u;try{u=new URL(imageUrl)}catch{throw credentialError('URL referensi tidak valid.')}if(u.protocol!=='https:'||u.username||u.password)throw credentialError('URL referensi harus HTTPS.');}
  if(imageId&&spec.id!=='pixverse')throw credentialError('ID gambar tidak kompatibel.');
  const selectedModel=String(modelId&&modelId!==spec.modelId?modelId:spec.id==='wan'&&hasReference?'wan2.2-i2v-plus':spec.defaultRemoteModel||'').trim();
  if(spec.id!=='renderful'&&!getByokCompatibilityModels(spec.id,videoService).some(m=>m.id===selectedModel))throw credentialError('Model tidak kompatibel.',400,'MODEL_NOT_IN_PROVIDER_CATALOG');

  if (spec.id === 'renderful') {
    const cleanImageUrl = String(imageUrl || '').trim();
    if (cleanImageUrl && !/^https:\/\//i.test(cleanImageUrl)) {
      throw new Error('Renderful hanya menerima URL gambar publik HTTPS untuk image-to-video.');
    }
    const remoteModel = String(modelId || '').trim();
    if (!remoteModel) throw new Error('Pilih model Renderful dari katalog terlebih dahulu.');
    const created = await createRenderfulGeneration(creds.apiKey, {
      type: cleanImageUrl ? 'image-to-video' : 'text-to-video',
      model: remoteModel,
      prompt: cleanPrompt,
      ...(cleanImageUrl ? { image_url: cleanImageUrl } : {}),
      aspect_ratio: normRatio,
      duration: Number(durationSec) || 8,
    }, fetchImpl);
    return { providerJobId: String(created.id), status: 'submitted' };
  }

  if (spec.id === 'google_veo') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId || spec.defaultRemoteModel}:predictLongRunning`;
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': creds.apiKey,
        },
        body: JSON.stringify({
          instances: [{ prompt: cleanPrompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio: normRatio === '1:1' ? '16:9' : normRatio,
            durationSeconds: durationSec >= 8 ? 8 : 5,
          },
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.name) {
      throw new Error(data?.error?.message || `Google Veo 3.1 menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(data.name), status: 'submitted' };
  }

  if (spec.id === 'kling') {
    if (![5,10].includes(seconds)) throw credentialError('Kling hanya menerima 5 atau 10 detik pada konektor ini.');
    const jwt = signKlingJwt(creds.accessKey, creds.secretKey);
    const url = 'https://api.klingai.com/v1/videos/text2video';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
          model_name: modelId || spec.defaultRemoteModel,
          prompt: cleanPrompt,
          aspect_ratio: normRatio,
          duration: String(seconds),
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    const taskId = data?.data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error(data?.message || `Kling API menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(taskId), status: 'submitted' };
  }

  if (spec.id === 'runway') {
    if ((!hasReference && normRatio==='1:1') || (selectedModel==='gen4.5'&&(seconds<2||seconds>10)) || (selectedModel==='gen4_turbo'&&![5,10].includes(seconds))) throw credentialError('Durasi atau rasio Runway tidak didukung.',400,'INVALID_VIDEO_DURATION');
    if(cleanPrompt.length>1000)throw credentialError('Prompt Runway maksimal 1.000 karakter.',400,'PROMPT_TOO_LONG');
    const url='https://api.dev.runwayml.com/v1/'+(hasReference?'image_to_video':'text_to_video');
    const runwayRatio=normRatio==='9:16'?'720:1280':normRatio==='1:1'?'960:960':'1280:720';
    const res=await safeFetchAllowlisted(spec.id,url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+creds.apiKey,'X-Runway-Version':'2024-11-06'},body:JSON.stringify({model:selectedModel,promptText:cleanPrompt,ratio:runwayRatio,duration:seconds,...(hasReference?{promptImage:imageUrl}:{})})},fetchImpl);
    const data=await res.json().catch(()=>({}));
    if(!res.ok||!data?.id)throw credentialError('Runway menolak permintaan (HTTP '+res.status+').',res.ok?502:res.status,'BYOK_UPSTREAM_ERROR');
    return {providerJobId:String(data.id),status:'submitted'};
  }
  if (spec.id === 'seedance') {
    if(seconds<2||seconds>12)throw credentialError('Seedance 1.0 Pro menerima 2–12 detik.');
    const url = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creds.apiKey}`,
        },
        body: JSON.stringify({
          model: selectedModel,
          content:[{type:'text',text:cleanPrompt},...(hasReference?[{type:'image_url',image_url:{url:imageUrl},role:'first_frame'}]:[])],ratio:normRatio,duration:seconds,resolution:'720p',
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      throw new Error(data?.error?.message || `BytePlus Seedance menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(data.id), status: 'submitted' };
  }

  if (spec.id === 'luma') {
    if(![5,10].includes(seconds))throw credentialError('Ray2 menerima 5 atau 10 detik.');
    const url = 'https://api.lumalabs.ai/dream-machine/v1/generations/video';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${creds.apiKey}`,
        },
        body: JSON.stringify({
          model:selectedModel,prompt:cleanPrompt,aspect_ratio:normRatio,duration:seconds+'s',resolution:'720p',...(hasReference?{keyframes:{frame0:{type:'image',url:imageUrl}}}:{}),
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      throw new Error(data?.detail || `Luma API menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(data.id), status: 'submitted' };
  }

  if (spec.id === 'wan') {
    const url = 'https://dashscope-intl.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis';
    if(seconds!==5||cleanPrompt.length>800)throw credentialError('Wan 2.2 menerima 5 detik dan prompt maksimal 800 karakter.');
    const size=normRatio==='9:16'?'480*832':normRatio==='1:1'?'624*624':'832*480';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creds.apiKey}`,
          'X-DashScope-Async': 'enable',
        },
        body: JSON.stringify({
          model:selectedModel,input:{prompt:cleanPrompt,...(hasReference?{img_url:imageUrl}:{})},parameters:{...(hasReference?{resolution:'480P'}:{size}),duration:5,prompt_extend:false},
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    const taskId = data?.output?.task_id;
    if (!res.ok || !taskId) {
      throw new Error(data?.message || `Alibaba DashScope Wan menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(taskId), status: 'submitted' };
  }

  if (spec.id === 'minimax') {
    if(![6,10].includes(seconds))throw credentialError('Hailuo menerima 6 atau 10 detik.');
    const url = 'https://api.minimax.io/v1/video_generation';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creds.apiKey}`,
        },
        body: JSON.stringify({
          model:selectedModel,prompt:cleanPrompt,duration:seconds,resolution:seconds===6?'1080P':'768P',...(hasReference?{first_frame_image:imageUrl}:{}),
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    const taskId = data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error(data?.base_resp?.status_msg || `MiniMax Hailuo menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(taskId), status: 'submitted' };
  }

  if (spec.id === 'openai') {
    const url = 'https://api.openai.com/v1/videos';
    const size = normRatio === '9:16' ? '720x1280' : '1280x720';
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creds.apiKey}`,
        },
        body: JSON.stringify({
          model: modelId || spec.defaultRemoteModel,
          prompt: cleanPrompt,
          size,
          seconds: durationSec >= 10 ? '12' : '8',
        }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      throw new Error(data?.error?.message || `OpenAI Video API menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(data.id), status: 'submitted' };
  }

  if (spec.id === 'pika') {
    const isFal = creds.apiKey.includes(':');
    const url = isFal
      ? 'https://queue.fal.run/fal-ai/pika/v2.2/text-to-video'
      : 'https://api.dev.pika.art/v1/media/pika/text-to-video';
    const headers = isFal
      ? { 'Content-Type': 'application/json', Authorization: `Key ${creds.apiKey}` }
      : { 'Content-Type': 'application/json', 'X-API-Key': creds.apiKey };
    const res = await safeFetchAllowlisted(
      spec.id,
      url,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt: cleanPrompt, aspect_ratio: normRatio, resolution: '1080p', duration: 5 }),
      },
      fetchImpl
    );
    const data = await res.json().catch(() => ({}));
    const jobId = data?.request_id || data?.job_id || data?.id;
    if (!res.ok || !jobId) {
      throw new Error(data?.detail || data?.message || `Pika API menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(jobId), status: 'submitted' };
  }

  if (spec.id === 'pixverse') {
    const sourceImageId=String(imageId||'').trim();
    if(sourceImageId&&imageUrl)throw credentialError('Pilih satu sumber gambar PixVerse.');
    if(sourceImageId&&(!/^\d+$/.test(sourceImageId)||!Number.isSafeInteger(Number(sourceImageId))))throw credentialError('ID gambar tidak valid.');
    const ok=selectedModel==='v7'?seconds>=3&&seconds<=60:['v6-max','c1','v6'].includes(selectedModel)?seconds>=1&&seconds<=15:['v5.5','v5.6'].includes(selectedModel)?[5,8,10].includes(seconds):[5,8].includes(seconds);
    if(!ok)throw credentialError('Durasi PixVerse tidak didukung.',400,'INVALID_VIDEO_DURATION');
    const url='https://app-api.pixverse.ai/openapi/v2/video/'+(hasReference?'img':'text')+'/generate';
    const payload={model:selectedModel,prompt:cleanPrompt,...(sourceImageId?{img_id:Number(sourceImageId)}:imageUrl?{img_url:imageUrl}:{aspect_ratio:normRatio}),duration:seconds,quality:'720p'};
    const res=await safeFetchAllowlisted(spec.id,url,{method:'POST',headers:{'Content-Type':'application/json','API-KEY':creds.apiKey,'Ai-trace-id':crypto.randomUUID()},body:JSON.stringify(payload)},fetchImpl);
    const data=await res.json().catch(()=>({}));
    if(!res.ok||data?.ErrCode!==0||!data?.Resp?.video_id)throw credentialError('PixVerse menolak permintaan (HTTP '+res.status+').',res.ok?502:res.status,'BYOK_UPSTREAM_ERROR');
    return {providerJobId:String(data.Resp.video_id),status:'submitted'};
  }
  if (spec.id === 'tencent_hunyuan') {
    const url = 'https://hunyuan.tencentcloudapi.com/';
    const payloadJson = JSON.stringify({ Prompt: cleanPrompt });
    const headers = buildTencentTc3Headers({
      secretId: creds.secretId,
      secretKey: creds.secretKey,
      service: 'hunyuan',
      host: 'hunyuan.tencentcloudapi.com',
      action: 'SubmitHunyuanToVideoJob',
      version: '2023-09-01',
      payloadJson,
    });
    const res = await safeFetchAllowlisted(spec.id, url, { method: 'POST', headers, body: payloadJson }, fetchImpl);
    const data = await res.json().catch(() => ({}));
    const jobId = data?.Response?.JobId;
    if (!res.ok || !jobId) {
      throw new Error(data?.Response?.Error?.Message || `Tencent Hunyuan menolak request (HTTP ${res.status}).`);
    }
    return { providerJobId: String(jobId), status: 'submitted' };
  }

  throw new Error(`Dispatch belum didukung untuk ${spec.name}.`);
}

/**
 * Polls an asynchronous video generation job at the official upstream vendor endpoint.
 */
async function pollByokVideoJobUnchecked({
  providerId,
  creds,
  providerJobId,
  fetchImpl = globalThis.fetch,
}) {
  const spec = getByokProviderSpec(providerId);
  if (!spec || !providerJobId) throw new Error('Data job tidak lengkap.');

  if (spec.id === 'renderful') {
    const task = await getRenderfulGeneration(creds.apiKey, providerJobId, fetchImpl);
    const status = task.status === 'completed' ? 'succeeded' : task.status === 'failed' ? 'failed' : 'processing';
    return { status, outputUrl: task.outputs[0] || null, error: task.error || (task.status === 'failed' ? 'Renderful gagal memproses tugas.' : null) };
  }

  if (spec.id === 'google_veo') {
    const cleanOp = String(providerJobId).replace(/^\/+/, '');
    const url = `https://generativelanguage.googleapis.com/v1beta/${cleanOp}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { 'x-goog-api-key': creds.apiKey },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.error) return { status: 'failed', error: data.error.message };
    if (data?.done) {
      const uri =
        data?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri ||
        data?.response?.videos?.[0]?.uri ||
        '';
      return { status: uri ? 'succeeded' : 'failed', outputUrl: uri || undefined };
    }
    return { status: 'processing' };
  }

  if (spec.id === 'kling') {
    const jwt = signKlingJwt(creds.accessKey, creds.secretKey);
    const url = `https://api.klingai.com/v1/videos/text2video/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${jwt}` },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    const st = data?.data?.task_status;
    if (st === 'succeed') {
      return { status: 'succeeded', outputUrl: data?.data?.task_result?.videos?.[0]?.url };
    }
    if (st === 'failed') {
      return { status: 'failed', error: data?.data?.task_status_msg || 'Kling task failed.' };
    }
    return { status: 'processing' };
  }

  if (spec.id === 'runway') {
    const url = `https://api.dev.runwayml.com/v1/tasks/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${creds.apiKey}`,
        'X-Runway-Version': '2024-11-06',
      },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.status === 'SUCCEEDED') return { status: 'succeeded', outputUrl: data?.output?.[0] };
    if (data?.status === 'FAILED' || data?.status === 'CANCELLED') {
      return { status: 'failed', error: data?.failure || 'Runway task failed.' };
    }
    return { status: 'processing' };
  }

  if (spec.id === 'seedance') {
    const url = `https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${creds.apiKey}` },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.status === 'succeeded') return { status: 'succeeded', outputUrl: data?.content?.video_url };
    if (data?.status === 'failed' || data?.status === 'cancelled' || data?.status === 'expired') {
      return { status: 'failed', error: data?.error?.message || 'Seedance task failed.' };
    }
    return { status: 'processing' };
  }

  if (spec.id === 'luma') {
    const url = `https://api.lumalabs.ai/dream-machine/v1/generations/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${creds.apiKey}`, Accept: 'application/json' },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.state === 'completed') return { status: 'succeeded', outputUrl: data?.assets?.video };
    if (data?.state === 'failed') return { status: 'failed', error: data?.failure_reason || 'Luma task failed.' };
    return { status: 'processing' };
  }

  if (spec.id === 'wan') {
    const url = `https://dashscope-intl.aliyuncs.com/api/v1/tasks/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${creds.apiKey}` },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    const st = data?.output?.task_status;
    if (st === 'SUCCEEDED') return { status: 'succeeded', outputUrl: data?.output?.video_url };
    if (st === 'FAILED' || st === 'CANCELED') return { status: 'failed', error: data?.output?.message || 'Wan task failed.' };
    return { status: 'processing' };
  }

  if (spec.id === 'minimax') {
    const url = `https://api.minimax.io/v1/query/video_generation?task_id=${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${creds.apiKey}` },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.status === 'Success') {
      const fileId = data?.file_id;
      if (fileId) {
        const fileRes = await safeFetchAllowlisted(
          spec.id,
          `https://api.minimax.io/v1/files/retrieve?file_id=${encodeURIComponent(fileId)}`,
          { method: 'GET', headers: { Authorization: `Bearer ${creds.apiKey}` } },
          fetchImpl
        );
        const fileJson = await fileRes.json().catch(() => ({}));
        return { status: 'succeeded', outputUrl: fileJson?.file?.download_url };
      }
      return { status: 'succeeded' };
    }
    if (data?.status === 'Fail') return { status: 'failed', error: 'MiniMax task failed.' };
    return { status: 'processing' };
  }

  if (spec.id === 'openai') {
    const url = `https://api.openai.com/v1/videos/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${creds.apiKey}` },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.status === 'completed') {
      return {
        status: 'succeeded',
        outputUrl: data?.output_url || `https://api.openai.com/v1/videos/${encodeURIComponent(providerJobId)}/content`,
      };
    }
    if (data?.status === 'failed') return { status: 'failed', error: data?.error?.message || 'OpenAI Sora job failed.' };
    return { status: 'processing' };
  }

  if (spec.id === 'pika') {
    const isFal = creds.apiKey.includes(':');
    const url = isFal
      ? `https://queue.fal.run/fal-ai/pika/v2.2/text-to-video/requests/${encodeURIComponent(providerJobId)}/status`
      : `https://api.dev.pika.art/v1/media/jobs/${encodeURIComponent(providerJobId)}`;
    const headers = isFal
      ? { Authorization: `Key ${creds.apiKey}` }
      : { 'X-API-Key': creds.apiKey };
    const res = await safeFetchAllowlisted(spec.id, url, { method: 'GET', headers }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    if (data?.status === 'COMPLETED' || data?.status === 'finished') {
      return { status: 'succeeded', outputUrl: data?.response_url || data?.video?.url };
    }
    if (data?.status === 'FAILED' || data?.status === 'failed') {
      return { status: 'failed', error: 'Pika task failed.' };
    }
    return { status: 'processing' };
  }

  if (spec.id === 'pixverse') {
    const url = `https://app-api.pixverse.ai/openapi/v2/video/result/${encodeURIComponent(providerJobId)}`;
    const res = await safeFetchAllowlisted(spec.id, url, {
      method: 'GET',
      headers: { 'API-KEY': creds.apiKey, 'Ai-trace-id': crypto.randomUUID() },
    }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    const st = data?.Resp?.status;
    if (st === 1) return { status: 'succeeded', outputUrl: data?.Resp?.url };
    if (st === 7 || st === 8) return { status: 'failed', error: 'PixVerse task failed.' };
    return { status: 'processing' };
  }

  if (spec.id === 'tencent_hunyuan') {
    const url = 'https://hunyuan.tencentcloudapi.com/';
    const payloadJson = JSON.stringify({ JobId: providerJobId });
    const headers = buildTencentTc3Headers({
      secretId: creds.secretId,
      secretKey: creds.secretKey,
      service: 'hunyuan',
      host: 'hunyuan.tencentcloudapi.com',
      action: 'QueryHunyuanToVideoJob',
      version: '2023-09-01',
      payloadJson,
    });
    const res = await safeFetchAllowlisted(spec.id, url, { method: 'POST', headers, body: payloadJson }, fetchImpl);
    if(!res.ok)throw credentialError('Provider menolak pemeriksaan status (HTTP '+res.status+').',res.status,'BYOK_POLL_FAILED');
    const data = await res.json().catch(() => ({}));
    const st = data?.Response?.Status;
    if (st === 'DONE') return { status: 'succeeded', outputUrl: data?.Response?.ResultVideoUrl };
    if (st === 'FAIL') return { status: 'failed', error: data?.Response?.ErrorMessage || 'Hunyuan job failed.' };
    return { status: 'processing' };
  }

  return { status: 'processing' };
}

export async function pollByokVideoJob(args){
 const spec=getByokProviderSpec(args.providerId);
 if(!spec||!BYOK_DYNAMIC_CAPABILITIES[spec.id]?.includes('text-to-video')) return {status:'failed',error:'Konektor video tidak tersedia.'};
 const result=await pollByokVideoJobUnchecked(args);
 if(result.status!=='succeeded')return result;
 try{const u=new URL(String(result.outputUrl||''));if(u.protocol==='https:'&&!u.username&&!u.password)return result;}catch{}
 return {status:'failed',error:'Provider selesai tanpa URL video HTTPS yang dapat digunakan.'};
}
export async function handleByokRequest(req, res, { adminSupabase, sessionUser, isPro }) {
  const byokAction = String(req.query?.byokAction || req.body?.byokAction || 'status');
  const isStatusRequest = req.method === 'GET' || byokAction === 'status';
  if (!BYOK_VIDEO_CONNECT_RELEASED && !isStatusRequest) {
    const modelType = String(req.body?.type || req.query?.type || 'text-to-image').trim();
    if (byokAction !== 'renderful_models' || !['text-to-image', 'image-to-image'].includes(modelType)) {
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(404).end();
    }
  }
  const kms = resolveVaultMasterKey();

  // 1. List Vault Status + Saved Masked Credentials + Recent Jobs
  if (isStatusRequest) {
    const { data: rows } = await adminSupabase
      .from('provider_credentials')
      .select('id, provider, masked_suffix, created_at, last_used_at, iv, auth_tag, encrypted_data, encrypted_data_key')
      .eq('user_id', sessionUser.id);

    const { data: jobRows } = !BYOK_VIDEO_CONNECT_RELEASED ? { data: [] } : await adminSupabase
      .from('video_generation_jobs')
      .select('id, project_id, scene_number, model_id, status, provider_job_id, output_url, error_message, created_at, updated_at')
      .eq('user_id', sessionUser.id)
      .order('created_at', { ascending: false })
      .limit(20);

    const savedMap = new Map((rows || []).map((r) => [r.provider, r]));
    const providers = BYOK_PROVIDERS.filter(spec => BYOK_VIDEO_CONNECT_RELEASED
      ? CONNECTABLE_BYOK_PROVIDERS.includes(spec) || savedMap.has(spec.id)
      : spec.id === 'renderful' && savedMap.has(spec.id)).map((spec) => {
      const row = savedMap.get(spec.id);
      return {
        id: spec.credId,
        providerId: spec.id,
        modelId: spec.modelId,
        provider: spec.name,
        vendor: spec.vendor,
        maskedKey: row ? row.masked_suffix : 'Belum dikonfigurasi',
        ...(row ? readCredentialVerification(row) : { status: 'unconfigured', verificationMessage: '' }),
        createdAt: row?.created_at || new Date().toISOString(),
        lastUsedAt: row?.last_used_at || undefined,
      };
    });

    return res.status(200).json({
      success: true,
      kmsConfigured: kms.configured,
      kmsMode: kms.mode,
      providers,
      jobs: (jobRows || []).map((j) => ({
        id: j.id,
        projectId: j.project_id,
        sceneNumber: j.scene_number,
        modelId: j.model_id,
        providerJobId: j.provider_job_id || undefined,
        status: j.status,
        outputUrl: j.output_url || undefined,
        error: j.error_message || undefined,
        createdAt: j.created_at,
        updatedAt: j.updated_at,
      })),
    });
  }

  if (!isPro) {
    return res.status(403).json({
      success: false,
      error: 'PRO_REQUIRED',
      message: 'Fitur BYOK Video Connectors khusus pengguna aktif Creator Pro.',
    });
  }

  if (!kms.configured) {
    return res.status(503).json({
      success: false,
      error: 'KMS_UNCONFIGURED',
      message: 'Master Key Vault KMS belum terkonfigurasi di environment server.',
    });
  }

  if(!['remove_credential','purge_all'].includes(byokAction)){
    const {data:cfg,error:cfgError}=await adminSupabase.from('system_settings').select('value').eq('key','byok_config').maybeSingle();
    if(cfgError||cfg?.value?.byokEnabled===false)return res.status(503).json({success:false,error:'BYOK_UNAVAILABLE',message:'BYOK sedang tidak tersedia. Tidak ada fallback.'});
  }
  // Resolve encrypted credentials from the signed-in user's own Vault row only.
  const loadUserProviderCredential = async (providerId) => {
    const spec = getByokProviderSpec(providerId);
    if (!spec) throw credentialError('Provider tidak dikenal.', 400, 'UNKNOWN_PROVIDER');
    const { data: row, error } = await adminSupabase
      .from('provider_credentials')
      .select('*')
      .eq('user_id', sessionUser.id)
      .eq('provider', spec.id)
      .maybeSingle();
    if (error) throw credentialError('Gagal membaca kredensial provider dari Vault.', 500, 'VAULT_READ_FAILED');
    if (!row) throw credentialError(`API key ${spec.name} belum disimpan pada akun Anda.`, 400, 'CREDENTIAL_NOT_CONNECTED');
    const decrypted = decryptEnvelopePayload(row);
    const verification = readCredentialVerification(row);
    if (verification.status !== 'active') {
      throw credentialError(
        verification.verificationMessage || 'API key provider belum terverifikasi. Perbarui kredensial sebelum generasi.',
        403,
        verification.status === 'failed' ? 'PROVIDER_KEY_REJECTED' : 'PROVIDER_NOT_VERIFIED'
      );
    }
    const credentials = { ...decrypted };
    delete credentials[VERIFICATION_STATUS_KEY];
    delete credentials[VERIFICATION_MESSAGE_KEY];
    return { spec, credentials, rowId: row.id };
  };

  const loadRenderfulKey = async () => {
    const { credentials, rowId } = await loadUserProviderCredential('renderful');
    const apiKey = String(credentials?.apiKey || '').trim();
    if (!apiKey) throw new RenderfulApiError('API key Renderful tidak dapat dibaca dari vault.', 400, 'RENDERFUL_KEY_UNREADABLE');
    return { apiKey, rowId };
  };

  if(byokAction==='openrouter_catalog'){
    try {
      const {credentials}=await loadUserProviderCredential('openrouter');
      const service=String(req.body?.service||'');
      if(!['text','text-to-image','image-to-image'].includes(service))throw credentialError('Jenis model tidak valid.');
      return res.status(200).json({success:true,models:await publicOpenRouterCatalog(credentials.apiKey,service)});
    }catch(error){return res.status(Number(error?.status)||502).json({success:false,error:error?.code||'OPENROUTER_CATALOG_FAILED',message:'Katalog OpenRouter tidak dapat dimuat.'});}
  }
  // Shared dynamic studio actions. Renderful uses its live API catalog; native video
  // integrations use provider-specific compatibility catalogs until their list APIs exist.
  const dynamicActions = new Set(['dynamic_models', 'dynamic_submit', 'dynamic_task', 'dynamic_upload_input']);
  if (dynamicActions.has(byokAction)) {
    try {
      const providerId = String(req.body?.providerId || '').trim();
      const spec = getByokProviderSpec(providerId);
      if (!spec) throw credentialError('Pilih provider BYOK yang valid.', 400, 'UNKNOWN_PROVIDER');
      const { credentials, rowId } = await loadUserProviderCredential(spec.id);
      const service = String(req.body?.service || '').trim();
      const capabilities = BYOK_DYNAMIC_CAPABILITIES[spec.id] || [];

      if (byokAction === 'dynamic_models') {
        if (!capabilities.includes(service)) throw credentialError('Layanan ini tidak didukung oleh provider yang dipilih.', 400, 'UNSUPPORTED_PROVIDER_SERVICE');
        const models = spec.id === 'renderful' ? await listRenderfulModels(credentials.apiKey, service) : spec.id === 'openrouter' ? await publicOpenRouterCatalog(credentials.apiKey, service) : getByokCompatibilityModels(spec.id, service);
        await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
        return res.status(200).json({
          success: true, providerId: spec.id, service, models,
          catalogSource: ['renderful','openrouter'].includes(spec.id) ? 'provider_api' : 'compatibility',
        });
      }

      if (byokAction === 'dynamic_submit') {
        if (!capabilities.includes(service)) throw credentialError('Layanan ini tidak didukung oleh provider yang dipilih.', 400, 'UNSUPPORTED_PROVIDER_SERVICE');
        const model = String(req.body?.model || '').trim();
        if (!model) throw credentialError('Pilih model dari katalog provider terlebih dahulu.', 400, 'MODEL_REQUIRED');
        const prompt = String(req.body?.prompt || '').trim();
        const mediaUrl = String(req.body?.mediaUrl || '').trim();
        const mediaKind = String(req.body?.mediaKind || '').trim();
        if (prompt.length > 8000) throw credentialError('Prompt melebihi 8.000 karakter.', 400, 'PROMPT_TOO_LONG');

        let created;
        if (spec.id==='openrouter'){
          const needsImage=service==='image-to-image'||service==='image-to-video';
          if(needsImage&&!mediaUrl)throw credentialError('Gambar sumber diperlukan.');
          if(!needsImage&&mediaUrl)throw credentialError('Pilih layanan dengan referensi gambar.');
          if(service.endsWith('-image')){
            const image=await generateOpenRouterImage({key:credentials.apiKey,model,prompt,refs:mediaUrl?[mediaUrl]:[],aspectRatio:req.body?.aspectRatio,quality:req.body?.quality});
            return res.status(200).json({success:true,task:{id:crypto.randomUUID(),status:'completed',outputs:[image.imageDataUrl],type:service,model}});
          }
          const job=await submitOpenRouterVideo({key:credentials.apiKey,model,prompt,imageUrl:mediaUrl,duration:req.body?.durationSec,aspectRatio:req.body?.aspectRatio,resolution:req.body?.resolution});
          return res.status(200).json({success:true,task:{id:signOpenRouterJob(job,sessionUser.id,kms.keyBuffer),status:'submitted',type:service,model}});
        }
        if (spec.id === 'renderful') {
          const promptRequired = service === 'text-to-image' || service === 'text-to-video' || service === 'image-to-video';
          if (promptRequired && !prompt) throw credentialError('Prompt wajib diisi untuk layanan ini.', 400, 'PROMPT_REQUIRED');
          if (['image-to-image', 'image-to-video', 'upscale'].includes(service) && !mediaUrl) throw credentialError('Layanan ini membutuhkan gambar atau video sumber.', 400, 'MEDIA_REQUIRED');
          if (mediaUrl && !/^https:\/\//i.test(mediaUrl)) throw credentialError('URL media sumber harus HTTPS.', 400, 'INVALID_MEDIA_URL');
          const liveModels = await listRenderfulModels(credentials.apiKey, service);
          if (!liveModels.some((item) => item.id === model)) throw credentialError('Model tidak ditemukan pada katalog terbaru provider.', 400, 'MODEL_NOT_IN_PROVIDER_CATALOG');
          const payload = { type: service, model, ...(prompt ? { prompt } : {}) };
          if (mediaUrl) {
            if (service === 'upscale' && mediaKind === 'video') payload.video_url = mediaUrl;
            else payload.image_url = mediaUrl;
          }
          created = await createRenderfulGeneration(credentials.apiKey, payload);
        } else {
          const imageToVideo = service === 'image-to-video';
          if (service !== 'text-to-video' && !imageToVideo) {
            throw credentialError('Adapter generasi untuk layanan ini belum tersedia.', 400, 'UNSUPPORTED_PROVIDER_SERVICE');
          }
          const imageId = String(req.body?.mediaId || '').trim();
          if(imageToVideo&&!imageId&&!mediaUrl)throw credentialError('Gambar sumber diperlukan.',400,'MEDIA_REQUIRED');
          if(!imageToVideo&&(imageId||mediaUrl))throw credentialError('Pilih image-to-video untuk gambar sumber.');
          const compatibilityModels = getByokCompatibilityModels(spec.id, service);
          if (!compatibilityModels.some((item) => item.id === model)) throw credentialError('Model tidak termasuk katalog kompatibilitas provider ini.', 400, 'MODEL_NOT_IN_PROVIDER_CATALOG');
          const dispatched = await dispatchByokVideoJob({
            providerId: spec.id,
            creds: credentials,
            prompt,
            modelId: model,
            ...(imageId ? { imageId } : {}),
            ...(mediaUrl ? { imageUrl:mediaUrl } : {}),
            aspectRatio: String(req.body?.aspectRatio || '9:16'),
            durationSec: req.body?.durationSec == null ? (spec.id==='minimax'?6:5) : Number(req.body.durationSec),
          });
          created = { id: dispatched.providerJobId, status: dispatched.status };
        }
        await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
        return res.status(200).json({ success: true, task: { id: created.id, status: created.status, type: service, model } });
      }

      if (byokAction === 'dynamic_task') {
        const taskId = String(req.body?.taskId || '').trim();
        if (!taskId) throw credentialError('ID tugas tidak ditemukan.', 400, 'TASK_ID_REQUIRED');
        if(spec.id==='openrouter'){
          const url=verifyOpenRouterJob(taskId,sessionUser.id,kms.keyBuffer);
          const result=await pollOpenRouterVideo(credentials.apiKey,url);
          return res.status(200).json({success:true,task:{id:taskId,status:result.status==='succeeded'?'completed':result.status,outputs:result.outputUrl?[result.outputUrl]:[],error:result.error||null}});
        }
        if (spec.id === 'renderful') {
          const task = await getRenderfulGeneration(credentials.apiKey, taskId);
          return res.status(200).json({ success: true, task });
        }
        const polled = await pollByokVideoJob({ providerId: spec.id, creds: credentials, providerJobId: taskId });
        return res.status(200).json({
          success: true,
          task: {
            id: taskId,
            status: polled.status === 'succeeded' ? 'completed' : polled.status === 'failed' ? 'failed' : 'processing',
            outputs: polled.outputUrl ? [polled.outputUrl] : [],
            error: polled.error || null,
          },
        });
      }

      if (byokAction === 'dynamic_upload_input') {
        const raw = String(req.body?.dataUrl || '');
        if (spec.id === 'pixverse') {
          const imageMatch = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
          if (!imageMatch) throw credentialError('PixVerse image-to-video memerlukan gambar PNG, JPG, atau WEBP.', 400, 'INVALID_UPLOAD');
          const bytes = Buffer.from(imageMatch[2], 'base64');
          if (bytes.length === 0 || bytes.length > 3 * 1024 * 1024) throw credentialError('Ukuran gambar PixVerse maksimal 3 MB pada endpoint preview ini.', 413, 'UPLOAD_TOO_LARGE');
          const mimeType = `image/${imageMatch[1]}`;
          const extension = imageMatch[1] === 'jpeg' ? 'jpg' : imageMatch[1];
          const formData = new FormData();
          formData.append('image', new Blob([bytes], { type: mimeType }), `fixprom-source.${extension}`);
          const uploadRes = await safeFetchAllowlisted(
            spec.id,
            'https://app-api.pixverse.ai/openapi/v2/image/upload',
            {
              method: 'POST',
              headers: { 'API-KEY': credentials.apiKey, 'Ai-trace-id': crypto.randomUUID() },
              body: formData,
            }
          );
          const uploadData = await uploadRes.json().catch(() => ({}));
          const imgId = uploadData?.Resp?.img_id;
          if (!uploadRes.ok || uploadData?.ErrCode !== 0 || !imgId) {
            const errCodeLabel = uploadData?.ErrCode !== undefined ? `, ErrCode ${uploadData.ErrCode}` : '';
            throw credentialError(
              uploadData?.ErrMsg || `PixVerse menolak unggahan gambar (HTTP ${uploadRes.status}${errCodeLabel}).`,
              uploadRes.status || 502,
              'PIXVERSE_IMAGE_UPLOAD_FAILED'
            );
          }
          await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
          return res.status(200).json({ success: true, imgId: String(imgId), mediaKind: 'image' });
        }
        if (!['renderful','runway','seedance','luma','wan','minimax','openrouter'].includes(spec.id)) throw credentialError('Upload input dinamis belum didukung oleh provider ini.', 400, 'UPLOAD_NOT_SUPPORTED');
        const imageMatch = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
        const videoMatch = /^data:video\/(mp4|webm|quicktime);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
        const match = imageMatch || videoMatch;
        if (!match) throw credentialError('File sumber harus gambar PNG/JPG/WEBP atau video MP4/WEBM/MOV yang valid.', 400, 'INVALID_UPLOAD');
        const isVideo = Boolean(videoMatch);
        if(spec.id!=='renderful'&&isVideo)throw credentialError('Konektor ini membutuhkan gambar.');
        const bytes = Buffer.from(match[2], 'base64');
        if (bytes.length === 0 || bytes.length > (isVideo ? 40 : 8) * 1024 * 1024) throw credentialError(isVideo ? 'Ukuran video sumber maksimal 40 MB.' : 'Ukuran gambar referensi maksimal 8 MB.', 413, 'UPLOAD_TOO_LARGE');
        const ext = match[1] === 'jpeg' ? 'jpg' : match[1] === 'quicktime' ? 'mov' : match[1];
        const bucket = 'renderful-temp-inputs';
        const path = `${sessionUser.id}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
        try { await adminSupabase.storage.createBucket(bucket, { public: false }); } catch { /* bucket may already exist */ }
        const contentType = `${isVideo ? 'video' : 'image'}/${match[1]}`;
        const { error: uploadError } = await adminSupabase.storage.from(bucket).upload(path, bytes, { contentType, upsert: false });
        if (uploadError) throw credentialError('Gagal mengunggah file sumber ke penyimpanan sementara.', 500, 'UPLOAD_FAILED');
        const { data: signed, error: signError } = await adminSupabase.storage.from(bucket).createSignedUrl(path, 1800);
        if (signError || !signed?.signedUrl) throw credentialError('Gagal membuat URL sementara untuk provider.', 500, 'SIGNED_URL_FAILED');
        return res.status(200).json({ success: true, url: signed.signedUrl, bucket, path, mediaKind: isVideo ? 'video' : 'image', expiresInSec: 1800 });
      }
    } catch (error) {
      return res.status(Number(error?.status) || 502).json({
        success: false,
        error: error?.code || 'BYOK_PROVIDER_REQUEST_FAILED',
        message: error?.message || 'Permintaan BYOK gagal diproses.',
      });
    }
  }
  const renderfulFailure = (res, error) => res.status(Number(error?.status) || 502).json({
    success: false,
    error: error?.code || 'RENDERFUL_REQUEST_FAILED',
    message: error?.message || 'Permintaan Renderful gagal diproses.',
  });
  const renderfulActions = new Set(['renderful_models', 'renderful_generate_image', 'renderful_submit', 'renderful_task', 'renderful_upload_input']);
  const renderfulAction = renderfulActions.has(byokAction) ? byokAction : '';
  if (renderfulAction) {
    try {
      const { apiKey, rowId } = await loadRenderfulKey();
      if (renderfulAction === 'renderful_models') {
        const requestedType = String(req.body?.type || req.query?.type || 'text-to-image').trim();
        const type = ['text-to-image', 'image-to-image', 'image-to-video', 'text-to-video', 'upscale'].includes(requestedType) ? requestedType : 'text-to-image';
        const models = await listRenderfulModels(apiKey, type);
        await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
        return res.status(200).json({ success: true, type, models });
      }
      if (renderfulAction === 'renderful_generate_image') {
        const prompt = String(req.body?.prompt || '').trim();
        const imageUrl = String(req.body?.imageUrl || '').trim();
        if (!prompt) return res.status(400).json({ success: false, message: 'Prompt gambar wajib diisi.' });
        if (prompt.length > 8000) return res.status(400).json({ success: false, message: 'Prompt gambar melebihi 8.000 karakter.' });
        if (imageUrl && !/^https:\/\//i.test(imageUrl)) return res.status(400).json({ success: false, message: 'Renderful hanya menerima URL gambar publik HTTPS, bukan data URI/base64.' });
        const requestedModel = String(req.body?.model || '').trim();
        if (!requestedModel) return res.status(400).json({ success: false, message: 'Pilih model Renderful dari katalog terlebih dahulu.' });
        const model = requestedModel;
        if (!/^[a-zA-Z0-9._:/-]{2,120}$/.test(model)) return res.status(400).json({ success: false, message: 'ID model Renderful tidak valid.' });
        const payload = {
          type: imageUrl ? 'image-to-image' : 'text-to-image',
          model,
          prompt,
          ...(imageUrl ? { image_url: imageUrl } : {}),
        };
        const created = await createRenderfulGeneration(apiKey, payload);
        await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
        return res.status(200).json({ success: true, task: { id: created.id, status: created.status, type: payload.type, model } });
      }
      if (renderfulAction === 'renderful_submit') {
        const service = String(req.body?.service || '').trim();
        const supported = ['text-to-image', 'image-to-image', 'text-to-video', 'image-to-video', 'upscale'];
        if (!supported.includes(service)) return res.status(400).json({ success: false, message: 'Layanan Renderful tidak didukung.' });
        const model = String(req.body?.model || '').trim();
        if (!/^[a-zA-Z0-9._:/-]{2,120}$/.test(model)) return res.status(400).json({ success: false, message: 'Pilih model Renderful dari katalog terlebih dahulu.' });
        const prompt = String(req.body?.prompt || '').trim();
        const mediaUrl = String(req.body?.mediaUrl || '').trim();
        const mediaKind = String(req.body?.mediaKind || '').trim();
        const promptRequired = service === 'text-to-image' || service === 'text-to-video' || service === 'image-to-video';
        if (promptRequired && !prompt) return res.status(400).json({ success: false, message: 'Prompt wajib diisi untuk layanan ini.' });
        if (prompt.length > 8000) return res.status(400).json({ success: false, message: 'Prompt melebihi 8.000 karakter.' });
        if (['image-to-image', 'image-to-video', 'upscale'].includes(service) && !mediaUrl) return res.status(400).json({ success: false, message: 'Layanan ini membutuhkan gambar atau video sumber.' });
        if (mediaUrl && !/^https:\/\//i.test(mediaUrl)) return res.status(400).json({ success: false, message: 'Renderful hanya menerima URL media publik HTTPS.' });
        const payload = { type: service, model, ...(prompt ? { prompt } : {}) };
        if (mediaUrl) {
          if (service === 'upscale' && mediaKind === 'video') payload.video_url = mediaUrl;
          else payload.image_url = mediaUrl;
        }
        const created = await createRenderfulGeneration(apiKey, payload);
        await adminSupabase.from('provider_credentials').update({ last_used_at: new Date().toISOString() }).eq('id', rowId);
        return res.status(200).json({ success: true, task: { id: created.id, status: created.status, type: service, model } });
      }
      if (renderfulAction === 'renderful_task') {
        const task = await getRenderfulGeneration(apiKey, String(req.body?.taskId || ''));
        return res.status(200).json({ success: true, task });
      }
      if (renderfulAction === 'renderful_upload_input') {
        const raw = String(req.body?.dataUrl || '');
        const imageMatch = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
        const videoMatch = /^data:video\/(mp4|webm|quicktime);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
        const match = imageMatch || videoMatch;
        if (!match) return res.status(400).json({ success: false, message: 'File sumber harus gambar PNG/JPG/WEBP atau video MP4/WEBM/MOV yang valid.' });
        const isVideo = Boolean(videoMatch);
        const bytes = Buffer.from(match[2], 'base64');
        if (bytes.length === 0 || bytes.length > (isVideo ? 40 : 8) * 1024 * 1024) return res.status(413).json({ success: false, message: isVideo ? 'Ukuran video sumber maksimal 40 MB.' : 'Ukuran gambar referensi maksimal 8 MB.' });
        const ext = match[1] === 'jpeg' ? 'jpg' : match[1] === 'quicktime' ? 'mov' : match[1];
        const bucket = 'renderful-temp-inputs';
        const path = `${sessionUser.id}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
        try { await adminSupabase.storage.createBucket(bucket, { public: false }); } catch { /* bucket may already exist */ }
        const { error: uploadError } = await adminSupabase.storage.from(bucket).upload(path, bytes, { contentType: `${isVideo ? 'video' : 'image'}/${match[1]}`, upsert: false });
        if (uploadError) return res.status(500).json({ success: false, message: 'Gagal mengunggah gambar referensi sementara ke storage server.' });
        const { data: signed, error: signError } = await adminSupabase.storage.from(bucket).createSignedUrl(path, 1800);
        if (signError || !signed?.signedUrl) return res.status(500).json({ success: false, message: 'Gagal membuat URL sementara untuk Renderful.' });
        return res.status(200).json({ success: true, url: signed.signedUrl, bucket, path, mediaKind: isVideo ? 'video' : 'image', expiresInSec: 1800 });
      }
    } catch (error) {
      return renderfulFailure(res, error);
    }
  }

  // 2. Save & Verify Encrypted Provider Credential
  if (byokAction === 'save_credential') {
    const { providerId, credentials } = req.body || {};
    const spec = getByokProviderSpec(providerId);
    if (spec && !CONNECTABLE_BYOK_PROVIDERS.includes(spec)) {
      return res.status(410).json({ success: false, error: 'CONNECTOR_RETIRED', message: 'Konektor ini tidak menerima kunci baru.' });
    }
    const fieldCheck = validateProviderFields(spec, credentials);
    if (!fieldCheck.ok) {
      return res.status(400).json({ success: false, message: fieldCheck.message });
    }

    const handshake = await verifyByokProviderHandshake(spec.id, fieldCheck.cleaned);
    const verificationStatus = handshake.ok
      ? 'active'
      : ([401, 403].includes(Number(handshake.status)) ? 'failed' : 'unverified');
    const verificationMessage = handshake.ok
      ? ''
      : String(handshake.message || 'Provider belum dapat memverifikasi API key.').slice(0, 400);

    // Verification state is encrypted with the key in the existing vault row; no schema change.
    const encrypted = encryptEnvelopePayload({
      ...fieldCheck.cleaned,
      [VERIFICATION_STATUS_KEY]: verificationStatus,
      [VERIFICATION_MESSAGE_KEY]: verificationMessage,
    });
    const { error: upsertErr } = await adminSupabase
      .from('provider_credentials')
      .upsert(
        {
          user_id: sessionUser.id,
          provider: spec.id,
          masked_suffix: encrypted.masked_suffix,
          iv: encrypted.iv,
          auth_tag: encrypted.auth_tag,
          encrypted_data: encrypted.encrypted_data,
          encrypted_data_key: encrypted.encrypted_data_key,
          last_used_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' }
      );

    if (upsertErr) {
      return res.status(500).json({
        success: false,
        error: 'VAULT_DB_ERROR',
        message: 'Gagal menyimpan kredensial terenkripsi ke Vault Supabase.',
      });
    }

    return res.status(200).json({
      success: true,
      providerId: spec.id,
      maskedKey: encrypted.masked_suffix,
      verifiedEndpoint: handshake.verifiedEndpoint,
      verificationStatus,
      verificationMessage,
      message: handshake.ok
        ? `${spec.name} berhasil diverifikasi & dienkripsi (AES-256-GCM Envelope Vault).`
        : `API key ${spec.name} sudah disimpan secara terenkripsi, tetapi belum dapat digunakan. ${verificationMessage}`,
    });
  }

  // 3. Remove One Credential
  if (byokAction === 'remove_credential') {
    const spec = getByokProviderSpec(req.body?.providerId || '');
    if (!spec) return res.status(400).json({ success: false, message: 'Provider tidak dikenal.' });

    const { error } = await adminSupabase
      .from('provider_credentials')
      .delete()
      .eq('user_id', sessionUser.id)
      .eq('provider', spec.id);

    if (error) return res.status(500).json({ success: false, error: 'VAULT_DELETE_FAILED' });
    return res.status(200).json({ success: true, providerId: spec.id });
  }

  // 4. Purge All User Credentials
  if (byokAction === 'purge_all') {
    const { error } = await adminSupabase
      .from('provider_credentials')
      .delete()
      .eq('user_id', sessionUser.id);

    if (error) return res.status(500).json({ success: false, error: 'VAULT_DELETE_FAILED' });
    return res.status(200).json({ success: true });
  }

  // 5. Submit Asynchronous Video Generation Job
  if (byokAction === 'submit_job') {
    const {
      providerId,
      modelId,
      projectId = '',
      sceneNumber = 1,
      prompt = '',
      aspectRatio = '9:16',
      durationSec = 8,
      imageUrl = '',
      remoteModelId: requestedRemoteModel = '',
    } = req.body || {};

    const spec = getByokProviderSpec(providerId || modelId);
    if (!spec) {
      return res.status(400).json({
        success: false,
        message: 'Pilih target model video AI spesifik (bukan Universal Neutral) untuk mengirim job BYOK.',
      });
    }

    if (!CONNECTABLE_BYOK_PROVIDERS.includes(spec)) {
      return res.status(410).json({ success: false, error: 'CONNECTOR_RETIRED', message: 'Konektor video ini sudah tidak tersedia.' });
    }
    if(spec.id==='openrouter') return res.status(400).json({success:false,message:'Gunakan BYOK Studio untuk memilih parameter model OpenRouter.'});
    if(!UUID_RE.test(String(projectId))) return res.status(400).json({success:false,message:'Simpan proyek sebelum mengirim pekerjaan video.'});
    const {data:ownedProject,error:projectError}=await adminSupabase.from('projects').select('id').eq('id',projectId).eq('user_id',sessionUser.id).maybeSingle();
    if(projectError||!ownedProject)return res.status(404).json({success:false,message:'Proyek tidak ditemukan pada akun Anda.'});
    const { data: credRow } = await adminSupabase
      .from('provider_credentials')
      .select('*')
      .eq('user_id', sessionUser.id)
      .eq('provider', spec.id)
      .maybeSingle();

    if (!credRow) {
      return res.status(400).json({
        success: false,
        error: 'CREDENTIAL_NOT_CONNECTED',
        message: `Kunci API untuk ${spec.name} belum dihubungkan di halaman BYOK Video Connect.`,
      });
    }

    let decryptedCreds = null;
    let persistedJobId = '';
    try {
      decryptedCreds = decryptEnvelopePayload(credRow);
      const verification = readCredentialVerification(credRow);
      if (verification.status !== 'active') {
        throw credentialError(
          verification.verificationMessage || 'API key provider belum terverifikasi. Perbarui kredensial sebelum generasi.',
          403,
          verification.status === 'failed' ? 'PROVIDER_KEY_REJECTED' : 'PROVIDER_NOT_VERIFIED'
        );
      }
      delete decryptedCreds[VERIFICATION_STATUS_KEY];
      delete decryptedCreds[VERIFICATION_MESSAGE_KEY];
      const {data:pending,error:pendingError}=await adminSupabase.from('video_generation_jobs').insert({
        user_id:sessionUser.id,project_id:projectId,scene_number:Number(sceneNumber)||1,model_id:spec.modelId,status:'queued'
      }).select('id').maybeSingle();
      if(pendingError||!pending?.id)return res.status(503).json({success:false,message:'Pekerjaan tidak dapat dicatat. Provider belum dipanggil.'});
      persistedJobId=pending.id;
      const dispatched = await dispatchByokVideoJob({
        providerId: spec.id,
        creds: decryptedCreds,
        prompt,
        aspectRatio,
        durationSec,
        imageUrl,
        modelId: requestedRemoteModel || (modelId !== spec.modelId ? modelId : ''),
      });

      await adminSupabase
        .from('provider_credentials')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', credRow.id);

      const {error:saveError}=await adminSupabase.from('video_generation_jobs').update({status:'submitted',provider_job_id:dispatched.providerJobId,updated_at:new Date().toISOString()}).eq('id',persistedJobId).eq('user_id',sessionUser.id);
      if(saveError)return res.status(503).json({success:false,error:'VIDEO_JOB_RECORD_UNCONFIRMED',message:'Provider menerima pekerjaan, tetapi catatan belum dapat diperbarui. Jangan ulangi sebelum memeriksa dashboard provider.'});
      return res.status(200).json({
        success: true,
        job: {
          id: persistedJobId,
          projectId,
          sceneNumber: Number(sceneNumber) || 1,
          modelId: spec.modelId,
          providerId: spec.id,
          providerJobId: dispatched.providerJobId,
          status: 'submitted',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      if(persistedJobId) await adminSupabase.from('video_generation_jobs').update({status:'failed',error_message:'Dispatch tidak terkonfirmasi; periksa provider sebelum mengulang.'}).eq('id',persistedJobId).eq('user_id',sessionUser.id);
      return res.status(Number(err?.status)||502).json({
        success: false,
        error: 'UPSTREAM_DISPATCH_ERROR',
        message: err?.code ? err.message : 'Provider gagal menerima pekerjaan video. Periksa dashboard provider sebelum mengulang.',
      });
    } finally {
      decryptedCreds = null;
    }
  }

  // 6. Poll Asynchronous Video Generation Job
  if (byokAction === 'poll_job') {
    const { jobId = '', providerId = '', modelId = '', providerJobId = '' } = req.body || {};
    const spec = getByokProviderSpec(providerId || modelId);
    if (!spec || !providerJobId) {
      return res.status(400).json({ success: false, message: 'Parameter job tidak lengkap.' });
    }

    if(!UUID_RE.test(String(jobId)))return res.status(400).json({success:false,message:'ID pekerjaan tersimpan diperlukan.'});
    const {data:ownedJob,error:jobError}=await adminSupabase.from('video_generation_jobs').select('id,model_id,provider_job_id').eq('id',jobId).eq('user_id',sessionUser.id).maybeSingle();
    if(jobError||!ownedJob||ownedJob.provider_job_id!==providerJobId||ownedJob.model_id!==spec.modelId)return res.status(404).json({success:false,message:'Pekerjaan tidak ditemukan pada akun Anda.'});
    const { data: credRow } = await adminSupabase
      .from('provider_credentials')
      .select('*')
      .eq('user_id', sessionUser.id)
      .eq('provider', spec.id)
      .maybeSingle();

    if (!credRow) {
      return res.status(404).json({ success: false, message: 'Kredensial provider tidak ditemukan.' });
    }

    let decryptedCreds = null;
    try {
      decryptedCreds = decryptEnvelopePayload(credRow);
      const polled = await pollByokVideoJob({
        providerId: spec.id,
        creds: decryptedCreds,
        providerJobId,
      });

      if (UUID_RE.test(String(jobId))) {
        await adminSupabase
          .from('video_generation_jobs')
          .update({
            status: polled.status,
            output_url: polled.outputUrl || null,
            error_message: polled.error || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', jobId)
          .eq('user_id', sessionUser.id);
      }

      return res.status(200).json({
        success: true,
        status: polled.status,
        outputUrl: polled.outputUrl || null,
        error: polled.error || null,
      });
    } catch (err) {
      return res.status(502).json({
        success: false,
        message: err.message || 'Gagal memeriksa status job video.',
      });
    } finally {
      decryptedCreds = null;
    }
  }

  return res.status(400).json({ success: false, error: 'UNKNOWN_BYOK_ACTION' });
}
