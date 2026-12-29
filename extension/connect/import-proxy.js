import { parseEndpoint } from './rules.js';

const invalid = 'Tempel satu URL proxy, IP:port, IP:port:user:password, atau contoh curl Webshare.';

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    throw Error('Format URL tidak valid. Gunakan %25 untuk karakter persen di password.');
  }
}

export function importProxy(text) {
  if (!text || text.length > 4096) throw Error(invalid);
  let value = text.trim().replace(/\\:\/\//g, '://');
  if (/[\x00-\x1f\x7f]/.test(value)) throw Error(invalid);

  // Only read the proxy argument. Never run the command or fetch its destination.
  if (/^curl\s/i.test(value)) {
    const command = value.match(
      /^curl\s+(?:--proxy(?:=|\s+)|-x\s+)(?:"([^"]+)"|'([^']+)'|([^\s'"]+))(?:\s+["']?https?:\/\/[a-z0-9.-]+(?:\/[a-z0-9._/-]*)?["']?)?$/i,
    );
    if (!command) throw Error('Salin hanya URL setelah --proxy atau -x.');
    value = command[1] || command[2] || command[3];
  }
  const scheme = value.match(/^(https?):\/\//i);
  const type = scheme ? scheme[1].toUpperCase() : '';
  if (scheme) value = value.slice(scheme[0].length);
  if (/[\s\\]/.test(value)) throw Error(invalid);

  let user = '',
    password = '';
  const columns = !scheme && value.match(/^([\d.]+:\d+):([^:]+):(.+)$/);
  if (columns) {
    [, value, user, password] = columns;
  } else {
    const separator = value.lastIndexOf('@');
    if (separator >= 0) {
      const credentials = value.slice(0, separator);
      const colon = credentials.indexOf(':');
      if (colon < 1 || /[/?#]/.test(credentials)) throw Error(invalid);
      user = decode(credentials.slice(0, colon));
      password = decode(credentials.slice(colon + 1));
      value = value.slice(separator + 1);
    }
  }
  const address = value.match(/^([\d.]+):(\d{1,5})\/?$/);
  if (!address || user.length > 256 || password.length > 256 || /[\x00-\x1f\x7f]/.test(user + password))
    throw Error(invalid);
  const { host, port } = parseEndpoint({
    host: address[1],
    port: address[2],
    type: type || 'HTTP',
    user,
    password,
  });
  return { host, port: String(port), type, user, password };
}
