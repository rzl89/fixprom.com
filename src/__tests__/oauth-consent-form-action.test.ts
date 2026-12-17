// @ts-nocheck
import { describe, it, expect, afterEach } from 'vitest';
import oauthHandler from '../../api/oauth.js';
import { renderForm } from '../../api/oauth.js';

function createMockRes() {
  const headers: Record<string, string> = {};
  const res: any = {
    statusCode: 200,
    headers,
    body: undefined as any,
    redirectUrl: '',
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = String(v);
    },
    getHeader(k: string) {
      return headers[k.toLowerCase()];
    },
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: any) {
      res.body = payload;
      return res;
    },
    redirect(code: number, url: string) {
      res.statusCode = code;
      res.redirectUrl = url;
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
const CLIENT = 'claude_connector';
const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
const CHATGPT_CALLBACK = 'https://chatgpt.com/connector_platform_oauth_redirect';

function authorizeQuery(redirectUri: string) {
  return {
    client_id: CLIENT,
    redirect_uri: redirectUri,
    code_challenge: VALID_CHALLENGE,
    code_challenge_method: 'S256',
    scope: 'mcp offline_access',
    resource: 'https://www.fixprom.com/api/mcp',
    state: 'state_test',
  };
}

describe('OAuth consent page CSP form-action', () => {
  const savedEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it('allows the validated Claude callback origin so Chromium follows the post-verification 302', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: authorizeQuery(CLAUDE_CALLBACK),
      },
      res
    );
    expect(res.statusCode).toBe(200);
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("form-action 'self' https://claude.ai;");
    expect(csp).not.toContain('*');
    expect(res.headers['cache-control']).toContain('no-store');
    expect(String(res.body)).not.toContain('Server belum memberikan respons');
  });

  it('allows the validated ChatGPT callback origin', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: authorizeQuery(CHATGPT_CALLBACK),
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-security-policy']).toContain(
      "form-action 'self' https://chatgpt.com;"
    );
  });

  it('keeps the callback origin on the form re-rendered after a rejected API Key', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'POST',
        url: '/api/oauth/authorize',
        headers: {},
        query: {},
        body: {
          ...authorizeQuery(CLAUDE_CALLBACK),
          api_key: 'fxp_not-a-valid-key',
        },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(String(res.body)).toContain('role="alert"');
    expect(res.headers['content-security-policy']).toContain(
      "form-action 'self' https://claude.ai;"
    );
  });

  it('allows an allowlisted loopback port including its origin', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: authorizeQuery('http://127.0.0.1:43123/oauth/callback'),
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-security-policy']).toContain(
      "form-action 'self' http://127.0.0.1:43123;"
    );
  });

  it('never adds a non-allowlisted origin to form-action', async () => {
    process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
    const res = createMockRes();
    await oauthHandler(
      {
        method: 'GET',
        url: '/api/oauth/authorize',
        headers: {},
        query: authorizeQuery('https://evil.example.com/callback'),
      },
      res
    );
    expect(res.statusCode).toBe(400);
    expect(res.headers['content-security-policy']).toContain("form-action 'self';");
    expect(res.headers['content-security-policy']).not.toContain('evil.example.com');
  });

  it('recovers the submit button after 25 seconds so a stalled navigation is not a dead end', () => {
    const html = renderForm(authorizeQuery(CLAUDE_CALLBACK), '', { clientName: 'Claude' }, 'nonce_test');
    expect(html).toContain('Memverifikasi API Key...');
    expect(html).toContain('Sedang memeriksa API Key dan status langganan.');
    expect(html).toContain("resetForm('Coba Lagi'");
    expect(html).toContain('25000');
    expect(html).toContain("addEventListener('pageshow'");
    const script = html.match(/<script nonce="nonce_test">([\s\S]*?)<\/script>/);
    expect(script).toBeTruthy();
    expect(() => new Function(script[1])).not.toThrow();
  });
});
