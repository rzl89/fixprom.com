// @ts-nocheck
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import duitkuHandler, { resolveDuitkuScope } from '../../api/duitku.js';
import authShieldHandler, { resolveAuthShieldScope } from '../../api/auth-shield.js';

function createMockRes() {
  const headers: Record<string, string> = {};
  const state: {
    statusCode: number;
    headers: Record<string, string>;
    jsonBody: any;
    textBody: any;
    ended: boolean;
  } = {
    statusCode: 200,
    headers,
    jsonBody: null,
    textBody: null,
    ended: false,
  };

  return {
    state,
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = String(v);
    },
    writeHead(code: number, hdrs?: Record<string, string>) {
      state.statusCode = code;
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) {
          headers[k.toLowerCase()] = String(v);
        }
      }
    },
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(payload: any) {
      state.jsonBody = payload;
      state.ended = true;
      return this;
    },
    send(payload: any) {
      state.textBody = payload;
      state.ended = true;
      return this;
    },
    end() {
      state.ended = true;
      return this;
    },
  };
}

describe('Serverless Consolidation — 8/12 Vercel Function Footprint & Backward Compatibility', () => {
  it('keeps total api/*.js serverless function count strictly at 8 and maps all compatibility routes in vercel.json', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const jsFiles = fs
      .readdirSync(apiDir)
      .filter((name) => name.endsWith('.js'))
      .sort();

    expect(jsFiles).toEqual([
      'admin-users.js',
      'auth-shield.js',
      'duitku.js',
      'generate.js',
      'manage-apikey.js',
      'mcp.js',
      'oauth.js',
      'v1-tools.js',
    ]);
    expect(jsFiles).toHaveLength(8);

    const vercelCfg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')
    );
    const sources = new Map(vercelCfg.rewrites.map((r: any) => [r.source, r.destination]));
    expect(sources.get('/api/duitku-create-invoice')).toBe('/api/duitku?scope=create');
    expect(sources.get('/api/duitku-callback')).toBe('/api/duitku?scope=callback');
    expect(sources.get('/api/duitku-return')).toBe('/api/duitku?scope=return');
    expect(sources.get('/api/check-email')).toBe('/api/auth-shield?scope=email');
    expect(sources.get('/api/check-device')).toBe('/api/auth-shield?scope=device');
    expect(sources.get('/api/verify-turnstile')).toBe('/api/auth-shield?scope=turnstile');
    expect(sources.get('/api/claim-welcome-credits')).toBe('/api/auth-shield?scope=welcome-credits');
    expect(sources.get('/api/connect')).toBe('/api/auth-shield?scope=connect');
  });

  it('routes all 3 Duitku scopes cleanly (return 302 redirect preserving params, create price validation, callback signature guard)', async () => {
    // 1. Return redirect preserves Duitku query params and strips internal `scope`
    const resReturn = createMockRes();
    await duitkuHandler(
      {
        method: 'GET',
        url: '/api/duitku?scope=return&status=duitku_return&orderId=FIXPROM-999&resultCode=00',
        query: { scope: 'return', status: 'duitku_return', orderId: 'FIXPROM-999', resultCode: '00' },
        headers: { host: 'www.fixprom.com', 'x-forwarded-proto': 'https' },
      },
      resReturn
    );
    expect(resReturn.state.statusCode).toBe(302);
    expect(resReturn.state.headers.location).toBe(
      'https://www.fixprom.com/#/pricing?status=duitku_return&orderId=FIXPROM-999&resultCode=00'
    );

    // 2. Create invoice rejects missing email cleanly
    const resCreate = createMockRes();
    await duitkuHandler(
      {
        method: 'POST',
        url: '/api/duitku?scope=create',
        query: { scope: 'create' },
        headers: { origin: 'https://www.fixprom.com' },
        body: { planTier: 'pro', userEmail: '' },
      },
      resCreate
    );
    expect(resCreate.state.statusCode).toBe(400);
    expect(resCreate.state.jsonBody.success).toBe(false);

    // 3. Callback detects webhook payload even without explicit scope query and rejects missing/bad parameters
    expect(
      resolveDuitkuScope({
        method: 'POST',
        url: '/api/duitku-callback',
        body: { merchantCode: 'D123', merchantOrderId: 'FIXPROM-1', signature: 'deadbeef' },
      })
    ).toBe('callback');

    const resCallback = createMockRes();
    await duitkuHandler(
      {
        method: 'POST',
        url: '/api/duitku?scope=callback',
        query: { scope: 'callback' },
        headers: {},
        body: { merchantCode: 'D123' },
      },
      resCallback
    );
    expect(resCallback.state.statusCode).toBe(400);
    expect(resCallback.state.textBody).toBe('Bad Parameter');
  });

  it('routes all 3 Auth Shield scopes cleanly (disposable email block, device fingerprint validation, Turnstile token check)', async () => {
    expect(resolveAuthShieldScope({ url: '/api/check-email?email=a@b.com', query: {} })).toBe('email');
    expect(resolveAuthShieldScope({ url: '/api/check-device?deviceHash=123', query: {} })).toBe('device');
    expect(resolveAuthShieldScope({ url: '/api/verify-turnstile', method: 'POST', body: { token: 't' } })).toBe('turnstile');
    expect(resolveAuthShieldScope({ url: '/api/claim-welcome-credits', method: 'POST', body: {} })).toBe('welcome-credits');

    expect(resolveAuthShieldScope({ url: '/api/connect', query: {} })).toBe('connect');
    expect(resolveAuthShieldScope({ url: '/api/auth-shield?scope=connect', query: { scope: 'connect' } })).toBe('connect');
    const resConnect = createMockRes();
    await authShieldHandler({ method: 'GET', url: '/api/connect', headers: {} }, resConnect);
    expect(resConnect.state.statusCode).toBe(200);
    expect(typeof resConnect.state.jsonBody.paidEnabled).toBe('boolean');
    const resConnectForbidden = createMockRes();
    await authShieldHandler({ method: 'POST', url: '/api/connect', headers: { origin: 'https://invalid.example' }, body: {} }, resConnectForbidden);
    expect(resConnectForbidden.state.statusCode).toBe(403);

    // 1. Disposable email check blocks yopmail.com and allows gmail.com
    const resTempMail = createMockRes();
    await authShieldHandler(
      {
        method: 'GET',
        url: '/api/auth-shield?scope=email&email=test@yopmail.com',
        query: { scope: 'email', email: 'test@yopmail.com' },
        headers: {},
      },
      resTempMail
    );
    expect(resTempMail.state.statusCode).toBe(200);
    expect(resTempMail.state.jsonBody.disposable).toBe(true);

    const resGmail = createMockRes();
    await authShieldHandler(
      {
        method: 'GET',
        url: '/api/auth-shield?scope=email&email=creator@gmail.com',
        query: { scope: 'email', email: 'creator@gmail.com' },
        headers: {},
      },
      resGmail
    );
    expect(resGmail.state.statusCode).toBe(200);
    expect(resGmail.state.jsonBody.disposable).toBe(false);

    // 2. Device check validates minimum fingerprint length
    const resShortDevice = createMockRes();
    await authShieldHandler(
      {
        method: 'GET',
        url: '/api/auth-shield?scope=device&deviceHash=short',
        query: { scope: 'device', deviceHash: 'short' },
        headers: {},
      },
      resShortDevice
    );
    expect(resShortDevice.state.statusCode).toBe(400);
    expect(resShortDevice.state.jsonBody.reason).toBe('INVALID_DEVICE_FINGERPRINT');

    // 3. Turnstile check rejects missing token with 400
    const resTurnstileMissing = createMockRes();
    await authShieldHandler(
      {
        method: 'POST',
        url: '/api/auth-shield?scope=turnstile',
        query: { scope: 'turnstile' },
        headers: {},
        body: {},
      },
      resTurnstileMissing
    );
    expect(resTurnstileMissing.state.statusCode).toBe(400);
    expect(resTurnstileMissing.state.jsonBody.success).toBe(false);
  });
});
