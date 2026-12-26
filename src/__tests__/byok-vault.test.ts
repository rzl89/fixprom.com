import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  encryptApiKey,
  decryptApiKey,
  redactSecretHeaders,
  ALLOWED_PROVIDER_ORIGINS,
  LocalKMSAdapter,
} from '../../server/security/credential-vault';
import {
  BYOK_PROVIDERS,
  isUrlAllowlistedForProvider,
} from '@/lib/byok-providers.mjs';
import {
  signKlingJwt,
  buildTencentTc3Headers,
  encryptEnvelopePayload,
  decryptEnvelopePayload,
  dispatchByokVideoJob,
} from '@/lib/byok-server-engine.mjs';

describe('BYOK Security, Envelope Encryption Vault & Dec 2026 Vendor Compliance', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.KMS_MASTER_KEY;
    delete process.env.OAUTH_SIGNING_SECRET;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('should prevent encryption when KMS is unconfigured', async () => {
    const unconfiguredKms = new LocalKMSAdapter();
    expect(unconfiguredKms.isConfigured()).toBe(false);

    await expect(
      encryptApiKey('sk-sample-test-key-12345', 'runway', unconfiguredKms)
    ).rejects.toThrow('ENVELOPE_KMS_UNCONFIGURED');

    expect(() => encryptEnvelopePayload({ apiKey: 'sk-test' }, {})).toThrow(
      'ENVELOPE_KMS_UNCONFIGURED'
    );
  });

  it('should encrypt and decrypt using AES-256-GCM envelope pattern when KMS master key is present', async () => {
    process.env.KMS_MASTER_KEY = 'a'.repeat(32);
    const configuredKms = new LocalKMSAdapter();
    expect(configuredKms.isConfigured()).toBe(true);

    const plainKey = 'sk-runway-live-key-secret-9988';
    const encryptedPayload = await encryptApiKey(plainKey, 'runway', configuredKms);

    expect(encryptedPayload.keyId).toBeDefined();
    expect(encryptedPayload.maskedSuffix).toBe('...9988');
    expect(encryptedPayload.encryptedData).not.toContain(plainKey);
    expect(encryptedPayload.encryptedDataKey).toBeDefined();

    const decrypted = await decryptApiKey(encryptedPayload, configuredKms);
    expect(decrypted).toBe(plainKey);

    // Server multi-field JSON envelope round-trip (e.g. Kling AK + SK)
    const multiSecret = { accessKey: 'AK_KLING_12345', secretKey: 'SK_KLING_99999' };
    const row = encryptEnvelopePayload(multiSecret, process.env);
    expect(row.encrypted_data).not.toContain('SK_KLING_99999');
    expect(decryptEnvelopePayload(row, process.env)).toEqual(multiSecret);
  });

  it('should redact sensitive authorization & vendor headers from logs', () => {
    const rawHeaders = {
      'Content-Type': 'application/json',
      Authorization: 'Bearer sk-super-secret-12345',
      'X-Api-Key': 'secret-key-abc',
      'API-KEY': 'pixverse-secret',
      'x-goog-api-key': 'AIzaSecret',
      'User-Agent': 'Fixprom-Studio/1.0',
    };

    const redacted = redactSecretHeaders(rawHeaders);
    expect(redacted.Authorization).toBe('[REDACTED_BY_FIXPROM_VAULT]');
    expect(redacted['X-Api-Key']).toBe('[REDACTED_BY_FIXPROM_VAULT]');
    expect(redacted['API-KEY']).toBe('[REDACTED_BY_FIXPROM_VAULT]');
    expect(redacted['x-goog-api-key']).toBe('[REDACTED_BY_FIXPROM_VAULT]');
    expect(redacted['Content-Type']).toBe('application/json');
  });

  it('maintains strict Dec 2026 official allowlist origins across all 11 video providers and blocks SSRF', () => {
    expect(BYOK_PROVIDERS).toHaveLength(13);
    expect(ALLOWED_PROVIDER_ORIGINS.openai).toContain('https://api.openai.com/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.google_veo).toContain('https://generativelanguage.googleapis.com/');
    expect(ALLOWED_PROVIDER_ORIGINS.runway).toContain('https://api.dev.runwayml.com/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.kling).toContain('https://api.klingai.com/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.seedance).toContain('https://ark.ap-southeast.bytepluses.com/api/v3/');
    expect(ALLOWED_PROVIDER_ORIGINS.luma).toContain('https://api.lumalabs.ai/dream-machine/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.wan).toContain('https://dashscope-intl.aliyuncs.com/api/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.minimax).toContain('https://api.minimax.io/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.pixverse).toContain('https://app-api.pixverse.ai/openapi/v2/');
    expect(ALLOWED_PROVIDER_ORIGINS.pika).toContain('https://api.dev.pika.art/v1/');
    expect(ALLOWED_PROVIDER_ORIGINS.tencent_hunyuan).toContain('https://hunyuan.tencentcloudapi.com/');

    expect(isUrlAllowlistedForProvider('runway', 'https://evil.internal/metadata')).toBe(false);
    expect(isUrlAllowlistedForProvider('minimax', 'https://api.minimax.chat/v1/legacy')).toBe(false);
  });

  it('signs official Kling HS256 JWT and Tencent Cloud TC3-HMAC-SHA256 headers accurately', () => {
    const jwt = signKlingJwt('kling_ak_test', 'kling_sk_secret', 1_796_000_000);
    const parts = jwt.split('.');
    expect(parts).toHaveLength(3);
    const decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    expect(decodedPayload.iss).toBe('kling_ak_test');
    expect(decodedPayload.exp).toBe(1_796_001_800);

    const tcHeaders = buildTencentTc3Headers({
      secretId: 'AKID_TEST_123',
      secretKey: 'SK_TEST_456',
      action: 'SubmitHunyuanToVideoJob',
      payloadJson: '{"Prompt":"Sunset ocean"}',
      timestampSec: 1_796_000_000,
    });
    expect(tcHeaders.Authorization).toContain('TC3-HMAC-SHA256 Credential=AKID_TEST_123/');
    expect(tcHeaders['X-TC-Action']).toBe('SubmitHunyuanToVideoJob');
    expect(tcHeaders['X-TC-Version']).toBe('2023-09-01');
  });

  it('sends user key and official headers without calling retired providers', async () => {
    const calls:Array<{url:string;headers:Record<string,string>;body:any}>=[];
    const mockFetch=async(url:string,init:any={})=>{
      calls.push({url,headers:init.headers,body:JSON.parse(init.body)});
      if(url.includes('runwayml.com'))return Response.json({id:'rw-task-99'});
      if(url.includes('dashscope'))return Response.json({output:{task_id:'wan-task-77'}});
      if(url.includes('pixverse'))return Response.json({ErrCode:0,Resp:{video_id:554433}});
      throw new Error('Unexpected network call');
    };
    const base={creds:{apiKey:'fake-user-key'},prompt:'Test scene',durationSec:5,fetchImpl:mockFetch as any};
    for(const providerId of ['openai','google_veo','pika','tencent_hunyuan'])await expect(dispatchByokVideoJob({...base,providerId})).rejects.toBeTruthy();
    expect(calls).toHaveLength(0);
    await dispatchByokVideoJob({...base,providerId:'runway'});
    await dispatchByokVideoJob({...base,providerId:'wan'});
    await dispatchByokVideoJob({...base,providerId:'pixverse'});
    expect(calls[0].headers['X-Runway-Version']).toBe('2024-11-06');
    expect(calls[1].headers['X-DashScope-Async']).toBe('enable');
    expect(calls[2].headers['API-KEY']).toBe('fake-user-key');
    expect(calls[2].headers['Ai-trace-id']).toBeTruthy();
  });
});
