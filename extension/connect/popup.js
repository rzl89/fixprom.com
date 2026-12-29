const find = (id) => document.getElementById(id);
const form = document.querySelector('form');
async function send(action, endpoint) {
  const reply = await chrome.runtime.sendMessage({ action, endpoint });
  if (reply?.error) throw Error(reply.error);
  return reply;
}
async function refresh() {
  const s = await send('status');
  find('link').hidden = s.linked;
  find('status').textContent = s.active
    ? 'Terhubung'
    : s.controlled
      ? 'Perlu diperiksa'
      : s.linked
        ? 'Belum aktif'
        : 'Belum diverifikasi';
  find('status').className = s.active ? 'ok' : '';
  form.hidden = !s.linked || s.configured;
  find('controls').hidden = !s.linked || !s.configured;
  find('open').hidden = !s.active;
  find('disconnect').hidden = !s.controlled;
  find('forget').hidden = !s.linked;
  find('expiry').textContent = s.linked
    ? 'Verifikasi berlaku hingga ' + new Date(s.expires).toLocaleTimeString('id-ID')
    : '';
  if (s.saved && !find('host').value)
    for (const key of ['type', 'host', 'port']) find(key).value = s.saved[key];
}
async function run(action, endpoint) {
  const message = find('message');
  message.className = '';
  message.textContent = ['connect', 'test'].includes(action) ? 'Menguji akses ke Muse.ai…' : '';
  const buttons = document.querySelectorAll('button');
  buttons.forEach((b) => (b.disabled = true));
  try {
    await send(action, endpoint);
    if (['connect', 'test'].includes(action))
      message.textContent = 'Muse.ai merespons. Tes ini tidak mengukur lokasi IP.';
    if (action === 'forget') form.reset();
  } catch (e) {
    message.textContent = e.message;
    message.className = 'error';
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    await refresh();
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  const values = Object.fromEntries(
    ['type', 'host', 'port', 'user', 'password'].map((k) => [k, find(k).value]),
  );
  find('password').value = '';
  find('user').value = '';
  run('connect', values);
};
for (const key of ['disconnect', 'test', 'open', 'forget']) find(key).onclick = () => run(key);
refresh().catch(() => (find('message').textContent = 'Muat ulang ekstensi di chrome://extensions.'));
