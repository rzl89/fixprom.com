import { test, vi, afterEach } from 'vitest';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { parseEndpoint, config, acceptsAuth } from './connect/rules.js';
const ep = parseEndpoint({
  type: 'HTTP',
  host: '8.8.8.8',
  port: '3128',
  user: 'demo',
  password: 'test',
});
test('PAC covers Muse and subdomains only, never uses DIRECT on expiry', () => {
  const pac = config(ep, Date.now() + 10000);
  const find = runInNewContext(pac.pacScript.data + ';FindProxyForURL');
  assert.equal(pac.pacScript.mandatory, true);
  for (const host of ['muse.ai', 'assets.muse.ai', 'MUSE.AI.'])
    assert.equal(find('', host), 'PROXY 8.8.8.8:3128');
  for (const host of ['notmuse.ai', 'muse.ai.example.com', 'fixprom.com', 'www.facebook.com'])
    assert.equal(find('', host), 'DIRECT');
  assert.doesNotMatch(pac.pacScript.data, /demo|test/);
  assert.notEqual(
    runInNewContext(config(null, 0).pacScript.data + ';FindProxyForURL')('', 'muse.ai'),
    'DIRECT',
  );
});
test('Reject private IP, injected input and invalid port', () => {
  for (const host of [
    '127.0.0.1',
    '10.0.0.2',
    '169.254.169.254',
    '172.16.2.4',
    '8.8.8.8; DIRECT',
    '192.168.1.1',
    '::1',
  ])
    assert.throws(() => parseEndpoint({ ...ep, host }));
  for (const port of ['0', 'abc', '65536']) assert.throws(() => parseEndpoint({ ...ep, port }));
});
test('Only exact proxy challenges on Muse receive credentials', () => {
  const d = { url: 'https://muse.ai/', isProxy: true, challenger: { host: ep.host, port: ep.port } };
  assert.ok(acceptsAuth(d, ep));
  for (const patch of [
    { isProxy: false },
    { challenger: { host: ep.host, port: 123 } },
    { url: 'https://notmuse.ai/' },
  ])
    assert.ok(!acceptsAuth({ ...d, ...patch }, ep));
});
test('API checks verified testers, admin RPC, nonce and signatures', async () => {
  vi.stubEnv('FIXPROM_CONNECT_SECRET', 'unit-test-only');
  vi.stubEnv('FIXPROM_CONNECT_PAID_ENABLED', 'false');
  vi.stubEnv('FIXPROM_CONNECT_TESTERS', '00000000-0000-0000-0000-000000000001');
  const handler = (await import('../src/lib/fixprom-connect-api.mjs')).default;
  const site = 'https://www.fixprom.com',
    addon = 'chrome-extension://gbemmbcgokclkkhookacboepdopbhkkf';
  const nonce = 'b'.repeat(64);
  let admin = false,
    uid = '00000000-0000-0000-0000-000000000002';
  let profile = null, profileFailure = false, authFailure = false, adminFailure = false;
  vi.stubGlobal('fetch', async (url) => {
    const path = String(url);
    if (path.includes('is_admin'))
      return adminFailure ? Response.json({ message: 'unavailable' }, { status: 400 }) : Response.json(admin);
    if (path.includes('/rest/v1/profiles')) {
      if (profileFailure) return Response.json({ message: 'unavailable' }, { status: 400 });
      return Response.json(profile ? [profile] : []);
    }
    return authFailure ? Response.json({ message: 'unauthorized' }, { status: 401 }) : Response.json({ id: uid });
  });
  async function call(origin, body, method = 'POST') {
    const res = {
      code: 200,
      setHeader() {},
      status(c) {
        this.code = c;
        return this;
      },
      end() {},
      json(data) {
        this.data = data;
      },
    };
    await handler({ headers: { origin, authorization: 'Bearer fake' }, body, method }, res);
    return res;
  }
  assert.deepEqual((await call(undefined, {}, 'GET')).data, { paidEnabled: false });
  assert.equal((await call(site, { nonce })).code, 403);
  admin = true;
  assert.equal((await call(site, { nonce })).code, 200);
  admin = false;
  uid = process.env.FIXPROM_CONNECT_TESTERS;
  const { grant } = (await call(site, { nonce })).data;
  assert.equal((await call(addon, { nonce, grant })).data.uid, uid);
  assert.equal((await call(addon, { nonce: 'a'.repeat(64), grant })).code, 403);
  assert.equal(
    (await call(addon, { nonce, grant: grant.replace(uid, uid.replace('1', '2')) })).code,
    403,
  );
  assert.equal((await call('https://fake.fixprom.com', { nonce })).code, 403);

  // Paid mode removes the tester bypass and checks server-side plan/status/expiry.
  vi.stubEnv('FIXPROM_CONNECT_PAID_ENABLED', 'true');
  assert.deepEqual((await call(undefined, {}, 'GET')).data, { paidEnabled: true });
  assert.equal((await call('https://fake.fixprom.com', {}, 'GET')).code, 403);
  assert.equal((await call(site, {})).data.error, 'CONNECT_PAID_REQUIRED');
  const paidUntil = Date.now() + 5 * 60000;
  const active = { plan_tier: 'pro', subscription_status: 'active', subscription_expires_at: new Date(paidUntil).toISOString(), credits_balance: 0 };
  for (const tier of ['pro', 'studio']) {
    profile = { ...active, plan_tier: tier };
    assert.equal((await call(site, {})).data.allowed, true);
    const paidGrant = (await call(site, { nonce })).data.grant;
    assert.deepEqual((await call(addon, { nonce, grant: paidGrant })).data, { uid, expires: paidUntil });
    const parts = paidGrant.split(':');
    parts[3] = String(paidUntil + 3600000);
    assert.equal((await call(addon, { nonce, grant: parts.join(':') })).code, 403);
  }
  profile = { ...active, subscription_expires_at: new Date(Date.now() + 48 * 3600000).toISOString() };
  const before = Date.now();
  const longGrant = (await call(site, { nonce })).data.grant;
  const longExpiry = (await call(addon, { nonce, grant: longGrant })).data.expires;
  assert.ok(longExpiry >= before + 8 * 3600000 && longExpiry <= Date.now() + 8 * 3600000);

  for (const invalid of [
    null,
    { ...active, plan_tier: 'free' },
    { ...active, plan_tier: 'unknown' },
    { ...active, subscription_status: 'trial' },
    { ...active, subscription_status: 'expired' },
    { ...active, subscription_expires_at: new Date(Date.now() - 1).toISOString() },
    { ...active, subscription_expires_at: null },
    { ...active, subscription_expires_at: 'invalid' },
  ]) {
    profile = invalid;
    assert.equal((await call(site, { nonce })).code, 403);
  }
  profile = active;
  assert.equal((await call(site, { nonce: '' })).code, 400);
  profileFailure = true;
  assert.equal((await call(site, {})).code, 503);
  profileFailure = false;
  adminFailure = true;
  assert.equal((await call(site, {})).code, 503);
  adminFailure = false;
  authFailure = true;
  assert.equal((await call(site, {})).code, 401);
  authFailure = false;
  admin = true;
  profile = null;
  assert.equal((await call(site, {})).code, 200);
  admin = false;
  uid = '00000000-0000-0000-0000-000000000002';
  profile = active;
  vi.stubEnv('FIXPROM_CONNECT_PAID_ENABLED', 'false');
  assert.equal((await call(site, {})).data.error, 'CONNECT_INTERNAL_ONLY');
});
test('Worker pairs, connects, fails closed, and clears credentials', async () => {
  const store = () => {
    const values = {};
    return {
      values,
      async get(keys) {
        return Object.fromEntries([keys].flat().map((k) => [k, values[k]]));
      },
      async set(v) {
        Object.assign(values, v);
      },
      async remove(keys) {
        for (const key of [keys].flat()) delete values[key];
      },
    };
  };
  const session = store(),
    local = store(),
    events = {};
  function event(name) {
    return {
      addListener(fn) {
        events[name] = fn;
      },
    };
  }
  let current = { levelOfControl: 'controllable_by_this_extension', value: { mode: 'system' } };
  const settings = {
    async get() {
      return current;
    },
    async set({ value }) {
      current = { levelOfControl: 'controlled_by_this_extension', value };
    },
    async clear() {
      current = { levelOfControl: 'controllable_by_this_extension', value: { mode: 'system' } };
    },
    onChange: event('change'),
  };
  globalThis.chrome = {
    storage: { session, local },
    proxy: { settings },
    action: { setBadgeText() {}, setBadgeBackgroundColor() {} },
    runtime: {
      id: 'id',
      onMessage: event('local'),
      onMessageExternal: event('web'),
      onStartup: event('startup'),
      onInstalled: event('install'),
    },
    tabs: { create: async () => ({ id: 7 }), update: vi.fn(), onRemoved: event('removed') },
    alarms: { create() {}, onAlarm: event('expire') },
    webRequest: {
      onAuthRequired: event('auth'),
      onCompleted: event('done'),
      onErrorOccurred: event('failed'),
    },
  };
  let fail = false;
  vi.stubGlobal('fetch', async (url) => {
    if (url.endsWith('/api/connect')) return Response.json({ uid: 'a', expires: Date.now() + 360000 });
    if (typeof fail === 'number') return new Response(null, { status: fail });
    if (fail) throw Error('offline');
    return new Response('ok');
  });
  await import('./connect/worker.js');
  const sender = {
    id: 'id',
    url: 'https://www.fixprom.com/connect',
    origin: 'https://www.fixprom.com',
    frameId: 0,
  };
  const send = (kind, action) =>
    new Promise((resolve) => events[kind]({ action, grant: 'approved', endpoint: ep }, sender, resolve));
  assert.ok((await send('local', 'connect')).error);
  await send('web', 'challenge');
  assert.ok((await send('web', 'link')).linked);
  assert.equal((await send('local', 'connect')).active, true);
  assert.equal(local.values.saved.password, undefined);
  assert.equal((await send('web', 'status')).saved, undefined);
  assert.ok((await send('web', 'connect')).error);
  fail = true;
  assert.ok((await send('local', 'test')).error);
  assert.equal((await send('local', 'status')).active, false);
  assert.equal(current.value.mode, 'pac_script');
  for (const status of [403, 407, 429]) {
    fail = status;
    const result = await send('local', 'test');
    assert.match(result.error, status === 407 ? /Autentikasi proxy/ : new RegExp(String(status)));
  }
  await send('local', 'tabTest');
  const nav = { url: 'https://muse.ai/', tabId: 7, type: 'main_frame', statusCode: 200 };
  await events.done({ ...nav, tabId: 8 });
  assert.equal((await send('local', 'status')).active, false);
  await events.failed({ ...nav, error: 'net::ERR_PROXY_CONNECTION_FAILED' });
  assert.match((await send('local', 'status')).diagnosis, /dijangkau/);
  await send('local', 'tabTest');
  const challenge = {
    ...nav,
    requestId: 'test',
    isProxy: true,
    challenger: { host: ep.host, port: ep.port },
  };
  const auth = () => new Promise((resolve) => events.auth(challenge, resolve));
  assert.equal((await auth()).authCredentials.username, ep.user);
  assert.equal((await auth()).cancel, true);
  await events.failed({ ...challenge, error: 'net::ERR_ABORTED' });
  assert.match((await send('local', 'status')).diagnosis, /Autentikasi/);
  await send('local', 'tabTest');
  await events.done(nav);
  assert.equal((await send('local', 'status')).active, true);
  assert.equal((await send('web', 'status')).diagnosis, undefined);
  await send('web', 'logout');
  assert.equal(session.values.endpoint, undefined);
  assert.equal(session.values.access, undefined);
  await send('local', 'disconnect');
  assert.equal(current.value.mode, 'system');
  delete globalThis.chrome;
});

import { importProxy } from './connect/import-proxy.js';

test('Read the proxy scheme from a Webshare command, independently of the target', () => {
  const expected = { host: '8.8.8.8', port: '5092', type: 'HTTP', user: 'tester', password: 'demo' };
  for (const line of [
    'curl --proxy "http://tester:demo@8.8.8.8:5092/" https://ipv4.webshare.io/',
    String.raw`curl --proxy "http\://tester:demo@8.8.8.8:5092/" https\://ipv4.webshare.io/`,
    "curl -x 'http://tester:demo@8.8.8.8:5092' https://example.org/",
    'http://tester:demo@8.8.8.8:5092',
  ])
    assert.deepEqual(importProxy(line), expected);
  assert.deepEqual(importProxy('HTTPS://tester:d%40m%3Ao%2F@8.8.8.8:5092/'), {
    ...expected,
    type: 'HTTPS',
    password: 'd@m:o/',
  });
});

test('Keep raw password characters and ask for a missing scheme', () => {
  assert.deepEqual(importProxy('8.8.8.8:443:user:p@ss:word%'), {
    host: '8.8.8.8',
    port: '443',
    user: 'user',
    password: 'p@ss:word%',
    type: '',
  });
  assert.equal(importProxy('user:pass@8.8.8.8:443').type, '');
  assert.equal(importProxy('8.8.8.8:80').type, '');
  assert.equal(importProxy('https://8.8.8.8:443').password, '');
});

test('Reject ambiguous commands, unsupported endpoints and malformed input without echoing credentials', () => {
  for (const line of [
    'curl --proxy http://8.8.8.8:80 ; echo SECRET',
    'socks5://8.8.8.8:80',
    'http://user:SECRET@127.0.0.1:8080',
    '8.8.8.8:65536',
    '8.8.8.8:80\n1.1.1.1:80',
    'https://user:SECRET%0A@8.8.8.8:80',
    'https://user:SECRET%xx@8.8.8.8:80',
    'http://8.8.8.8:8080/path',
    '8.8.8.8:80:user',
    'http://user:@8.8.8.8:8080',
  ])
    assert.throws(
      () => importProxy(line),
      (e) => !e.message.includes('SECRET'),
    );
});

test('ZIP contains only installable extension files at the root', async () => {
  const { buildConnectZip, CONNECT_ZIP_FILES } = await import('../scripts/build-connect-zip.mjs');
  const { unzipSync, strFromU8 } = await import('fflate');
  const entries = unzipSync(buildConnectZip());
  assert.deepEqual(Object.keys(entries).sort(), [...CONNECT_ZIP_FILES].sort());
  const manifest = JSON.parse(strFromU8(entries['manifest.json']));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(entries[manifest.background.service_worker]);
  assert.ok(entries[manifest.action.default_popup]);
  assert.ok(entries[manifest.icons['128']]);
});
