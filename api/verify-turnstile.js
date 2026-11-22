/**
 * Serverless Cloudflare Turnstile Verification Endpoint — Fixprom
 * Validates cf-turnstile-response tokens server-side with Cloudflare Siteverify API.
 */

const TURNSTILE_SECRET_KEY =
  process.env.TURNSTILE_SECRET_KEY ||
  '0x4AAAAAAGNQoouFeoqYe6eigCl37Mt1Kdk';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        const params = new URLSearchParams(body);
        body = Object.fromEntries(params.entries());
      }
    }

    const token = body?.token || body?.['cf-turnstile-response'];
    const action = body?.action || 'submit';

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token verifikasi Turnstile tidak ditemukan. Silakan selesaikan tantangan verifikasi.',
      });
    }

    // Extract client IP if present
    const clientIp =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      '';

    const formData = new URLSearchParams();
    formData.append('secret', TURNSTILE_SECRET_KEY);
    formData.append('response', token);
    if (clientIp) {
      formData.append('remoteip', clientIp);
    }

    const cfRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const cfData = await cfRes.json();

    if (!cfData.success) {
      console.warn('Cloudflare Turnstile verification failed:', cfData['error-codes']);
      return res.status(403).json({
        success: false,
        message: 'Verifikasi keamanan bot gagal atau token kedaluwarsa. Silakan ulangi centang verifikasi.',
        errorCodes: cfData['error-codes'],
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Verifikasi bot berhasil.',
      hostname: cfData.hostname,
      action: cfData.action || action,
    });
  } catch (err) {
    console.error('Turnstile verification server error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi gangguan koneksi saat memverifikasi keamanan.',
    });
  }
}
