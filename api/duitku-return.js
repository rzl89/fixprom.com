/**
 * Duitku Redirect Return Handler — Fixprom
 * Smoothly bridges Duitku returnUrl (no hash) to React HashRouter (/#/pricing?params)
 */

export default function handler(req, res) {
  const incomingUrl = req.url || '';
  const queryIndex = incomingUrl.indexOf('?');
  const queryString = queryIndex !== -1 ? incomingUrl.substring(queryIndex) : '';
  const host = req.headers.host || 'www.fixprom.com';
  const protocol = req.headers['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https');

  // Redirect client to Pricing page with all query params preserved
  res.writeHead(302, {
    Location: `${protocol}://${host}/#/pricing${queryString}`,
  });
  res.end();
}
