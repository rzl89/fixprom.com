import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyDeveloperApiKey } from '../lib/flowstoryboard/developer-apikey.mjs';

describe('Developer Tools API key verifier', () => {
  const originalSecret = process.env.MCP_VERIFY_SECRET;
  const originalVercelUrl = process.env.VERCEL_URL;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.MCP_VERIFY_SECRET;
    else process.env.MCP_VERIFY_SECRET = originalSecret;
    if (originalVercelUrl === undefined) delete process.env.VERCEL_URL;
    else process.env.VERCEL_URL = originalVercelUrl;
    vi.unstubAllGlobals();
  });

  it('delegates fxp_ verification to the existing verify_server endpoint', async () => {
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    process.env.VERCEL_URL = 'fixprom-preview.vercel.app';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        valid: true,
        user_id: 'user-123',
        key_id: '12345678-abcd-1234-abcd-123456789012',
        key_prefix: 'fxp_12345678',
        plan_tier: 'pro',
        plan_active: true,
        has_credits: false,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'a'.repeat(64) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://fixprom-preview.vercel.app/api/manage-apikey?action=verify_server');
    expect(init.headers['x-server-secret']).toBe('unit_test_verification_secret_123');
    expect(JSON.parse(init.body)).toEqual({ key: 'fxp_' + 'a'.repeat(64) });
    expect(result).toMatchObject({
      ok: true,
      userId: 'user-123',
      keyId: '12345678-abcd-1234-abcd-123456789012',
      planActive: true,
      hasCredits: false,
    });
  });

  it('fails closed when the internal verification secret is missing', async () => {
    delete process.env.MCP_VERIFY_SECRET;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'b'.repeat(64) });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('supports key ID checks for OAuth token binding without granting access to inactive plans', async () => {
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        valid: true,
        user_id: 'user-456',
        key_id: '12345678-abcd-1234-abcd-123456789012',
        plan_tier: 'pro',
        plan_active: false,
        has_credits: true,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ keyId: '12345678-abcd-1234-abcd-123456789012' });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ key_id: '12345678-abcd-1234-abcd-123456789012' });
    expect(result).toMatchObject({ ok: true, planActive: false, hasCredits: true });
  });
});
