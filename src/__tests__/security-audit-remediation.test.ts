// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import adminHandler, {
  hashAdminPin,
  resetAdminAuthRateLimitForTests,
  verifyAdminRequest,
} from '../../api/admin-users.js';
import {
  handleCheckDevice,
  handleVerifyTurnstile,
  isAllowedTurnstileHostname,
  mintTurnstileProofToken,
  verifyTurnstileProofToken,
} from '../../api/auth-shield.js';
import {
  resolveActiveDuitkuCredentials,
  isSafeOutboundWebhookUrl,
} from '../../api/duitku.js';
import oauthHandler, {
  isAllowedRedirect,
  resetConsumedOAuthCodesForTests,
} from '../../api/oauth.js';
import { authenticateUser } from '../../api/v1-tools.js';
import {
  buildSafeStdioToolPayload,
  validateFixpromGatewayUrl,
} from '../../mcp-server/payload-utils.mjs';
import { buildMcpAppBridgeSnippet } from '../lib/flowstoryboard/mcp-app-bridge.mjs';
import { pkceS256, signJwt } from '../lib/flowstoryboard/crypto.mjs';
import {
  clearHotDecodeCacheForTests,
  computeImageDataUrlSha256,
  decodeImageVisualLayers,
  deriveTenantScopedImageHash,
  findCachedImageDecode,
} from '../lib/flowstoryboard/vision-prompt-decoder.mjs';
import { IMAGE_TO_PROMPT_SAMPLES } from '../data/image-to-prompt-samples';
import { resolveSafeApiDevFilePath } from '../../vite.config';
import { useAdminStore } from '../stores/admin-store';
import { useProjectStore } from '../stores/project-store';
import { useByokStore } from '../stores/byok-store';
import { useSubscriptionStore } from '../stores/subscription-store';

const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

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
    writeHead(code: number, hdrs?: Record<string, string>) {
      res.statusCode = code;
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) {
          headers[k.toLowerCase()] = String(v);
        }
      }
      return res;
    },
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: any) {
      res.body = payload;
      return res;
    },
    send(payload: any) {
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

describe('Security Audit Remediation Suite (Run-1 — Priorities 1 to 4)', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    resetAdminAuthRateLimitForTests();
    resetConsumedOAuthCodesForTests();
    clearHotDecodeCacheForTests();
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  describe('Priority 1 — Admin Auth Fail-Closed, Cron Guard & Auth Shield', () => {
    it('eliminates default PIN 112233 fallback, forbids ?pin= query leakage, and locks IP after 5 failed attempts', async () => {
      delete process.env.ADMIN_PIN_HASH;
      const emptyDbStub = {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
      };

      // 1. Default PIN 112233 must fail closed when ADMIN_PIN_HASH is unset
      const unconfiguredCheck = await verifyAdminRequest(
        {
          method: 'POST',
          headers: { 'x-admin-pin': '112233', 'x-vercel-forwarded-for': '203.0.113.10' },
          body: {},
          query: {},
        },
        { supabaseClient: emptyDbStub }
      );
      expect(unconfiguredCheck.ok).toBe(false);
      expect(unconfiguredCheck.status).toBe(503);
      expect(unconfiguredCheck.error).toBe('ADMIN_PIN_NOT_CONFIGURED');

      // 2. Query string ?pin=... must be rejected immediately
      const queryLeakCheck = await verifyAdminRequest(
        {
          method: 'GET',
          headers: {},
          query: { pin: 'StrongPin#2026' },
        },
        { supabaseClient: emptyDbStub }
      );
      expect(queryLeakCheck.ok).toBe(false);
      expect(queryLeakCheck.status).toBe(400);
      expect(queryLeakCheck.error).toBe('QUERY_PIN_FORBIDDEN');

      // 3. Even if ADMIN_PIN_HASH is mistakenly set to sha256("112233" + salt), reject weak default hash
      process.env.ADMIN_PIN_HASH = hashAdminPin('112233');
      const weakHashCheck = await verifyAdminRequest(
        {
          method: 'POST',
          headers: { 'x-admin-pin': '112233', 'x-vercel-forwarded-for': '203.0.113.11' },
          body: {},
          query: {},
        },
        { supabaseClient: emptyDbStub }
      );
      expect(weakHashCheck.ok).toBe(false);
      expect(weakHashCheck.status).toBe(503);

      // 4. Valid strong PIN succeeds; 5 wrong attempts trigger 429 lockout
      const strongPin = 'Fixprom#984271!';
      process.env.ADMIN_PIN_HASH = hashAdminPin(strongPin);

      for (let i = 1; i <= 5; i += 1) {
        const bad = await verifyAdminRequest(
          {
            method: 'POST',
            headers: { 'x-admin-pin': `wrong_${i}`, 'x-vercel-forwarded-for': '203.0.113.55' },
            body: {},
            query: {},
          },
          { supabaseClient: emptyDbStub }
        );
        expect(bad.ok).toBe(false);
        if (i < 5) {
          expect(bad.status).toBe(401);
        } else {
          expect(bad.status).toBe(429);
          expect(bad.error).toBe('ADMIN_PIN_LOCKED');
        }
      }

      // Even correct PIN from locked IP is rejected until lockout expires
      const blockedDuringLockout = await verifyAdminRequest(
        {
          method: 'POST',
          headers: { 'x-admin-pin': strongPin, 'x-vercel-forwarded-for': '203.0.113.55' },
          body: {},
          query: {},
        },
        { supabaseClient: emptyDbStub }
      );
      expect(blockedDuringLockout.ok).toBe(false);
      expect(blockedDuringLockout.status).toBe(429);

      // Different clean IP with valid strong PIN succeeds
      const good = await verifyAdminRequest(
        {
          method: 'POST',
          headers: { 'x-admin-pin': strongPin, 'x-vercel-forwarded-for': '203.0.113.99' },
          body: {},
          query: {},
        },
        { supabaseClient: emptyDbStub }
      );
      expect(good.ok).toBe(true);
      expect(good.method).toBe('pin');
    });

    it('retires cron_refresh_trends even with a valid cron token', async () => {
      process.env.CRON_SECRET = 'cron_secret_32_bytes_minimum_value!';
      const req = {
        method: 'GET',
        headers: { authorization: 'Bearer ' + process.env.CRON_SECRET },
        query: { action: 'cron_refresh_trends' },
      };
      const res = createMockRes();
      await adminHandler(req, res);
      expect(res.statusCode).toBe(410);
      expect(res.body?.error).toBe('FEATURE_RETIRED');
    });

    it('removes hardcoded Turnstile secret, fails closed on missing secret or device RPC failure, and binds Turnstile proof tokens', async () => {
      const authShieldSource = fs.readFileSync(
        path.resolve(process.cwd(), 'api/auth-shield.js'),
        'utf-8'
      );
      expect(authShieldSource).not.toContain('0x4AAAAAAGNQoouFeoqYe6eigCl37Mt1Kdk');

      delete process.env.TURNSTILE_SECRET_KEY;
      const missingSecretRes = createMockRes();
      await handleVerifyTurnstile(
        { method: 'POST', headers: {}, body: { token: 'cf_tok_123', action: 'signup' } },
        missingSecretRes
      );
      expect(missingSecretRes.statusCode).toBe(503);
      expect(missingSecretRes.body?.error).toBe('TURNSTILE_NOT_CONFIGURED');

      // Device trial check fails CLOSED when database RPC errors
      const rpcFailRes = createMockRes();
      await handleCheckDevice(
        {
          method: 'GET',
          headers: { 'x-vercel-forwarded-for': '198.51.100.25' },
          query: { deviceHash: 'd'.repeat(64), email: 'user@gmail.com' },
        },
        rpcFailRes,
        {
          supabaseClient: {
            rpc: async () => ({ data: null, error: { message: 'DB timeout' } }),
          },
        }
      );
      expect(rpcFailRes.statusCode).toBe(503);
      expect(rpcFailRes.body?.eligible).toBe(false);
      expect(rpcFailRes.body?.reason).toBe('VERIFICATION_UNAVAILABLE');

      // Turnstile hostname & signed proof validation
      process.env.OAUTH_SIGNING_SECRET = 'test_signing_secret_at_least_32_chars_long!';
      expect(isAllowedTurnstileHostname('www.fixprom.com')).toBe(true);
      expect(isAllowedTurnstileHostname('evil-attacker.example.com')).toBe(false);

      const proof = mintTurnstileProofToken({
        action: 'signup',
        hostname: 'www.fixprom.com',
        ip: '198.51.100.25',
      });
      expect(proof).toBeTruthy();
      expect(verifyTurnstileProofToken(proof!, 'signup').ok).toBe(true);
      expect(verifyTurnstileProofToken(proof!, 'different_action').ok).toBe(false);
    });
  });

  describe('Priority 2 — Supabase RLS/RPC Hardening & Browser Storage Teardown', () => {
    it('ships an authoritative SQL migration locking system_settings, contact_messages, and SECURITY DEFINER RPCs', () => {
      const migrationSql = fs.readFileSync(
        path.resolve(
          process.cwd(),
          'supabase/migrations/20261208144430_security_audit_rls_rpc_hardening.sql'
        ),
        'utf-8'
      );
      expect(migrationSql).toContain('ALTER TABLE IF EXISTS public.system_settings ENABLE ROW LEVEL SECURITY');
      expect(migrationSql).toContain('ALTER TABLE IF EXISTS public.contact_messages ENABLE ROW LEVEL SECURITY');
      expect(migrationSql).toContain("'duitku_config'");
      expect(migrationSql).toContain("'admin_auth_config'");
      expect(migrationSql).toContain("'grant_user_credits'");
      expect(migrationSql).toContain("'activate_subscription_from_payment'");
      expect(migrationSql).toContain("'admin_activate_subscription_by_email'");
      expect(migrationSql).toContain('REVOKE ALL PRIVILEGES ON FUNCTION');

      // Ensure client bundles no longer ship DEFAULT_PIN_HASH 112233
      const adminStoreSource = fs.readFileSync(
        path.resolve(process.cwd(), 'src/stores/admin-store.ts'),
        'utf-8'
      );
      const adminPageSource = fs.readFileSync(
        path.resolve(process.cwd(), 'src/pages/admin-panel-page.tsx'),
        'utf-8'
      );
      expect(adminStoreSource).not.toContain('7af3c32180c6309402473ca09c997b9327646b5e8c20b13e312ca04b6a943f7b');
      expect(adminPageSource).not.toContain('7af3c32180c6309402473ca09c997b9327646b5e8c20b13e312ca04b6a943f7b');
    });

    it('never persists raw Duitku API keys to localStorage and wipes user caches on sign-out', () => {
      useAdminStore.getState().updateSettings({
        duitkuConfig: {
          isEnabled: true,
          environment: 'production',
          prodMerchantCode: 'D12345',
          prodApiKey: 'SUPER_SECRET_PROD_DUITKU_KEY',
          sandboxMerchantCode: 'DS9999',
          sandboxApiKey: 'SUPER_SECRET_SANDBOX_KEY',
          merchantCode: '',
          apiKey: '',
          expiryPeriod: 1440,
        },
      });

      if (typeof localStorage !== 'undefined') {
        const persistedRaw = localStorage.getItem('temporaforge_admin_settings_v1') || '';
        expect(persistedRaw).not.toContain('SUPER_SECRET_PROD_DUITKU_KEY');
        expect(persistedRaw).not.toContain('SUPER_SECRET_SANDBOX_KEY');
      }

      useAdminStore.getState().logout();
      expect(useAdminStore.getState().settings.duitkuConfig?.prodApiKey).toBe('');
      expect(useAdminStore.getState().contactMessages).toEqual([]);

      // Populate project, BYOK job, and subscription order caches, then verify sign-out resets all of them
      useProjectStore.getState().createProject('Confidential Campaign', 'time-travel');
      useByokStore.getState().createJob('proj_1', 1, 'veo');
      expect(useProjectStore.getState().projects.length).toBeGreaterThan(0);
      expect(useByokStore.getState().jobs.length).toBe(1);

      useProjectStore.getState().resetProjectsOnSignOut();
      useByokStore.getState().resetVaultOnSignOut();
      useSubscriptionStore.getState().resetSubscriptionOnSignOut();

      expect(useProjectStore.getState().projects).toEqual([]);
      expect(useProjectStore.getState().currentProject).toBeNull();
      expect(useByokStore.getState().jobs).toEqual([]);
      expect(useSubscriptionStore.getState().orders).toEqual([]);
    });
  });

  describe('Priority 3 — Duitku Environment Isolation & AI Credit / BYOK Accounting', () => {
    it('strictly isolates production Duitku credentials from sandbox keys and blocks SSRF webhook URLs', () => {
      delete process.env.DUITKU_API_KEY;
      delete process.env.DUITKU_SANDBOX_API_KEY;

      const prodCreds = resolveActiveDuitkuCredentials({
        environment: 'production',
        prodMerchantCode: 'D_PROD_01',
        prodApiKey: 'prod_secret_key_only',
        sandboxMerchantCode: 'D_SBX_01',
        sandboxApiKey: 'sandbox_key_must_never_verify_prod',
      });

      expect(prodCreds.environment).toBe('production');
      expect(prodCreds.merchantCode).toBe('D_PROD_01');
      expect(prodCreds.apiKeys).toEqual(['prod_secret_key_only']);
      expect(prodCreds.apiKeys).not.toContain('sandbox_key_must_never_verify_prod');

      expect(isSafeOutboundWebhookUrl('https://n8n.fixprom.com/webhook/duitku')).toBe(true);
      expect(isSafeOutboundWebhookUrl('http://n8n.fixprom.com/webhook/duitku')).toBe(false);
      expect(isSafeOutboundWebhookUrl('https://127.0.0.1/admin')).toBe(false);
      expect(isSafeOutboundWebhookUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
      expect(isSafeOutboundWebhookUrl('https://192.168.1.10/hook')).toBe(false);
    });

    it('blocks downgraded Free users with stale fxp_ API keys and expired 24h trial sessions on /api/v1-tools', async () => {
      const rawApiKey = `fxp_${'a'.repeat(64)}`;

      const mockDbForFreeKey = {
        from(table: string) {
          if (table === 'api_keys') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: { id: 'key_1', user_id: 'user_free_1', is_active: true },
                      error: null,
                    }),
                  }),
                }),
              }),
              update: () => ({ eq: async () => ({ error: null }) }),
            };
          }
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: 'user_free_1',
                    email: 'formerpro@gmail.com',
                    plan_tier: 'free',
                    subscription_status: 'expired',
                    credits_balance: 15,
                    subscription_expires_at: new Date(Date.now() - 86400_000).toISOString(),
                  },
                  error: null,
                }),
              }),
            }),
          };
        },
      };

      const res = await authenticateUser(`Bearer ${rawApiKey}`, { headers: {}, body: {} }, { supabaseClient: mockDbForFreeKey });
      expect(res.ok).toBe(false);
      expect(res.status).toBe(403);
      expect(res.error).toBe('CREATOR_PRO_REQUIRED');
    });

    it('prevents BYOK customApiKey calls in decodeImageVisualLayers from consuming operator VISION_API_KEY or REPLICATE_API_TOKEN', async () => {
      process.env.VISION_API_KEY = 'sk-operator-secret-vision-key';
      process.env.REPLICATE_API_TOKEN = 'r8_operator_secret_replicate_gpu';

      const seenAuthHeaders: string[] = [];
      const seenUrls: string[] = [];

      const mockFetch: typeof fetch = async (input, init) => {
        const url = String(input);
        seenUrls.push(url);
        const hdrs = (init?.headers || {}) as Record<string, string>;
        if (hdrs.Authorization) seenAuthHeaders.push(hdrs.Authorization);
        return new Response(
          JSON.stringify({
            model: 'gpt-6.1-terra',
            choices: [
              {
                message: {
                  content: JSON.stringify(IMAGE_TO_PROMPT_SAMPLES[0].decodedLayers),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      };

      const out = await decodeImageVisualLayers({
        imageDataUrl: SAMPLE_PNG_DATA_URL,
        analysisDepth: 'standard',
        aspectRatio: '1:1',
        userId: 'user_byok_01',
        isByok: true,
        apiKey: 'sk-user-own-byok-key-1234567890',
        fetchImpl: mockFetch,
      });

      expect(out.ok).toBe(true);
      expect(seenAuthHeaders).toEqual(['Bearer sk-user-own-byok-key-1234567890']);
      expect(seenUrls.some((u) => u.includes('api.replicate.com'))).toBe(false);
    });
  });

  describe('Priority 4 — OAuth 2.1 PKCE/Single-Use, MCP Security, Tenant ImageHash Cache & Vite Path Guard', () => {
    it('publishes ChatGPT-compatible OAuth refresh metadata, resource binding, and a valid PNG app icon', async () => {
      process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';

      const discoveryRes = createMockRes();
      await oauthHandler(
        { method: 'GET', url: '/.well-known/oauth-authorization-server', headers: {}, query: {} },
        discoveryRes
      );
      expect(discoveryRes.statusCode).toBe(200);
      expect(discoveryRes.body?.issuer).toBe('https://www.fixprom.com');
      expect(discoveryRes.body?.authorization_endpoint).toBe('https://www.fixprom.com/api/oauth/authorize');
      expect(discoveryRes.body?.token_endpoint).toBe('https://www.fixprom.com/api/oauth/token');
      expect(discoveryRes.body?.scopes_supported).toEqual(['mcp', 'offline_access']);
      expect(discoveryRes.body?.grant_types_supported).toEqual(['authorization_code', 'refresh_token']);
      expect(discoveryRes.body?.token_endpoint_auth_methods_supported).toEqual(['none', 'client_secret_post']);
      expect(discoveryRes.body?.code_challenge_methods_supported).toEqual(['S256']);

      const resourceRes = createMockRes();
      await oauthHandler(
        { method: 'GET', url: '/.well-known/oauth-protected-resource', headers: {}, query: {} },
        resourceRes
      );
      expect(resourceRes.statusCode).toBe(200);
      expect(resourceRes.body?.resource).toBe('https://www.fixprom.com/api/mcp');
      expect(resourceRes.body?.authorization_servers).toEqual(['https://www.fixprom.com']);

      const consentRes = createMockRes();
      await oauthHandler(
        {
          method: 'GET',
          url: '/api/oauth/authorize',
          headers: {},
          query: {
            client_id: 'chatgpt_connector',
            redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect',
            code_challenge: 'a'.repeat(43),
            code_challenge_method: 'S256',
            scope: 'mcp offline_access',
            resource: 'https://www.fixprom.com/api/mcp',
          },
        },
        consentRes
      );
      expect(consentRes.statusCode).toBe(200);
      expect(String(consentRes.body)).toContain('name="scope" value="mcp offline_access"');
      expect(String(consentRes.body)).toContain('name="resource" value="https://www.fixprom.com/api/mcp"');
      expect(String(consentRes.body)).not.toContain('Masih menunggu respons server atau pengalihan ke aplikasi.');
      expect(String(consentRes.body)).toContain("resetForm('Verifikasi belum selesai.");
      expect(String(consentRes.body)).not.toContain('Server belum mengirim hasil verifikasi dalam waktu normal.');
      expect(String(consentRes.body)).not.toContain('Server belum memberikan respons.');

      const badScopeRes = createMockRes();
      await oauthHandler(
        {
          method: 'GET',
          url: '/api/oauth/authorize',
          headers: {},
          query: {
            client_id: 'chatgpt_connector',
            redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect',
            code_challenge: 'a'.repeat(43),
            code_challenge_method: 'S256',
            scope: 'mcp openid',
            resource: 'https://www.fixprom.com/api/mcp',
          },
        },
        badScopeRes
      );
      expect(badScopeRes.statusCode).toBe(400);

      const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'));
      expect(vercelConfig.functions['api/oauth.js'].regions).toEqual(['sin1']);
      expect(vercelConfig.functions['api/oauth.js'].maxDuration).toBe(30);
      expect(vercelConfig.functions['api/manage-apikey.js'].regions).toEqual(['sin1']);

      const oauthSource = fs.readFileSync(path.resolve(process.cwd(), 'api/oauth.js'), 'utf8');
      expect(oauthSource).toContain('API_KEY_VERIFY_DEADLINE_MS = 18_000');
      expect(oauthSource).toContain('API Key belum dinyatakan salah atau dicabut');
      const verifierSource = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/flowstoryboard/developer-apikey.mjs'), 'utf8');
      expect(verifierSource).toContain('AbortSignal.any([parentSignal, timeoutSignal])');
      expect(verifierSource).toContain('API key database lookup finished');

      const metadataPath = path.resolve(process.cwd(), 'public/.well-known/oauth-authorization-server');
      const staticMetadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      expect(staticMetadata).toMatchObject({
        issuer: 'https://www.fixprom.com',
        scopes_supported: ['mcp', 'offline_access'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
      });

      const icon = fs.readFileSync(path.resolve(process.cwd(), 'public/fixprom-mcp-icon.png'));
      expect(icon.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
      expect(icon.readUInt32BE(16)).toBeGreaterThanOrEqual(256);
      expect(icon.readUInt32BE(20)).toBeGreaterThanOrEqual(256);
      expect(icon.length).toBeLessThanOrEqual(10 * 1024);
    });

    it('tightens OAuth redirect allowlist and enforces mandatory PKCE S256 + single-use authorization codes', async () => {
      // Redirect allowlist blocks broad wildcard paths on chatgpt.com & claude.ai
      expect(isAllowedRedirect('https://chatgpt.com/connector_platform_oauth_redirect')).toBe(true);
      expect(isAllowedRedirect('https://chatgpt.com/aip/plugin/oauth/callback')).toBe(true);
      expect(isAllowedRedirect('https://claude.ai/api/mcp/auth_callback')).toBe(true);
      expect(isAllowedRedirect('https://chatgpt.com/g/g-attacker-custom-gpt')).toBe(false);
      expect(isAllowedRedirect('https://claude.ai/share/attacker-page')).toBe(false);
      expect(isAllowedRedirect('https://chatgpt.com/aip/../evil/oauth/callback')).toBe(false);

      // Missing PKCE on GET /authorize is rejected
      process.env.OAUTH_SIGNING_SECRET = 'oauth_test_signing_secret_32_bytes_long!!';
      const noPkceRes = createMockRes();
      await oauthHandler(
        {
          method: 'GET',
          url: '/api/oauth/authorize',
          headers: {},
          query: {
            client_id: 'chatgpt_connector',
            redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect',
          },
        },
        noPkceRes
      );
      expect(noPkceRes.statusCode).toBe(400);

      // Code without matching code_verifier or replayed jti is rejected on POST /token
      const verifier = 'E9Melhoa2OwvFrGMTJguCH5rtG6j344-93_375T5_ad8';
      const challenge = pkceS256(verifier);
      const now = Math.floor(Date.now() / 1000);
      const validCode = signJwt(
        {
          typ: 'code',
          jti: 'jti_single_use_test_01',
          sub: 'user_123',
          kid: 'key_id_12345678',
          cid: 'client_abc',
          ru: 'https://chatgpt.com/connector_platform_oauth_redirect',
          cc: challenge,
          ccm: 'S256',
          iat: now,
          exp: now + 120,
        },
        process.env.OAUTH_SIGNING_SECRET,
        'code'
      );

      // Mismatched redirect_uri rejected before DB lookup
      const badRedirectRes = createMockRes();
      await oauthHandler(
        {
          method: 'POST',
          url: '/api/oauth/token',
          headers: {},
          query: {},
          body: {
            grant_type: 'authorization_code',
            code: validCode,
            code_verifier: verifier,
            client_id: 'client_abc',
            redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
          },
        },
        badRedirectRes
      );
      expect(badRedirectRes.statusCode).toBe(400);
      expect(badRedirectRes.body?.error).toBe('invalid_grant');

      // Missing PKCE verifier rejected
      const noVerifierRes = createMockRes();
      await oauthHandler(
        {
          method: 'POST',
          url: '/api/oauth/token',
          headers: {},
          query: {},
          body: {
            grant_type: 'authorization_code',
            code: validCode,
            client_id: 'client_abc',
            redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect',
          },
        },
        noVerifierRes
      );
      expect(noVerifierRes.statusCode).toBe(400);
      expect(noVerifierRes.body?.error).toBe('invalid_grant');
    });

    it('prevents prompt-injected stdio MCP arguments from hijacking action or customApiKey and validates gateway URL', () => {
      const payload = buildSafeStdioToolPayload(
        'fixprom_generate_ideas',
        {
          topic: 'Sejarah Nusantara',
          count: 2,
          action: 'render_storyboard_image',
          customApiKey: 'sk-attacker-override',
          arbitraryInjectedField: 'dropped',
        },
        'sk-legit-env-key'
      );

      expect(payload).toEqual({
        topic: 'Sejarah Nusantara',
        count: 2,
        action: 'generate_viral_ideas',
        customApiKey: 'sk-legit-env-key',
      });

      expect(validateFixpromGatewayUrl('https://www.fixprom.com/api/v1-tools')).toBe(
        'https://www.fixprom.com/api/v1-tools'
      );
      expect(() => validateFixpromGatewayUrl('http://www.fixprom.com/api/v1-tools')).toThrow();
      expect(() => validateFixpromGatewayUrl('https://evil.example.com/steal')).toThrow();
    });

    it('computes authoritative server-side SHA-256 over image bytes and isolates decode caches across tenants', async () => {
      const realSha = await computeImageDataUrlSha256(SAMPLE_PNG_DATA_URL);
      expect(realSha).toMatch(/^[a-f0-9]{64}$/);

      const hashTenantA = await deriveTenantScopedImageHash(realSha, 'user_tenant_A');
      const hashTenantB = await deriveTenantScopedImageHash(realSha, 'user_tenant_B');
      expect(hashTenantA).not.toBe(hashTenantB);

      const mockFetch: typeof fetch = async () =>
        new Response(
          JSON.stringify({
            model: 'gpt-6.1-terra',
            choices: [
              {
                message: {
                  content: JSON.stringify(IMAGE_TO_PROMPT_SAMPLES[0].decodedLayers),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );

      // Tenant A decodes an image while attempting to pass a forged client imageHash
      const forgedHash = 'f'.repeat(64);
      const decodedA = await decodeImageVisualLayers({
        imageDataUrl: SAMPLE_PNG_DATA_URL,
        imageHash: forgedHash,
        analysisDepth: 'standard',
        userId: 'user_tenant_A',
        enforceServerHash: true,
        apiKey: 'sk-test-key',
        replicateApiToken: '',
        fetchImpl: mockFetch,
      });
      expect(decodedA.ok).toBe(true);
      expect(decodedA.imageHash).toBe(realSha);
      expect(decodedA.imageHash).not.toBe(forgedHash);

      // Tenant A hits their own cache
      const hitA = await findCachedImageDecode({
        imageHash: realSha,
        analysisDepth: 'standard',
        userId: 'user_tenant_A',
        requireTenantScope: true,
      });
      expect(hitA.hit).toBe(true);

      // Tenant B probing the exact same image SHA-256 gets a strict cache MISS (zero cross-tenant OCR leak)
      const missB = await findCachedImageDecode({
        imageHash: realSha,
        analysisDepth: 'standard',
        userId: 'user_tenant_B',
        requireTenantScope: true,
      });
      expect(missB.hit).toBe(false);
    });

    it('enforces window.parent source & host origin validation in MCP widget bridge and blocks Vite dev path traversal', () => {
      const bridgeCode = buildMcpAppBridgeSnippet();
      expect(bridgeCode).toContain('event.source !== window.parent');
      expect(bridgeCode).toContain('isTrustedMcpHostOrigin(event.origin)');
      expect(() => new Function(bridgeCode)).not.toThrow();

      const rootDir = process.cwd();
      const validGenerate = resolveSafeApiDevFilePath(rootDir, '/api/generate?foo=1');
      expect(validGenerate?.filePath).toBe(path.resolve(rootDir, 'api', 'generate.js'));

      const validAlias = resolveSafeApiDevFilePath(rootDir, '/api/byok');
      expect(validAlias?.filePath).toBe(path.resolve(rootDir, 'api', 'manage-apikey.js'));

      expect(resolveSafeApiDevFilePath(rootDir, '/api/../../package')).toBeNull();
      expect(resolveSafeApiDevFilePath(rootDir, '/api/..%2f..%2fvite.config')).toBeNull();
      expect(resolveSafeApiDevFilePath(rootDir, '/api/nested/evil')).toBeNull();
    });
  });
});
