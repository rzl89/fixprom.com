import { describe, expect, it } from 'vitest';
import { openAiQuotaError, markPlatformKeyUsage } from '../lib/flowstoryboard/platform-llm-vault.mjs';

describe('Idea Studio provider failures', () => {
  it('handles the observed 429 without forwarding the platform billing link', () => {
    const error = openAiQuotaError(429, {
      message: 'You have no credits remaining. Add credits to continue using the API at https://platform.openai.com/settings/organization/billing/.',
    }, 'admin_primary');
    expect(error.code).toBe('OPENAI_QUOTA_EXHAUSTED');
    expect(error.message).toContain('Kredit Fixprom Anda tidak dipotong');
    expect(error.message).not.toContain('https');
  });

  it('distinguishes personal billing, transient limits and Fixprom credit errors', () => {
    expect(openAiQuotaError(429, { code: 'insufficient_quota' }, 'client_custom').message).toContain('pribadi');
    expect(openAiQuotaError(429, { code: 'rate_limit_exceeded' }, 'admin_primary').code).toBe('OPENAI_RATE_LIMITED');
    expect(openAiQuotaError(402, { message: 'no credits remaining' }, 'admin_primary')).toBeNull();
  });

  it('persists failed usage for the same key and records immediate recovery', async () => {
    const statuses = [];
    const filters = [];
    const query = {
      update(values) { statuses.push(values.last_status); return this; },
      eq(field, value) { filters.push([field, value]); return this; },
    };
    const options = { supabaseClient: { from: () => query }, slot: 'primary', fingerprint: 'fixture' };
    for (const status of [200, 200, 'OPENAI_QUOTA_EXHAUSTED', 200]) {
      await markPlatformKeyUsage({ ...options, status });
    }
    expect(statuses).toEqual(['200', 'OPENAI_QUOTA_EXHAUSTED', '200']);
    expect(filters).toContainEqual(['key_fingerprint', 'fixture']);
  });
});
