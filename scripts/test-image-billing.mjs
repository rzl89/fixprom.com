// Run with node --test scripts/test-image-billing.mjs. Exercise the actual route
// with fake storage, provider and billing dependencies, without spending credits.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const api = readFileSync(new URL('../api/generate.js', import.meta.url), 'utf8');
const guards = api.slice(api.indexOf('  const hasProvidedCustomKey ='), api.indexOf('  const vaultSupabase ='));
const route = api.slice(api.indexOf("    if (action === 'nano_banana_generate')"), api.indexOf('    // ── image_to_prompt_history'))
  .replace("await import('../src/lib/byok-server-engine.mjs')", 'vault');

async function request(payload, { missing, failed, denied, uploadError, chargeFailed } = {}) {
  const calls = [];
  const storage = {
    upload: () => ({ error: uploadError }),
    createSignedUrl: () => ({ data: { signedUrl: 'https://example.test/temp' } }),
    remove: paths => calls.push(['cleanup', paths.length]),
  };
  const deps = {
    action: 'nano_banana_generate', payload, rawCustomApiKey: '',
    res: { status: status => ({ json: body => ({ status, body }) }) },
    NANO_BANANA_CREDIT_COSTS: { medium: 15, high: 40 },
    requireAccountCredits: (cost, label, pro) => { calls.push(['access', cost, pro]); return denied ? null : {}; },
    requireCreatorProCredits: cost => { calls.push(['platform', cost]); return {}; },
    ensureActiveAiImageTool: () => true, getAiImagePromptOverride: () => null,
    getNanoBananaTool: () => ({}),
    validateNanoBananaInput: ({ referenceImages }) => ({ ok: true, referenceImages }),
    authData: { user: { id: 'test' } },
    vaultSupabase: {
      from() { return this; }, select() { return this; }, eq() { return this; },
      maybeSingle: () => ({ data: missing ? null : {} }),
      storage: { createBucket() {}, from: () => storage },
    },
    vault: { readCredentialVerification: () => ({ status: 'active' }), decryptEnvelopePayload: () => ({ apiKey: 'own' }) },
    getRequestLlmConfig: () => ({}),
    runToolWithKeyFailover: (_, run) => run('platform'),
    generateNanoBananaImage: opts => {
      calls.push(['render', opts.renderfulByok?.apiKey || opts.apiKey]);
      return { ok: !failed, imageDataUrl: 'test' };
    },
    chargeCreatorProCredits: (_, cost) => { calls.push(['charge', cost]); return { chargedCredits: chargeFailed ? 0 : cost }; },
  };
  const run = new Function(...Object.keys(deps), 'return (async () => {' + guards + route + '})()');
  const response = await run(...Object.values(deps));
  return { calls, response };
}

const own = { imageProvider: 'renderful', imageModel: 'test' };
const photo = { ...own, referenceImages: [{ dataUrl: 'data:image/png;base64,AA==' }] };
test('BYOK requires paid access with zero balance and cleans up temporary photos', async () => {
  const { calls, response } = await request(photo);
  assert.equal(response.body.creditsCost, 0);
  assert.deepEqual(calls, [['access', 0, true], ['render', 'own'], ['cleanup', 1]]);
});
test('BYOK errors never fall through to a platform render or charge', async () => {
  for (const options of [{ missing: true }, { denied: true }, { failed: true }, { uploadError: true }]) {
    const { calls, response } = await request(photo, options);
    assert.ok(!response?.body.success);
    assert.ok(calls.every(([name, key]) => ['access', 'cleanup'].includes(name) || (name === 'render' && key === 'own')));
  }
  for (const payload of [{ imageProvider: 'invalid' }, { imageModel: 'test' }, { imageProvider: 'renderful' }]) {
    assert.equal((await request(payload)).response.status, 400);
  }
});
test('platform charges only on success and withholds images on debit failure', async () => {
  for (const [quality, cost] of [['medium', 15], ['high', 40]]) {
    const payload = { quality, imageProvider: 'platform' };
    const { calls, response } = await request(payload);
    assert.deepEqual(calls, [['platform', cost], ['render', 'platform'], ['charge', cost]]);
    assert.equal(response.body.creditsCost, cost);
    assert.equal((await request(payload, { failed: true })).calls.length, 2);
    assert.equal((await request(payload, { chargeFailed: true })).response.status, 402);
  }
});
