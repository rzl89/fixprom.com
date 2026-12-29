import { importProxy } from './import-proxy.js';
const find = (id) => document.getElementById(id);
const form = document.querySelector('form');
const paste = find('paste');
function clearCredentials() {
  find('user').value = '';
  find('password').value = '';
}
for (const key of ['type', 'host', 'port']) {
  find(key).addEventListener('input', () => {
    if (find('type').value && key === 'type' && find('type').dataset.pending) {
      delete find('type').dataset.pending;
      find('message').textContent = '';
      return;
    }
    clearCredentials();
    find('message').textContent = '';
  });
}
paste.addEventListener('paste', (event) => {
  event.preventDefault();
  const message = find('message');
  paste.value = '';
  clearCredentials();
  delete find('type').dataset.pending;
  try {
    const fields = importProxy(event.clipboardData?.getData('text/plain'));
    for (const [key, value] of Object.entries(fields)) find(key).value = value;
    message.className = '';
    if (fields.type) {
      message.textContent = fields.type + ' terdeteksi. Periksa alamat proxy.';
      form.querySelector('button').focus();
    } else {
      find('type').dataset.pending = '1';
      message.textContent = 'Pilih HTTP atau HTTPS sesuai petunjuk penyedia.';
      find('type').focus();
    }
  } catch (error) {
    find('host').value = '';
    find('port').value = '';
    find('type').value = '';
    message.textContent = error.message;
    message.className = 'error';
  }
});
paste.addEventListener('input', () => {
  paste.value = '';
  find('message').textContent = 'Gunakan Tempel atau isi kolom di bawah secara manual.';
});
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
  find('tabTest').hidden = s.active;
  if (s.diagnosis) {
    find('message').textContent = s.diagnosis;
    find('message').className = s.active ? '' : 'error';
  }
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
  clearCredentials();
  run('connect', values);
};
for (const key of ['disconnect', 'test', 'open', 'forget', 'tabTest'])
  find(key).onclick = () => run(key);
refresh().catch(() => (find('message').textContent = 'Muat ulang ekstensi di chrome://extensions.'));

window.addEventListener('focus', () => {
  if (!find('controls').hidden) void refresh();
});
