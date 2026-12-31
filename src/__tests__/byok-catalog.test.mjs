import { describe, it, expect, vi, afterEach } from 'vitest';
import { BYOK_PROVIDERS, CONNECTABLE_BYOK_PROVIDERS, supportsByokScene } from '../lib/byok-providers.mjs';
import { handleByokRequest } from '../lib/byok-server-engine.mjs';

const release = vi.hoisted(() => ({enabled:true}));
vi.mock('../lib/connect-release.mjs', () => ({
  get BYOK_VIDEO_CONNECT_RELEASED() { return release.enabled; },
}));
afterEach(() => {
  release.enabled = true;
  vi.unstubAllEnvs();
});

async function invoke(action, providerId, rows = [], error = null) {
  vi.stubEnv('KMS_MASTER_KEY', 'local-test-only-'.repeat(3));
  const db = {
    from(name) { this.table = name; return this; },
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    limit() { return { data: [] }; },
    delete() { return this; },
    maybeSingle() { return { data: { value: { byokEnabled: true } } }; },
    get data() { return this.table === 'provider_credentials' ? rows : []; },
    error,
  };
  const res = { status(code) { this.code = code; return this; }, json(body) { return { code: this.code, body }; } };
  return handleByokRequest({ method: 'POST', body: { byokAction: action, providerId } }, res,
    { adminSupabase: db, sessionUser: { id: 'test-user' }, isPro: true });
}

describe('BYOK catalog', () => {
  it('offers nine connectors and keeps archived keys removable', async () => {
    const ids = CONNECTABLE_BYOK_PROVIDERS.map(p => p.id);
    expect(ids.sort()).toEqual(['kling','luma','minimax','openrouter','pixverse','renderful','runway','seedance','wan']);
    expect((await invoke('status')).body.providers.map(p => p.providerId).sort()).toEqual(ids);
    const saved = await invoke('status', undefined, [{ provider: 'pika', masked_suffix: '••••1234' }]);
    expect(saved.body.providers.find(p => p.providerId === 'pika').maskedKey).toBe('••••1234');
    expect((await invoke('remove_credential', 'pika')).code).toBe(200);
    expect((await invoke('remove_credential', 'pika', [], {})).code).toBe(500);
    expect((await invoke('purge_all', undefined, [], {})).code).toBe(500);
    expect(supportsByokScene('runway-gen4-5')).toBe(true);
    expect(supportsByokScene('openrouter')).toBe(false);
  });
  it.each(['google_veo','openai','pika','tencent_hunyuan'])('rejects new connections and scene jobs for %s', async id => {
    const model = BYOK_PROVIDERS.find(p => p.id === id).modelId;
    expect(supportsByokScene(model)).toBe(false);
    expect((await invoke('save_credential', id)).code).toBe(410);
    expect((await invoke('submit_job', id)).code).toBe(410);
  });
});
