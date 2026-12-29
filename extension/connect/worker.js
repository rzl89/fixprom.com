import { config, parseEndpoint, acceptsAuth } from './rules.js';
const session = chrome.storage.session;
const settings = chrome.proxy.settings;
const origin = 'https://www.fixprom.com';
const scope = 'regular_only';
let queue = Promise.resolve();
function serialized(fn) {
  const current = queue.then(fn);
  queue = current.catch(() => {});
  return current;
}
async function own() {
  return (await settings.get({ incognito: false })).levelOfControl === 'controlled_by_this_extension';
}
async function badge(label) {
  await chrome.action.setBadgeText({ text: label });
  await chrome.action.setBadgeBackgroundColor({ color: label === 'ON' ? '#12674f' : '#ab4515' });
}
async function lock() {
  if (await own()) {
    await settings.set({ value: config(null, 0), scope });
    await badge('!');
  } else await badge('');
  await session.remove(['endpoint', 'ok', 'access', 'used']);
}
async function state() {
  const { access, endpoint, ok } = await session.get(['access', 'endpoint', 'ok']);
  if (access && access.expires <= Date.now()) await lock();
  const valid = access && access.expires > Date.now();
  const controlled = await own();
  const { saved } = await chrome.storage.local.get('saved');
  return {
    linked: !!valid,
    configured: !!(valid && endpoint && controlled),
    active: !!(valid && endpoint && controlled && ok),
    controlled,
    saved: valid && saved?.uid === access.uid ? saved : null,
    expires: valid ? access.expires : 0,
  };
}
async function challenge() {
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  await session.set({ nonce });
  return { nonce };
}
async function link(grant) {
  const { nonce, access } = await session.get(['nonce', 'access']);
  if (!nonce || typeof grant !== 'string') throw Error('Ulangi verifikasi.');
  await session.remove('nonce');
  const response = await fetch(origin + '/api/connect', {
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grant, nonce }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error('Akses ditolak. Verifikasi ulang di Fixprom.');
  const next = await response.json();
  if (!next.uid || !Number.isFinite(next.expires)) throw Error('Respons tidak valid.');
  if (access?.uid !== next.uid || (await own())) await lock();
  await session.set({ access: next });
  await chrome.alarms.create('expiry', { when: next.expires });
  return { linked: true };
}
async function probe() {
  const { endpoint, access } = await session.get(['endpoint', 'access']);
  if (!endpoint || !access || access.expires <= Date.now() || !(await own()))
    throw Error('Hubungkan proxy lebih dahulu.');
  await session.set({ ok: false });
  try {
    const response = await fetch('https://muse.ai/', {
      method: 'GET',
      cache: 'no-store',
      redirect: 'manual',
      credentials: 'omit',
      signal: AbortSignal.timeout(15000),
    });
    await response.body?.cancel();
    if (!response.ok && response.type !== 'opaqueredirect') throw Error();
    if (!(await own())) throw Error();
    await session.set({ ok: true });
    await badge('ON');
  } catch {
    await badge('!');
    throw Error(
      'Muse.ai gagal diakses. Periksa proxy dan kredensial. Aturan tetap aktif sampai diputus.',
    );
  }
}
async function handle(message, external) {
  if (external && message.action === 'logout') {
    await lock();
    return { linked: false };
  }
  if (external && message.action === 'challenge') return challenge();
  if (external && message.action === 'link') return link(message.grant);
  if (message.action === 'status') {
    const current = await state();
    if (external)
      return { linked: current.linked, active: current.active, controlled: current.controlled };
    return current;
  }
  if (message.action === 'disconnect') {
    await settings.clear({ scope });
    await session.remove(['endpoint', 'ok', 'used']);
    await badge('');
    return state();
  }
  if (external) {
    if (message.action === 'manage' && (await state()).linked) {
      await chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
      return { opened: true };
    }
    throw Error('Perintah tidak tersedia.');
  }
  if (message.action === 'forget') {
    await lock();
    await chrome.storage.local.remove('saved');
    return state();
  }
  const { access } = await session.get('access');
  if (!access || access.expires <= Date.now())
    throw Error('Verifikasi akun di Fixprom terlebih dahulu.');
  if (message.action === 'connect') {
    const ep = parseEndpoint(message.endpoint);
    const current = await settings.get({ incognito: false });
    if (
      current.levelOfControl !== 'controlled_by_this_extension' &&
      (current.levelOfControl !== 'controllable_by_this_extension' ||
        !['system', 'direct'].includes(current.value.mode))
    )
      throw Error('Pengaturan proxy dikelola VPN, ekstensi lain, atau administrator.');
    await session.set({ endpoint: ep, ok: false });
    try {
      await settings.set({ value: config(ep, access.expires), scope });
      if (!(await own())) throw Error();
    } catch {
      await lock();
      throw Error('Chrome menolak pengaturan proxy.');
    }
    await chrome.storage.local.set({
      saved: { host: ep.host, port: ep.port, type: ep.type, uid: access.uid },
    });
    await probe();
  } else if (message.action === 'test') await probe();
  else if (message.action === 'open' && (await state()).active)
    await chrome.tabs.create({ url: 'https://muse.ai/' });
  else throw Error('Periksa koneksi terlebih dahulu.');
  return state();
}
function listener(external) {
  return (msg, sender, reply) => {
    if (
      external
        ? sender.origin !== origin ||
          (msg.action !== 'logout' && new URL(sender.url).pathname !== '/connect') ||
          sender.frameId !== 0
        : sender.id !== chrome.runtime.id
    )
      return;
    serialized(() => handle(msg, external)).then(reply, (e) => reply({ error: e.message }));
    return true;
  };
}
chrome.runtime.onMessageExternal.addListener(listener(true));
chrome.runtime.onMessage.addListener(listener(false));
const urls = ['https://*.muse.ai/*', 'http://*.muse.ai/*'];
const attempted = new Set();
chrome.webRequest.onAuthRequired.addListener(
  (details, respond) => {
    if (!details.isProxy) return respond({});
    session
      .get(['access', 'endpoint'])
      .then(async ({ access, endpoint }) => {
        if (
          !access ||
          access.expires <= Date.now() ||
          !acceptsAuth(details, endpoint) ||
          attempted.has(details.requestId) ||
          !(await own())
        )
          return respond(endpoint ? { cancel: true } : {});
        attempted.add(details.requestId);
        respond({ authCredentials: { username: endpoint.user, password: endpoint.password } });
      })
      .catch(() => respond({ cancel: true }));
  },
  { urls },
  ['asyncBlocking'],
);
for (const event of [chrome.webRequest.onCompleted, chrome.webRequest.onErrorOccurred])
  event.addListener((d) => attempted.delete(d.requestId), { urls });
chrome.alarms.onAlarm.addListener(() => serialized(state));
chrome.runtime.onStartup.addListener(() => serialized(lock));
chrome.runtime.onInstalled.addListener(() => serialized(lock));
settings.onChange.addListener(() =>
  serialized(async () => {
    if (!(await own())) {
      await session.remove(['endpoint', 'ok']);
      await badge('');
    }
  }),
);
