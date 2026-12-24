import { afterEach, beforeEach, expect, it, vi } from 'vitest';
// @ts-expect-error OAuth handler is a JavaScript server module without declarations.
import oauth from '../../api/oauth.js';
// @ts-expect-error PKCE utility is a JavaScript server module without declarations.
import { pkceS256 } from '../lib/flowstoryboard/crypto.mjs';

const entitlement = vi.hoisted(() => ({ eligible: true }));
vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({
  verifyDeveloperApiKey: async () => ({ ok: true, planActive: false, mcpEligible: entitlement.eligible, userId: 'fixture', keyId: 'fixture-key' }),
}));

const redirects = ['', '-test', '-sandbox'].flatMap(host =>
  ['r', 'a'].map(path => `https://oauth-redirect${host}.googleusercontent.com/${path}/user_bound_custom-mcp-fixture_123`),
);
const registration = { client_name: 'Google', redirect_uris: redirects, token_endpoint_auth_method: 'client_secret_post' };
async function request(action: string, data: Record<string, unknown>, method = 'POST') {
  const res = {
    headers: {} as Record<string, string>, statusCode: 200, body: {} as Record<string, string>, location: '',
    status(code: number) { this.statusCode = code; return this; },
    setHeader(key: string, value: string) { this.headers[key.toLowerCase()] = value; },
    json(value: Record<string, string>) { this.body = value; },
    end(html: string) { this.body = { html }; },
    redirect(code: number, url: string) { this.statusCode = code; this.location = url; },
  };
  await oauth({ url: '/api/oauth/' + action, method, headers: {}, query: method === 'GET' ? data : {}, body: data }, res);
  return res;
}

beforeEach(() => {
  entitlement.eligible = true;
  vi.stubEnv('OAUTH_SIGNING_SECRET', 'gemini-fixture-signing-secret-long-enough');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
});
afterEach(() => vi.unstubAllEnvs());

it('registers Gemini automatically, binds consent, exchanges a code and refreshes with client_secret_post', async () => {
  const registered = await request('register', registration);
  expect(registered.statusCode).toBe(201);
  expect(registered.headers['cache-control']).toBe('no-store');
  const { client_id, client_secret } = registered.body;
  expect(client_secret).toBeTruthy();
  expect(registered.body.token_endpoint_auth_method).toBe('client_secret_post');
  const code_verifier = 'v'.repeat(64);
  const redirect_uri = redirects[0];
  const params = { client_id, redirect_uri, state: 's'.repeat(1200), code_challenge: pkceS256(code_verifier), code_challenge_method: 'S256' };
  const consent = await request('authorize', params, 'GET');
  expect(consent.statusCode).toBe(200);
  expect(consent.headers['content-security-policy']).toContain("form-action 'self';");
  expect((await request('authorize', { ...params, redirect_uri: redirect_uri + 'other' }, 'GET')).statusCode).toBe(400);
  expect((await request('authorize', { ...params, code_challenge: '' }, 'GET')).statusCode).toBe(400);
  expect(consent.body.html).toContain('Hubungkan ke Gemini');
  expect(consent.body.html).not.toMatch(/Tujuan Callback|Scope:|Masih menunggu|PKCE S256|Rotasi Key/);
  const page = await request('authorize', { ...params, handoff: 'page', api_key: 'fxp_' + 'a'.repeat(64) });
  expect(page.statusCode).toBe(200);
  expect(page.headers['referrer-policy']).toBe('no-referrer');
  expect(page.headers['cache-control']).toContain('no-store');
  expect(page.body.html).not.toContain('fxp_');
  expect(page.body.html).toContain('window.location.replace');
  expect(page.body.html).toContain('Lanjut ke Gemini');
  const href = page.body.html.match(/id="continue" class="primary" href="([^"]+)"/)?.[1];
  const target = new URL(href!.replaceAll('&amp;', '&'));
  expect(target.origin + target.pathname).toBe(redirect_uri);
  expect(target.searchParams.get('state')).toBe(params.state);
  expect(target.searchParams.get('code')!.length).toBeLessThan(1024);
  const approved = await request('authorize', { ...params, api_key: 'fxp_' + 'a'.repeat(64) });
  expect(approved.statusCode).toBe(302);
  const returned = new URL(approved.location);
  expect(returned.searchParams.get('state')).toBe(params.state);
  const grant = { grant_type: 'authorization_code', client_id, redirect_uri, code_verifier, code: returned.searchParams.get('code') };
  expect((await request('token', grant)).body.error).toBe('invalid_client');
  expect((await request('token', { ...grant, client_id: 'other', client_secret })).body.error).toBe('invalid_client');
  const tokens = await request('token', { ...grant, client_secret });
  expect(tokens.body.access_token).toBeTruthy();
  const refresh = { grant_type: 'refresh_token', refresh_token: tokens.body.refresh_token };
  expect((await request('token', refresh)).body.error).toBe('invalid_client');
  expect((await request('token', { ...refresh, client_id, client_secret: 'wrong' })).body.error).toBe('invalid_client');
  expect((await request('token', { ...refresh, client_id, client_secret })).body.access_token).toBeTruthy();
  entitlement.eligible = false;
  expect((await request('token', { ...refresh, client_id, client_secret })).body.error).toBe('invalid_grant');
  const denied = await request('authorize', { ...params, api_key: 'fxp_' + 'a'.repeat(64) });
  expect(denied.statusCode).not.toBe(302);
});

it('keeps public registration for existing clients and limits Google registrations to Gemini callbacks', async () => {
  const chat = 'https://chatgpt.com/connector_platform_oauth_redirect';
  const original = await request('register', { redirect_uris: [chat] });
  expect(original.body.token_endpoint_auth_method).toBe('none');
  expect(original.body.client_secret).toBeUndefined();
  for (const uri of [chat, redirects[0] + '?extra=1', redirects[0].replace('fixture_123',''), redirects[0].replace('com/', 'com.example/'), redirects[0].replace('user_bound_custom-mcp-', '')]) {
    const result = await request('register', { ...registration, redirect_uris: [redirects[0], uri] });
    expect(result.body.error).toBe('invalid_redirect_uri');
  }
});
