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
  await session.remove(['endpoint', 'ok', 'access', 'diagnosis', 'checkTab']);
}
async function state() {
  const { access, endpoint, ok } = await session.get(['access', 'endpoint', 'ok']);
  if (access && access.expires <= Date.now()) await lock();
  const valid = access && access.expires > Date.now();
  const controlled = await own();
  const { diagnosis } = await session.get('diagnosis');
  const { saved } = await chrome.storage.local.get('saved');
  return {
    linked: !!valid,
    diagnosis: valid && controlled && endpoint ? diagnosis : '',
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
function describeFailure(status, code) {
  if (status === 407 || code === 'net::ERR_INVALID_AUTH_CREDENTIALS')
    return 'Autentikasi proxy gagal. Periksa akun proxy atau izin IP laptop di penyedia.';
  if (status === 403 || status === 429)
    return 'HTTP ' + status + '. Situs menolak atau membatasi permintaan. Periksa di tab Chrome.';
  if (status >= 400) return 'Muse.ai merespons dengan HTTP ' + status + '.';
  if (code === 'net::ERR_PROXY_CONNECTION_FAILED')
    return 'Proxy tidak dapat dijangkau. Periksa IP, port, dan jaringan.';
  if (code === 'net::ERR_TUNNEL_CONNECTION_FAILED')
    return 'Chrome gagal membuat koneksi lewat proxy. Periksa jenis proxy dan izin akses penyedia.';
  if (code === 'TimeoutError') return 'Tes melewati batas 15 detik. Uji di tab Chrome.';
  if (/^net::ERR_[A-Z0-9_]+$/.test(code)) return 'Chrome melaporkan ' + code + '.';
  return 'Tes latar belakang gagal. Uji di tab Chrome untuk melihat respons langsung.';
}

async function probe() {
  const { endpoint, access } = await session.get(['endpoint', 'access']);
  if (!endpoint || !access || access.expires <= Date.now() || !(await own()))
    throw Error('Hubungkan proxy lebih dahulu.');
  await session.remove(['diagnosis', 'checkTab']);
  await session.set({ ok: false });
  let status;
  try {
    const response = await fetch('https://muse.ai/', {
      method: 'GET',
      cache: 'no-store',
      redirect: 'manual',
      credentials: 'omit',
      signal: AbortSignal.timeout(15000),
    });
    status = response.status;
    await response.body?.cancel();
    if (!response.ok && response.type !== 'opaqueredirect') throw Error();
    if (!(await own())) throw Error();
    await session.set({ ok: true });
    await badge('ON');
  } catch (error) {
    const diagnosis = describeFailure(status, error.name);
    await session.set({ diagnosis });
    await badge('!');
    throw Error(diagnosis);
  }
}

async function checkInTab() {
  if (!(await state()).configured) throw Error('Periksa pengaturan proxy terlebih dahulu.');
  const tab = await chrome.tabs.create({ url: 'about:blank', active: false });
  await session.set({ checkTab: tab.id, diagnosis: 'Menunggu hasil dari tab Muse.ai…', ok: false });
  await chrome.tabs.update(tab.id, { active: true, url: 'https://muse.ai/' });
}

async function recordResult(details) {
  if (details.type !== 'main_frame' || details.incognito || !details.url.startsWith('https://')) return;
  const { checkTab } = await session.get('checkTab');
  if (checkTab !== details.tabId || !(await state()).configured) return;
  const ok = !details.error && details.statusCode >= 200 && details.statusCode < 300;
  const diagnosis = ok
    ? 'Muse.ai merespons di tab Chrome. Lokasi IP belum diperiksa.'
    : describeFailure(details.statusCode, details.error);
  await session.set({ ok, diagnosis });
  await session.remove('checkTab');
  await badge(ok ? 'ON' : '!');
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
    await session.remove(['endpoint', 'ok', 'diagnosis', 'checkTab']);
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
  else if (message.action === 'tabTest') await checkInTab();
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
const rejected = new Set();
chrome.webRequest.onAuthRequired.addListener(
  (details, respond) => {
    if (details.incognito || !details.isProxy) return respond({});
    session
      .get(['access', 'endpoint'])
      .then(async ({ access, endpoint }) => {
        if (endpoint && (attempted.has(details.requestId) || !endpoint.user)) {
          rejected.add(details.requestId);
          return respond({ cancel: true });
        }
        if (!access || access.expires <= Date.now() || !acceptsAuth(details, endpoint) || !(await own()))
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
  event.addListener(
    (d) => {
      attempted.delete(d.requestId);
      if (rejected.delete(d.requestId)) d = { ...d, statusCode: 407 };
      if (d.type === 'main_frame') return serialized(() => recordResult(d));
    },
    { urls },
  );
chrome.tabs.onRemoved.addListener((id) =>
  serialized(async () => {
    const { checkTab } = await session.get('checkTab');
    if (checkTab === id) {
      await session.remove('checkTab');
      await session.set({ diagnosis: 'Tab uji ditutup sebelum hasil diterima.' });
    }
  }),
);
chrome.alarms.onAlarm.addListener(() => serialized(state));
chrome.runtime.onStartup.addListener(() => serialized(lock));
chrome.runtime.onInstalled.addListener(() => serialized(lock));
settings.onChange.addListener(() =>
  serialized(async () => {
    if (!(await own())) {
      await session.remove(['endpoint', 'ok', 'diagnosis', 'checkTab']);
      await badge('');
    }
  }),
);
