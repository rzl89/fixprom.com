// @ts-nocheck
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  clearPlatformLlmKeyCache,
  validateOpenAiKeyFormat,
  validatePlatformApiKeyFormat,
  encryptPlatformApiKey,
  decryptPlatformApiKey,
  resolvePlatformOpenAIKey,
  resolvePlatformGeminiKey,
  resolvePlatformResendKey,
  isPlatformKeyAuthFailure,
} from '../lib/flowstoryboard/platform-llm-vault.mjs';

const TEST_ENV = {
  PLATFORM_LLM_MASTER_KEY: 'a'.repeat(48),
  OPENAI_API_KEY: 'sk-envfallback1234567890abcdefXYZ',
  GEMINI_API_KEY: 'AIzaSyEnvFallbackGeminiKey1234567890ABCD',
  RESEND_API_KEY: 're_envFallback1234567890abcdef',
};

describe('Platform LLM Credential Vault (AES-256-GCM Envelope + Failover)', () => {
  beforeEach(() => {
    clearPlatformLlmKeyCache();
  });

  it('encrypts and decrypts primary slot via AES-256-GCM envelope without exposing plaintext in ciphertext or mask', () => {
    const plainKey = 'sk-proj-secretMiddleChunkShouldNeverLeak9876543210abcd';
    const row = encryptPlatformApiKey(plainKey, 'primary', TEST_ENV);

    expect(row.slot).toBe('primary');
    expect(row.provider).toBe('openai');
    expect(row.key_version).toBe('v1');
    expect(row.kek_id).toHaveLength(12);
    expect(row.encrypted_data).not.toContain('secretMiddleChunk');
    expect(row.encrypted_data_key).not.toContain('secretMiddleChunk');
    expect(row.masked_suffix).toBe('sk-proj-…abcd');
    expect(row.masked_suffix).not.toContain('secretMiddleChunk');
    expect(row.key_fingerprint).toHaveLength(12);

    const decrypted = decryptPlatformApiKey(row, TEST_ENV);
    expect(decrypted).toBe(plainKey);
  });

  it('enforces slot AAD binding and fails closed on mismatched or missing master key', () => {
    const plainKey = 'sk-proj-slotBindingVerificationKey1234567890abcdef';
    const row = encryptPlatformApiKey(plainKey, 'primary', TEST_ENV);

    expect(() => decryptPlatformApiKey({ ...row, slot: 'image' }, TEST_ENV)).toThrow();
    expect(() =>
      decryptPlatformApiKey(row, { ...TEST_ENV, PLATFORM_LLM_MASTER_KEY: 'b'.repeat(48) })
    ).toThrow('PLATFORM_LLM_MASTER_KEY_MISMATCH');

    expect(() => encryptPlatformApiKey(plainKey, 'primary', {})).toThrow(
      'PLATFORM_LLM_MASTER_KEY_MISSING'
    );
    expect(() =>
      encryptPlatformApiKey(plainKey, 'primary', { PLATFORM_LLM_MASTER_KEY: 'short-key' })
    ).toThrow('PLATFORM_LLM_MASTER_KEY_MISSING');
  });

  it('validates OpenAI API key format strictly', () => {
    expect(validateOpenAiKeyFormat(`sk-proj-${'x'.repeat(40)}`).ok).toBe(true);
    expect(validateOpenAiKeyFormat(`sk-proj-${'x'.repeat(20)} ${'y'.repeat(20)}`).ok).toBe(false);
    expect(validateOpenAiKeyFormat('sk-short').ok).toBe(false);
    expect(validateOpenAiKeyFormat('pk-live-123456789012345678901234').ok).toBe(false);
  });

  it('resolves priority order (slot -> primary -> env fallback) and tolerates corrupted vault rows', async () => {
    const primaryPlain = 'sk-proj-primaryAdminVaultKey1234567890abcdef';
    const imagePlain = 'sk-proj-imageAdminVaultKey1234567890abcdef';
    const primaryRow = encryptPlatformApiKey(primaryPlain, 'primary', TEST_ENV);
    const imageRow = encryptPlatformApiKey(imagePlain, 'image', TEST_ENV);

    const makeFakeSupabase = (rows) => ({
      from: () => ({
        select: () => ({
          in: async () => ({ data: rows, error: null }),
        }),
      }),
    });

    // (a) Only primary stored -> purpose 'image' uses primary and returns env as fallbackApiKey
    clearPlatformLlmKeyCache();
    const resOnlyPrimary = await resolvePlatformOpenAIKey({
      supabaseClient: makeFakeSupabase([primaryRow]),
      purpose: 'image',
      env: TEST_ENV,
    });
    expect(resOnlyPrimary.apiKey).toBe(primaryPlain);
    expect(resOnlyPrimary.source).toBe('admin_primary');
    expect(resOnlyPrimary.fallbackApiKey).toBe(TEST_ENV.OPENAI_API_KEY);

    // (b) Both primary and image stored -> purpose 'image' prefers 'admin_image'
    clearPlatformLlmKeyCache();
    const resWithImage = await resolvePlatformOpenAIKey({
      supabaseClient: makeFakeSupabase([primaryRow, imageRow]),
      purpose: 'image',
      env: TEST_ENV,
    });
    expect(resWithImage.apiKey).toBe(imagePlain);
    expect(resWithImage.source).toBe('admin_image');

    // (c) Empty vault -> falls back to Vercel server_env
    clearPlatformLlmKeyCache();
    const resEmpty = await resolvePlatformOpenAIKey({
      supabaseClient: makeFakeSupabase([]),
      purpose: 'text',
      env: TEST_ENV,
    });
    expect(resEmpty.apiKey).toBe(TEST_ENV.OPENAI_API_KEY);
    expect(resEmpty.source).toBe('server_env');

    // (d) Corrupted row -> safely falls back to Vercel server_env without throwing
    clearPlatformLlmKeyCache();
    const corruptedPrimary = { ...primaryRow, encrypted_data: 'deadbeef' };
    const resCorrupt = await resolvePlatformOpenAIKey({
      supabaseClient: makeFakeSupabase([corruptedPrimary]),
      purpose: 'text',
      env: TEST_ENV,
    });
    expect(resCorrupt.apiKey).toBe(TEST_ENV.OPENAI_API_KEY);
    expect(resCorrupt.source).toBe('server_env');
  });

  it('classifies OpenAI auth/quota failures cleanly for failover', () => {
    expect(isPlatformKeyAuthFailure(401, 'Incorrect API key provided')).toBe(true);
    expect(isPlatformKeyAuthFailure(403, 'Access denied')).toBe(true);
    expect(isPlatformKeyAuthFailure(429, 'You exceeded your current quota, please check billing')).toBe(true);
    expect(isPlatformKeyAuthFailure(429, 'Rate limit reached for requests per min')).toBe(false);
    expect(isPlatformKeyAuthFailure(500, 'Internal server error')).toBe(false);
  });

  it('wires re-auth vault endpoints and key resolver across admin-users, generate, and v1-tools', () => {
    const adminUsersSrc = readFileSync(resolve(process.cwd(), 'api/admin-users.js'), 'utf8');
    const generateSrc = readFileSync(resolve(process.cwd(), 'api/generate.js'), 'utf8');
    const v1ToolsSrc = readFileSync(resolve(process.cwd(), 'api/v1-tools.js'), 'utf8');

    expect(adminUsersSrc).toContain('save_platform_llm_key');
    expect(adminUsersSrc).toContain('delete_platform_llm_key');
    expect(adminUsersSrc).toContain('reauthPin');
    expect(adminUsersSrc).toContain('checkAdminPinWithRateLimit');

    expect(generateSrc).toContain('resolvePlatformOpenAIKey');
    expect(v1ToolsSrc).toContain('resolvePlatformOpenAIKey');
  });

  it('encrypts, decrypts, validates, and resolves Gemini and Resend vault slots', async () => {
    const geminiPlain = 'AIzaSyAdminGeminiSecretKey1234567890WXYZ';
    const resendPlain = 're_adminResendSecretKey1234567890abcd';

    expect(validatePlatformApiKeyFormat('gemini', geminiPlain).ok).toBe(true);
    expect(validatePlatformApiKeyFormat('gemini', 'sk-wrong-prefix-123456789012345').ok).toBe(false);
    expect(validatePlatformApiKeyFormat('resend', resendPlain).ok).toBe(true);
    expect(validatePlatformApiKeyFormat('resend', 'AIzaSyWrongPrefix123456789012345').ok).toBe(false);

    const geminiRow = encryptPlatformApiKey(geminiPlain, 'gemini', TEST_ENV);
    const resendRow = encryptPlatformApiKey(resendPlain, 'resend', TEST_ENV);

    expect(geminiRow.provider).toBe('gemini');
    expect(geminiRow.masked_suffix).toBe('AIza…WXYZ');
    expect(decryptPlatformApiKey(geminiRow, TEST_ENV)).toBe(geminiPlain);

    expect(resendRow.provider).toBe('resend');
    expect(resendRow.masked_suffix).toBe('re_…abcd');
    expect(decryptPlatformApiKey(resendRow, TEST_ENV)).toBe(resendPlain);

    const makeFakeSupabase = (rows) => ({
      from: () => ({
        select: () => ({
          in: async () => ({ data: rows, error: null }),
        }),
      }),
    });

    clearPlatformLlmKeyCache();
    const resGeminiVault = await resolvePlatformGeminiKey({
      supabaseClient: makeFakeSupabase([geminiRow]),
      env: TEST_ENV,
    });
    expect(resGeminiVault.apiKey).toBe(geminiPlain);
    expect(resGeminiVault.source).toBe('admin_gemini');

    clearPlatformLlmKeyCache();
    const resGeminiEnv = await resolvePlatformGeminiKey({
      supabaseClient: makeFakeSupabase([]),
      env: TEST_ENV,
    });
    expect(resGeminiEnv.apiKey).toBe(TEST_ENV.GEMINI_API_KEY);
    expect(resGeminiEnv.source).toBe('server_env');

    clearPlatformLlmKeyCache();
    const resResendVault = await resolvePlatformResendKey({
      supabaseClient: makeFakeSupabase([resendRow]),
      env: TEST_ENV,
    });
    expect(resResendVault.apiKey).toBe(resendPlain);
    expect(resResendVault.source).toBe('admin_resend');
  });
});
