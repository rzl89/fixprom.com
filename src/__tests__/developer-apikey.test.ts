import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyDeveloperApiKey } from '../lib/flowstoryboard/developer-apikey.mjs';

describe('Developer Tools API key verifier', () => {
  const originalSecret = process.env.MCP_VERIFY_SECRET;
  const originalVercelUrl = process.env.VERCEL_URL;
  const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalBaseUrl = process.env.FIXPROM_BASE_URL;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.MCP_VERIFY_SECRET;
    else process.env.MCP_VERIFY_SECRET = originalSecret;
    if (originalVercelUrl === undefined) delete process.env.VERCEL_URL;
    else process.env.VERCEL_URL = originalVercelUrl;
    if (originalServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
    if (originalBaseUrl === undefined) delete process.env.FIXPROM_BASE_URL;
    else process.env.FIXPROM_BASE_URL = originalBaseUrl;
    vi.unstubAllGlobals();
  });

  it('ignores VERCEL_URL and calls public production verify_server endpoint when service role key is absent', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.FIXPROM_BASE_URL;
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    process.env.VERCEL_URL = 'fixprom-preview.vercel.app';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          valid: true,
          user_id: 'user-123',
          key_id: '12345678-abcd-1234-abcd-123456789012',
          key_prefix: 'fxp_12345678',
          plan_tier: 'pro',
          plan_active: true,
          mcp_eligible: true,
          has_credits: false,
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'a'.repeat(64) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://www.fixprom.com/api/manage-apikey?action=verify_server');
    expect(init.headers['x-server-secret']).toBe('unit_test_verification_secret_123');
    expect(JSON.parse(init.body)).toEqual({ key: 'fxp_' + 'a'.repeat(64) });
    expect(result).toMatchObject({
      ok: true,
      userId: 'user-123',
      keyId: '12345678-abcd-1234-abcd-123456789012',
      planActive: true,
      mcpEligible: true,
      hasCredits: false,
    });
  });

  it('never leaks Protected by Vercel Authentication HTML/JSON messages to users', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: 'Protected by Vercel Authentication' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'c'.repeat(64) });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(503);
    expect(result.reason).not.toMatch(/vercel authentication/i);
    expect(result.reason).toContain('Verifikasi ke server Fixprom gagal sementara');
  });

  it('returns clear Indonesian error message when key is rejected or revoked', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ valid: false }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'd'.repeat(64) });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(401);
    expect(result.reason).toContain('API Key Fixprom salah atau sudah dicabut');
  });

  it('fails closed when both SUPABASE_SERVICE_ROLE_KEY and MCP_VERIFY_SECRET are missing', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.MCP_VERIFY_SECRET;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ key: 'fxp_' + 'b'.repeat(64) });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('supports expired paid entitlement without granting active plan status', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.MCP_VERIFY_SECRET = 'unit_test_verification_secret_123';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          valid: true,
          user_id: 'user-456',
          key_id: '12345678-abcd-1234-abcd-123456789012',
          plan_tier: 'pro',
          plan_active: false,
          mcp_eligible: true,
          has_credits: true,
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyDeveloperApiKey({ keyId: '12345678-abcd-1234-abcd-123456789012' });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ key_id: '12345678-abcd-1234-abcd-123456789012' });
    expect(result).toMatchObject({ ok: true, planActive: false, mcpEligible: true, hasCredits: true });
  });
});
