import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkProvider, syncProject } from '../lib/flowstoryboard/platform-key-sync.mjs';
import { manageKey, adminKeyStatus } from '../lib/flowstoryboard/platform-key-admin.mjs';
import {
  encryptPlatformApiKey,
  resolvePlatformOpenAIKey,
  clearPlatformLlmKeyCache,
} from '../lib/flowstoryboard/platform-llm-vault.mjs';

const env = {
  PLATFORM_LLM_MASTER_KEY: 'z'.repeat(40),
  VERCEL_ENV: 'production',
  FIXPROM_VERCEL_TOKEN: 'dummy-admin-token',
  VERCEL_GIT_COMMIT_SHA: '5'.repeat(40),
};
const original = 'sk-' + 'a'.repeat(30);
const key = 'sk-' + 'b'.repeat(30);
const mock = (data, status = 200) => new Response(JSON.stringify(data), { status });
const provider = () => mock({ data: [{ id: 'gpt-6.1-terra' }, { id: 'gpt-image-2' }, { id: key }] });

function fixture(image = original) {
  const entries = {
    primary: encryptPlatformApiKey(original, 'primary', env),
    image: encryptPlatformApiKey(image, 'image', env),
  };
  const audit = [];
  const db = {
    from(table) {
      if (table === 'platform_key_sync_lock')
        return { insert: () => ({}), delete: () => ({ eq: () => ({}), lt: () => ({}) }) };
      if (table === 'platform_llm_credential_audit')
        return {
          insert: (row) => {
            audit.push(row);
            return {};
          },
          select: () => ({ order: () => ({ limit: () => ({ data: audit }) }) }),
        };
      return {
        select: () => ({ in: () => ({ data: Object.values(entries) }) }),
        upsert: (rows) => {
          for (const row of rows) entries[row.slot] = row;
          return {};
        },
        update: (values) => ({
          in: (_, slots) => {
            for (const s of slots) Object.assign(entries[s], values);
            return {};
          },
          eq: (_, slot) => {
            Object.assign(entries[slot], values);
            return {};
          },
        }),
      };
    },
  };
  const call = (operation, payload = {}, options = env, slot = 'primary') =>
    manageKey({ db, actor: { actor_method: 'test' }, slot, operation, payload, env: options });
  return { entries, audit, db, call };
}

function install({ envs = [], failure = '', sha = env.VERCEL_GIT_COMMIT_SHA } = {}) {
  const calls = [];
  const fn = vi.fn(async (input, options) => {
    const url = new URL(input);
    const body = options.body ? JSON.parse(options.body) : null;
    const method = options.method || 'GET';
    calls.push({ url, body, method });
    if (url.hostname === 'api.openai.com') return provider();
    if (url.pathname.includes('/env')) {
      if (method === 'GET') return mock({ envs });
      if (body?.target.includes(failure)) return mock({ failed: [{ error: { message: key } }] }, 201);
      return mock({ created: { id: 'env1' } }, 201);
    }
    if (url.pathname.startsWith('/v9/projects/'))
      return mock({ targets: { production: { meta: { githubCommitSha: sha, githubCommitRef: 'main' } } } });
    if (method === 'POST') return mock({ id: 'dpl_123' });
    return mock({ readyState: 'READY' });
  });
  vi.stubGlobal('fetch', fn);
  return calls;
}

afterEach(() => {
  clearPlatformLlmKeyCache();
  vi.unstubAllGlobals();
});

describe('Platform credential rotation', () => {
  it('rejects an invalid key before touching the vault, with no error reflection', async () => {
    const { entries, call } = fixture();
    const previous = entries.primary;
    const fn = vi.fn(() => mock({ error: key }, 401));
    vi.stubGlobal('fetch', fn);
    const result = await call('save', { apiKey: key });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain(key);
    expect(entries.primary).toBe(previous);
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('rotates identical primary/image credentials and deploys only the current revision once', async () => {
    const { entries, call, db, audit } = fixture();
    const calls = install({ envs: [{ key: 'OPENAI_API_KEY', id: 'one', target: ['production'] }] });
    const result = await call('save', { apiKey: key });
    expect(result).toMatchObject({ ok: true, partial: false });
    const writes = calls.filter((c) => c.body?.value);
    expect(writes).toHaveLength(6);
    expect(writes.filter((c) => c.method === 'PATCH')).toHaveLength(1);
    expect(writes.filter((c) => c.body.type === 'sensitive')).toHaveLength(4);
    expect(writes.filter((c) => c.body.type === 'encrypted')).toHaveLength(2);
    expect(calls.filter((c) => c.body?.gitSource).map((c) => c.body.gitSource.sha)).toEqual([
      env.VERCEL_GIT_COMMIT_SHA,
    ]);
    expect(calls.every((c) => !c.url.href.includes(key))).toBe(true);
    expect(entries.primary.key_fingerprint).toBe(entries.image.key_fingerprint);
    const status = await adminKeyStatus(db, { ...env, OPENAI_API_KEY: key, OPENAI_IMAGE_API_KEY: key });
    expect(status.slots[0].sync).toMatchObject({ deployment: 'ready', live: true });
    expect(JSON.stringify([entries, audit, result, status])).not.toContain(key);
    expect(JSON.stringify([entries, audit, result, status])).not.toContain(env.FIXPROM_VERCEL_TOKEN);
  });
  it('preserves independent image keys and avoids falling back to stale production credentials', async () => {
    const { call, db, entries } = fixture('sk-' + 'c'.repeat(30));
    const separate = entries.image;
    const calls = install();
    const result = await call('save', { apiKey: key }, { ...env, FIXPROM_VERCEL_TOKEN: '' });
    expect(result.partial).toBe(true);
    expect(calls).toHaveLength(1);
    expect(entries.image).toBe(separate);
    const current = await resolvePlatformOpenAIKey({
      supabaseClient: db,
      env: { ...env, OPENAI_API_KEY: original },
      bypassCache: true,
    });
    expect(current).toMatchObject({ apiKey: key, fallbackApiKey: '' });
    expect((await call('sync')).partial).toBe(false);
    expect(calls.filter((c) => c.body?.value)).toHaveLength(3);
  });
  it('requires explicit deletion confirmation and wipes stored and external copies without invoking providers', async () => {
    const { call, db, entries } = fixture();
    const calls = install({
      envs: [
        { key: 'OPENAI_API_KEY', id: 'one', target: ['production'] },
        { key: 'OPENAI_IMAGE_API_KEY', id: 'two', target: ['preview'] },
        { key: 'OTHER', id: 'third', target: ['production'] },
      ],
    });
    expect((await call('delete')).ok).toBe(false);
    expect(calls).toHaveLength(0);
    expect((await call('delete', { confirmDelete: 'primary' })).ok).toBe(true);
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(2);
    expect(entries.image.encrypted_data).toBe('');
    expect(entries.primary.encrypted_data_key).toBe('');
    const current = await resolvePlatformOpenAIKey({
      supabaseClient: db,
      env: { ...env, OPENAI_API_KEY: original, OPENAI_IMAGE_API_KEY: original },
      purpose: 'image',
      bypassCache: true,
    });
    expect(current.apiKey).toBe('');
    expect(calls.every((c) => c.url.hostname === 'api.vercel.com')).toBe(true);
  });
  it('handles partial Vercel writes and prevents deployment', async () => {
    const calls = install({ failure: 'preview' });
    const synced = await syncProject({ gemini: 'placeholder' }, env);
    expect(synced.targets).toEqual({ production: 'ok', preview: 'failed', development: 'ok' });
    expect(calls.some((c) => c.body?.gitSource)).toBe(false);
    expect(JSON.stringify(synced)).not.toContain(key);
  });
  it('refuses stale releases, branch overrides, and non-production tokens', async () => {
    const calls = install({ sha: 'different' });
    expect((await syncProject({ resend: 'placeholder' }, env)).deployment).toBe('pending');
    expect(calls.some((c) => c.body?.gitSource)).toBe(false);
    const branch = install({
      envs: [{ key: 'OPENAI_API_KEY', id: 'one', target: ['preview'], gitBranch: 'feature' }],
    });
    await syncProject({ primary: key }, env);
    await syncProject({ primary: key }, { ...env, VERCEL_ENV: 'preview' });
    expect(branch).toHaveLength(1);
  });
  it('checks existing keys without a deployment or generating content', async () => {
    const { call } = fixture();
    const calls = install();
    expect((await call('test')).message).toContain('gpt-6.1-terra');
    expect(calls.map((c) => c.url.pathname)).toEqual(['/v1/models']);
  });
  it('uses headers for Gemini and recognizes Resend sending-only tokens without sending mail', async () => {
    const fn = vi
      .fn()
      .mockResolvedValueOnce(mock({ models: [{ name: 'models/gemini-2.5-flash' }] }))
      .mockResolvedValueOnce(mock({ name: 'restricted_api_key' }, 403))
      .mockResolvedValueOnce(mock({ name: 'invalid_api_key' }, 403));
    vi.stubGlobal('fetch', fn);
    expect((await checkProvider('gemini', key)).message).toContain('gemini-2.5-flash');
    expect(fn.mock.calls[0][1].headers['x-goog-api-key']).toBe(key);
    expect(fn.mock.calls[0][0]).not.toContain(key);
    expect((await checkProvider('resend', key)).ok).toBe(true);
    expect((await checkProvider('resend', key)).ok).toBe(false);
  });
  it('retries transient errors once', async () => {
    const fn = vi.fn().mockResolvedValueOnce(mock({}, 503)).mockResolvedValueOnce(provider());
    vi.stubGlobal('fetch', fn);
    expect((await checkProvider('primary', key)).ok).toBe(true);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
