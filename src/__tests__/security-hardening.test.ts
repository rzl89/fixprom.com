// @ts-nocheck
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  extractClientIp,
  isAiPlatformCloudAgent,
  verifyAndBindApiKeyIp,
  createInternalMcpHeaders,
  verifyInternalMcpHeaders,
  getSigningSecret,
} from '../lib/flowstoryboard/security.mjs';

describe('Security Hardening — IP Binding, Internal HMAC, Fail-Closed Auth', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.OAUTH_SIGNING_SECRET = 'test_signing_secret_32_characters_min';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('extracts normalized IPv4 from proxy headers', () => {
    const req = {
      headers: { 'x-forwarded-for': '::ffff:203.0.113.42, 10.0.0.1' },
    };
    expect(extractClientIp(req)).toBe('203.0.113.42');
  });

  it('fails closed when signing secret is missing', () => {
    delete process.env.OAUTH_SIGNING_SECRET;
    delete process.env.MCP_VERIFY_SECRET;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(getSigningSecret()).toBeNull();
  });

  it('creates and verifies cryptographic internal MCP headers (rejecting tampered/forged headers)', () => {
    const headers = createInternalMcpHeaders('user-uuid-123');
    expect(headers).toBeTruthy();

    const verifiedUser = verifyInternalMcpHeaders({ headers });
    expect(verifiedUser).toBe('user-uuid-123');

    const tampered = { ...headers, 'x-mcp-user-id': 'attacker-uuid' };
    expect(verifyInternalMcpHeaders({ headers: tampered })).toBeNull();
  });

  it('locks non-cloud API keys to bound_ip and rejects different device IPs with 403 IP_MISMATCH', async () => {
    const inserts = [];
    const updates = [];
    const mockSupabase = {
      from: (table) => ({
        insert: (row) => {
          inserts.push({ table, row });
          return Promise.resolve({ data: null, error: null });
        },
        update: (patch) => ({
          eq: () => {
            updates.push({ table, patch });
            return Promise.resolve({ data: null, error: null });
          },
        }),
      }),
    };

    const keyRow = {
      id: 'key-1',
      user_id: 'user-1',
      bound_ip: '203.0.113.10',
      ip_lock_enabled: true,
    };

    // Allowed from bound IP
    const okRes = await verifyAndBindApiKeyIp(mockSupabase, {
      keyRow,
      req: { headers: { 'x-forwarded-for': '203.0.113.10', 'user-agent': 'curl/8.0' } },
      clientType: 'openapi_v1_tools',
      endpoint: '/api/v1-tools',
    });
    expect(okRes.ok).toBe(true);

    // Blocked from a second device IP
    const blockedRes = await verifyAndBindApiKeyIp(mockSupabase, {
      keyRow,
      req: { headers: { 'x-forwarded-for': '198.51.100.77', 'user-agent': 'curl/8.0' } },
      clientType: 'openapi_v1_tools',
      endpoint: '/api/v1-tools',
    });
    expect(blockedRes.ok).toBe(false);
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.error).toBe('IP_MISMATCH');
    expect(inserts.some((i) => i.row.status === 'blocked_ip_mismatch')).toBe(true);
  });

  it('identifies Claude/ChatGPT cloud connector runners and logs telemetry', () => {
    expect(
      isAiPlatformCloudAgent({
        headers: { 'user-agent': 'Claude-User/1.0', origin: 'https://claude.ai' },
      })
    ).toBe(true);
    expect(
      isAiPlatformCloudAgent({
        headers: { 'user-agent': 'python-requests/2.31' },
      })
    ).toBe(false);
  });
});
