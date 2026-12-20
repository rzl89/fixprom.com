import { describe, expect, it } from 'vitest';
import { openAiQuotaError, markPlatformKeyUsage } from '../lib/flowstoryboard/platform-llm-vault.mjs';

describe('Idea Studio provider failures', () => {
  it('handles the observed 429 without forwarding the platform billing link', () => {
    const error = openAiQuotaError(
      429,
      {
        message:
          'You have no credits remaining. Add credits to continue using the API at https://platform.openai.com/settings/organization/billing/.',
      },
      'admin_primary',
    );
    expect(error.code).toBe('OPENAI_QUOTA_EXHAUSTED');
    expect(error.message).toContain('Kredit Fixprom Anda tidak dipotong');
    expect(error.message).not.toContain('https');
  });

  it('distinguishes personal billing, transient limits and Fixprom credit errors', () => {
    expect(openAiQuotaError(429, { code: 'insufficient_quota' }, 'client_custom').message).toContain(
      'pribadi',
    );
    expect(openAiQuotaError(429, { code: 'rate_limit_exceeded' }, 'admin_primary').code).toBe(
      'OPENAI_RATE_LIMITED',
    );
    expect(openAiQuotaError(402, { message: 'no credits remaining' }, 'admin_primary')).toBeNull();
  });

  it('persists failed usage for the same key and records immediate recovery', async () => {
    const statuses = [];
    const filters = [];
    const query = {
      update(values) {
        statuses.push(values.last_status);
        return this;
      },
      eq(field, value) {
        filters.push([field, value]);
        return this;
      },
    };
    const options = { supabaseClient: { from: () => query }, slot: 'primary', fingerprint: 'fixture' };
    for (const status of [200, 200, 'OPENAI_QUOTA_EXHAUSTED', 200]) {
      await markPlatformKeyUsage({ ...options, status });
    }
    expect(statuses).toEqual(['200', 'OPENAI_QUOTA_EXHAUSTED', '200']);
    expect(filters).toContainEqual(['key_fingerprint', 'fixture']);
  });
});

describe('Admin-only OpenAI diagnostics', () => {
  it('gives an explicit billing or rate code priority over ambiguous messages', () => {
    for (const [code, expected] of [
      ['billing_hard_limit_reached', 'OPENAI_BILLING_LIMIT'],
      ['billing_not_active', 'OPENAI_BILLING_INACTIVE'],
      ['rate_limit_exceeded', 'OPENAI_RATE_LIMITED'],
      ['insufficient_quota', 'OPENAI_QUOTA_EXHAUSTED'],
    ]) {
      expect(openAiQuotaError(429, { code, message: 'no credits remaining' }, 'admin_primary').code).toBe(
        expected,
      );
    }
    expect(openAiQuotaError(429, {}, 'admin_primary').code).toBe('OPENAI_429_UNKNOWN');
  });

  it('stores a support report without copying raw requests, arbitrary provider fields or credentials', async () => {
    const { rejectionDetails, readUsageStatus } = await import(
      '../lib/flowstoryboard/openai-diagnostics.mjs'
    );
    const hidden = 'never-return-this';
    const headers = new Headers({
      'openai-organization': 'org-abcdef123456',
      'openai-project': 'proj_abcdef654321',
      'x-request-id': 'req_1234567890abcdef',
      'retry-after': '10',
      authorization: hidden,
    });
    const diagnostic = rejectionDetails(
      { code: 'insufficient_quota', type: hidden, message: hidden },
      headers,
      'gpt-6.1-terra',
      '11111111-1111-1111-1111-111111111111',
    );
    let saved;
    const mock = {
      update(record) {
        saved = record.last_status;
        return this;
      },
      eq() {
        return this;
      },
    };
    await markPlatformKeyUsage({
      supabaseClient: { from: () => mock },
      status: 'OPENAI_QUOTA_EXHAUSTED',
      diagnostic,
      fingerprint: 'example',
    });
    expect(saved).not.toContain(hidden);
    expect(saved).not.toContain('org-abcdef');
    expect(saved).not.toContain('proj_abcdef');
    expect(readUsageStatus(saved)).toMatchObject({
      lastStatus: 'OPENAI_QUOTA_EXHAUSTED',
      lastDiagnostic: {
        organization: '123456',
        project: '654321',
        retrySeconds: 10,
        requestId: 'req_1234567890abcdef',
        model: 'gpt-6.1-terra',
        code: 'insufficient_quota',
      },
    });
    expect(readUsageStatus('200')).toEqual({ lastStatus: '200' });
    expect(readUsageStatus('{invalid')).toEqual({ lastStatus: null });
    await markPlatformKeyUsage({ supabaseClient: { from: () => mock }, status: 200, fingerprint: 'example' });
    expect(saved).toBe('200');
  });

  it('rejects unrelated values in header fields and works with missing headers', async () => {
    const { rejectionDetails } = await import('../lib/flowstoryboard/openai-diagnostics.mjs');
    const privateValue = 'sk-untrusted-placeholder';
    expect(
      JSON.stringify(
        rejectionDetails({ code: privateValue }, { get: () => privateValue }, privateValue, privateValue),
      ),
    ).toBe('{}');
    expect(JSON.stringify(rejectionDetails(null, undefined))).toBe('{}');
  });
});
