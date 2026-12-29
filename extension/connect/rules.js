export function parseEndpoint({ host, port, type, user, password }) {
  const ip = host.trim().split('.');
  if (ip.length !== 4 || !ip.every((n) => /^(0|[1-9]\d{0,2})$/.test(n) && +n <= 255))
    throw Error('Gunakan alamat IPv4 publik dari penyedia proxy.');
  const [a, b, c] = ip.map(Number);
  if (
    [0, 10, 127].includes(a) ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && [0, 168].includes(b)) ||
    (a === 100 && b >= 64 && b < 128) ||
    (a === 198 && [18, 19].includes(b)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  )
    throw Error('Alamat ini bukan IP proxy publik.');
  if (!/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535 || !['HTTP', 'HTTPS'].includes(type))
    throw Error('Periksa jenis dan port proxy.');
  if (Boolean(user) !== Boolean(password) || /[\r\n:]/.test(user) || /[\r\n]/.test(password))
    throw Error('Periksa username dan password proxy.');
  return { host: ip.join('.'), port: Number(port), type, user, password };
}

export function config(endpoint, expires) {
  const route = endpoint
    ? (endpoint.type === 'HTTPS' ? 'HTTPS ' : 'PROXY ') + endpoint.host + ':' + endpoint.port
    : 'PROXY 127.0.0.1:1';
  return {
    mode: 'pac_script',
    pacScript: {
      mandatory: true,
      data:
        'function FindProxyForURL(url,host){' +
        'host=host.toLowerCase().replace(/\\.+$/,"");' +
        'if(host!=="muse.ai" && host.slice(-8)!==".muse.ai") return "DIRECT";' +
        'return Date.now() < ' +
        Number(expires) +
        ' ? "' +
        route +
        '" : "PROXY 127.0.0.1:1";}',
    },
  };
}

export function acceptsAuth(details, ep) {
  const host = new URL(details.url).hostname.toLowerCase();
  return (
    details.isProxy &&
    ep?.user &&
    (host === 'muse.ai' || host.endsWith('.muse.ai')) &&
    details.challenger.host === ep.host &&
    details.challenger.port === ep.port
  );
}
