// @ts-nocheck
import { describe, it, expect, afterEach } from 'vitest';
import oauthHandler from '../../api/oauth.js';

function createMockRes() {
  const headers: Record<string, string> = {};
  const res: any = {
    statusCode: 200,
    headers,
    body: undefined as any,
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = String(v);
    },
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: any) {
      res.body = payload;
      return res;
    },
    end(payload?: any) {
      if (payload !== undefined) res.body = payload;
      return res;
    },
  };
  return res;
}

const VALID_CHALLENGE = 'E9Melhoa2OwvFrGMTJguCH5rtG6j344-93_375T5_ad8';

describe('OAuth consent page CSP form-action', () => {
  const savedEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it('allows the validated connector callback origin so the post-verification 302 is not blocked', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: {
          client_id: 'claude_connector',
          redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
          code_challenge: VALID_CHALLENGE,
          code_challenge_method: 'S256',
        },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("form-action 'self' https://claude.ai;");
    expect(csp).not.toContain('*');
    expect(String(res.body)).not.toContain('Server belum memberikan respons');
  });

  it('never adds a non-allowlisted origin to form-action', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: {
          client_id: 'claude_connector',
          redirect_uri: 'https://evil.example.com/callback',
          code_challenge: VALID_CHALLENGE,
          code_challenge_method: 'S256',
        },
      },
      res
    );
    expect(res.statusCode).toBe(400);
    expect(res.headers['content-security-policy']).toContain("form-action 'self';");
    expect(res.headers['content-security-policy']).not.toContain('evil.example.com');
  });
});
