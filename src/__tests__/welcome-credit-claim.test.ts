import { describe, it, expect, vi } from 'vitest';
// @ts-expect-error Serverless JavaScript handlers are exercised directly by Vitest.
import { handleClaimWelcomeCredits } from '../../api/claim-welcome-credits.js';
// @ts-expect-error Serverless JavaScript handlers have no companion declaration file.
import { hashClientIp } from '../../api/auth-shield.js';

function createResponse() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as any,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

describe('Authenticated signup welcome-credit claim', () => {
  const secret = '0123456789abcdef0123456789abcdef';

  it('uses the verified session user and an HMAC of the trusted Vercel IP', async () => {
    const rpc = vi.fn(async () => ({
      data: { allowed: true, granted: true, reason: 'CREDIT_GRANTED', credits: 25 },
      error: null,
    }));
    const getUser = vi.fn(async (token: string) => ({
      data: { user: { id: 'verified-user-id', email: 'member@gmail.com' } },
      error: null,
    }));
    const res = createResponse();

    await handleClaimWelcomeCredits(
      {
        method: 'POST',
        headers: {
          authorization: 'Bearer verified-access-token',
          'x-vercel-forwarded-for': '203.0.113.77',
        },
        body: {
          userId: 'attacker-controlled-user-id',
          deviceHash: 'device_fingerprint_1234567890',
          hardwareHash: 'hardware_fingerprint_1234567890',
        },
      },
      res,
      {
        authClient: { auth: { getUser } },
        supabaseClient: { rpc },
        ipHashSecret: secret,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body?.granted).toBe(true);
    expect(getUser).toHaveBeenCalledWith('verified-access-token');
    expect(rpc).toHaveBeenCalledWith('claim_welcome_credits', {
      p_user_id: 'verified-user-id',
      p_device_hash: 'device_fingerprint_1234567890',
      p_hardware_hash: 'hardware_fingerprint_1234567890',
      p_ip_hash: hashClientIp('203.0.113.77', secret),
    });
  });

  it('rejects unauthenticated requests before reaching the database', async () => {
    const rpc = vi.fn();
    const res = createResponse();

    await handleClaimWelcomeCredits(
      {
        method: 'POST',
        headers: { 'x-vercel-forwarded-for': '203.0.113.77' },
        body: { deviceHash: 'device_fingerprint_1234567890' },
      },
      res,
      {
        authClient: { auth: { getUser: vi.fn() } },
        supabaseClient: { rpc },
        ipHashSecret: secret,
      }
    );

    expect(res.statusCode).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('fails closed when the trusted network IP is unavailable', async () => {
    const rpc = vi.fn();
    const res = createResponse();

    await handleClaimWelcomeCredits(
      {
        method: 'POST',
        headers: { authorization: 'Bearer verified-access-token' },
        body: { deviceHash: 'device_fingerprint_1234567890' },
      },
      res,
      {
        authClient: {
          auth: {
            getUser: vi.fn(async () => ({
              data: { user: { id: 'verified-user-id', email: 'member@gmail.com' } },
              error: null,
            })),
          },
        },
        supabaseClient: { rpc },
        ipHashSecret: secret,
        getClientIp: () => null,
      }
    );

    expect(res.statusCode).toBe(503);
    expect(res.body?.error).toBe('IP_VERIFICATION_UNAVAILABLE');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('keeps disposable-email rejection separate from the IP/device anti-abuse rule', async () => {
    const rpc = vi.fn();
    const res = createResponse();

    await handleClaimWelcomeCredits(
      {
        method: 'POST',
        headers: {
          authorization: 'Bearer verified-access-token',
          'x-vercel-forwarded-for': '203.0.113.77',
        },
        body: { deviceHash: 'device_fingerprint_1234567890' },
      },
      res,
      {
        authClient: {
          auth: {
            getUser: vi.fn(async () => ({
              data: { user: { id: 'verified-user-id', email: 'temp@tempmail.com' } },
              error: null,
            })),
          },
        },
        supabaseClient: { rpc },
        ipHashSecret: secret,
        isDisposableEmailServer: () => true,
      }
    );

    expect(res.statusCode).toBe(403);
    expect(res.body?.error).toBe('DISPOSABLE_EMAIL_BLOCKED');
    expect(rpc).not.toHaveBeenCalled();
  });
});
