/**
 * Unified Serverless Duitku Payment Gateway — Fixprom
 * Consolidates 3 Duitku endpoints into 1 Vercel Serverless Function (saving 2 function slots)
 * while keeping 100% backward compatibility with legacy URLs via vercel.json rewrites:
 *   - POST /api/duitku-create-invoice -> /api/duitku?scope=create
 *   - POST /api/duitku-callback       -> /api/duitku?scope=callback
 *   - GET  /api/duitku-return         -> /api/duitku?scope=return
 */

import crypto from 'crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import {
  resolveProductKey,
  resolveProductPrice,
  normalizePromoPricingMap,
  normalizePromoCode,
  normalizeVoucherRow,
  evaluateVoucher,
} from '../src/lib/promo-engine.mjs';

const DEFAULT_PRO_MONTHLY = 69000;
const DEFAULT_PRO_YEARLY = 599000;
const DEFAULT_STUDIO_MONTHLY = 149000;
const DEFAULT_STUDIO_YEARLY = 1290000;
const OFFICIAL_TOPUP_PRICES = Object.freeze({
  topup_100: { price: 25000, credits: 100, title: 'Fixprom Booster Mini (100 Kredit AI)' },
  topup_300: { price: 65000, credits: 300, title: 'Fixprom Booster Pro (300 Kredit AI)' },
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a.trim().toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.trim().toLowerCase(), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function voucherRpc(name, args) {
  if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error('Voucher service unavailable');
  const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json',
    }, body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error('Voucher operation failed');
  return response.json();
}

async function fetchDuitkuConfig() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_settings?key=eq.duitku_config&select=value`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0 && rows[0].value) {
        return rows[0].value;
      }
    }
  } catch (err) {
    console.error('Failed to fetch duitku_config from Supabase:', err);
  }
  return null;
}

async function fetchPricingConfig(strict = false) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_settings?key=eq.pricing_config&select=value`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (strict && !res.ok) throw new Error('Pricing unavailable');
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0 && rows[0].value) {
        return {
          proPriceMonthly: Number(rows[0].value.proPriceMonthly) || DEFAULT_PRO_MONTHLY,
          proPriceYearly: Number(rows[0].value.proPriceYearly) || DEFAULT_PRO_YEARLY,
          studioPriceMonthly: Number(rows[0].value.studioPriceMonthly) || DEFAULT_STUDIO_MONTHLY,
          studioPriceYearly: Number(rows[0].value.studioPriceYearly) || DEFAULT_STUDIO_YEARLY,
        };
      }
    }
  } catch (err) {
    if (strict) throw err;
    console.warn('Failed to fetch pricing_config from Supabase:', err);
  }
  return {
    proPriceMonthly: DEFAULT_PRO_MONTHLY,
    proPriceYearly: DEFAULT_PRO_YEARLY,
    studioPriceMonthly: DEFAULT_STUDIO_MONTHLY,
    studioPriceYearly: DEFAULT_STUDIO_YEARLY,
  };
}

async function fetchPromoPricing(strict = false) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_settings?key=eq.promo_pricing&select=value`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (strict && !res.ok) throw new Error('Pricing unavailable');
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0 && rows[0].value) {
        return normalizePromoPricingMap(rows[0].value);
      }
    }
  } catch (err) {
    if (strict) throw err;
    console.warn('Failed to fetch promo_pricing from Supabase:', err);
  }
  return {};
}

async function fetchVoucherByCode(rawCode) {
  const code = normalizePromoCode(rawCode);
  if (!code || !/^[A-Z0-9_-]{3,40}$/.test(code)) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/promo_vouchers?code=eq.${encodeURIComponent(code)}&select=*&limit=1`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0) return normalizeVoucherRow(rows[0]);
    }
  } catch (err) {
    console.warn('Failed to fetch voucher from Supabase:', err);
  }
  return null;
}

async function voucherAccountMatches(req, voucher, productKey) {
  if (req.body?.popupVoucher && (!voucher?.showBanner || productKey.startsWith('topup_'))) return false;
  const auth = req.headers?.authorization;
  if (!/^Bearer [^\s]+$/i.test(auth || '')) return false;
  const result = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: SUPABASE_KEY, Authorization: auth },
  });
  if (!result.ok) return false;
  const account = await result.json();
  return Boolean(account.id && !account.is_anonymous && account.id === req.body.userId && account.email &&
    account.email.toLowerCase() === String(req.body.userEmail || '').trim().toLowerCase());
}

async function hasUserRedeemedVoucher(voucherId, userId, userEmail) {
  if (!voucherId) return false;
  const cleanEmail = String(userEmail || '').trim().toLowerCase();
  const filters = [];
  if (userId) filters.push(`user_id.eq.${encodeURIComponent(userId)}`);
  if (cleanEmail) filters.push('user_email.eq.' + encodeURIComponent(JSON.stringify(cleanEmail)));
  if (filters.length === 0) return false;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/promo_voucher_redemptions?voucher_id=eq.${encodeURIComponent(voucherId)}&or=(${filters.join(',')})&select=id&limit=1`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );
    if (res.ok) {
      const rows = await res.json();
      return Array.isArray(rows) && rows.length > 0;
    }
  } catch (err) {
    console.warn('Failed to check voucher redemption history:', err);
  }
  throw new Error('Voucher history unavailable');
}

/**
 * 1b) Public Live Promo & Voucher Quote Handler (/api/duitku?scope=promo-quote)
 */
export async function handlePromoQuote(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, success: false, message: 'Method Not Allowed' });
  }

  try {
    const {
      planTier = 'pro',
      billingCycle = 'monthly',
      topUpPackageId = '',
      voucherCode = '',
      userEmail = '',
      userId = null,
    } = req.body || {};

    const productKey = resolveProductKey({ planTier, billingCycle, topUpPackageId });
    const [pricingConfig, promoPricing] = await Promise.all([
      fetchPricingConfig(Boolean(voucherCode)),
      fetchPromoPricing(Boolean(voucherCode)),
    ]);
    const productPrice = resolveProductPrice({ productKey, pricingConfig, promoPricing });
    const cleanCode = normalizePromoCode(voucherCode);

    if (!cleanCode) {
      return res.status(200).json({
        ok: true,
        success: true,
        productKey,
        ...productPrice,
        voucherApplied: false,
        voucherDiscountAmount: 0,
        finalAmount: productPrice.salePrice,
      });
    }

    const voucher = await fetchVoucherByCode(cleanCode);
    if (!await voucherAccountMatches(req, voucher, productKey)) {
      return res.status(400).json({ ok: false, success: false, message: 'Promo tidak tersedia. Masuk dengan akun Anda dan gunakan email akun yang sama.' });
    }
    const alreadyUsed = voucher?.oncePerUser
      ? await hasUserRedeemedVoucher(voucher.id, userId, userEmail)
      : false;
    const evaluation = evaluateVoucher({ voucher, productPrice, alreadyUsedByUser: alreadyUsed });

    if (!evaluation.ok) {
      return res.status(200).json({
        ok: false,
        success: false,
        error: evaluation.error,
        message: evaluation.message,
        productKey,
        ...productPrice,
        voucherApplied: false,
        voucherDiscountAmount: 0,
        finalAmount: productPrice.salePrice,
      });
    }

    return res.status(200).json({
      ok: true,
      success: true,
      productKey,
      ...productPrice,
      voucherApplied: true,
      ...evaluation,
    });
  } catch (err) {
    console.error('handlePromoQuote error:', err);
    return res.status(500).json({
      ok: false,
      success: false,
      message: 'Gagal memvalidasi kode voucher. Silakan coba lagi.',
    });
  }
}

export function resolveActiveDuitkuCredentials(rawConfig = null) {
  const cfg = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  const environment = cfg.environment === 'production' ? 'production' : 'sandbox';
  const keys = new Set();
  let merchantCode = '';

  if (environment === 'production') {
    merchantCode = String(
      cfg.prodMerchantCode || cfg.merchantCode || process.env.DUITKU_MERCHANT_CODE || ''
    ).trim();
    for (const candidate of [cfg.prodApiKey, cfg.apiKey, process.env.DUITKU_API_KEY]) {
      if (typeof candidate === 'string' && candidate.trim()) {
        keys.add(candidate.trim());
      }
    }
  } else {
    merchantCode = String(
      cfg.sandboxMerchantCode ||
        process.env.DUITKU_SANDBOX_MERCHANT_CODE ||
        cfg.merchantCode ||
        process.env.DUITKU_MERCHANT_CODE ||
        ''
    ).trim();
    for (const candidate of [
      cfg.sandboxApiKey,
      process.env.DUITKU_SANDBOX_API_KEY,
      cfg.apiKey,
    ]) {
      if (typeof candidate === 'string' && candidate.trim()) {
        keys.add(candidate.trim());
      }
    }
    if (keys.size === 0 && process.env.DUITKU_API_KEY) {
      keys.add(process.env.DUITKU_API_KEY.trim());
    }
  }

  const apiKeys = Array.from(keys);
  return {
    environment,
    merchantCode,
    primaryApiKey: apiKeys[0] || '',
    apiKeys,
  };
}

export function isSafeOutboundWebhookUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host === '[::1]' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^0\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return false;
  }
  return true;
}

const ALLOWED_RETURN_HOSTS = [
  /^fixprom\.com$/i,
  /^www\.fixprom\.com$/i,
  /^localhost(?::\d{2,5})?$/i,
  /^127\.0\.0\.1(?::\d{2,5})?$/i,
  /^contentfinder[a-z0-9-]*\.vercel\.app$/i,
];

function resolveSafeReturnOrigin(req) {
  const rawHost = String(req.headers?.host || '').trim();
  const isAllowed = ALLOWED_RETURN_HOSTS.some((re) => re.test(rawHost));
  if (!isAllowed) {
    return 'https://www.fixprom.com';
  }
  const isLocal = /^(localhost|127\.0\.0\.1)(?::\d+)?$/i.test(rawHost);
  return `${isLocal ? 'http' : 'https'}://${rawHost}`;
}

async function fetchNotificationConfig() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_settings?key=eq.notification_config&select=value`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0 && rows[0].value) {
        return rows[0].value;
      }
    }
  } catch (err) {
    console.warn('Failed to query notification_config:', err);
  }
  return null;
}

async function sendAdminWhatsAppNotification({
  invoiceNumber,
  amount,
  paymentCode,
  reference,
  orderData,
  alreadyActivated = false,
}) {
  const notifConfig = await fetchNotificationConfig();
  const targetPhone = notifConfig?.adminPhone || process.env.ADMIN_WHATSAPP_PHONE || '085217975733';
  const n8nWebhookUrl = (notifConfig?.n8nWebhookUrl || process.env.N8N_PAYMENT_WEBHOOK_URL || '').trim();
  const n8nWebhookSecret = (notifConfig?.n8nWebhookSecret || process.env.N8N_PAYMENT_WEBHOOK_SECRET || '').trim();
  const n8nHeaderName = (notifConfig?.n8nWebhookHeaderName || process.env.N8N_PAYMENT_WEBHOOK_HEADER || 'Authorization').trim();

  const safeHeaderName = /^[A-Za-z0-9-]{1,64}$/.test(n8nHeaderName) &&
    !/^(host|content-length|transfer-encoding|connection)$/i.test(n8nHeaderName)
    ? n8nHeaderName
    : 'Authorization';

  if (n8nWebhookUrl && n8nWebhookSecret && isSafeOutboundWebhookUrl(n8nWebhookUrl)) {
    try {
      const n8nRes = await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [safeHeaderName]: n8nWebhookSecret,
        },
        body: JSON.stringify({
          invoiceNumber,
          resultCode: '00',
          amount: Math.round(Number(amount || 0)),
          paymentCode: paymentCode || orderData?.payment_method || 'Duitku Gateway',
          reference: reference || '-',
          userEmail: orderData?.user_email || '',
          billingCycle: orderData?.billing_cycle === 'yearly' ? 'yearly' : 'monthly',
          alreadyActivated: Boolean(alreadyActivated),
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (n8nRes.ok) {
        const result = await n8nRes.json().catch(() => ({ ok: true }));
        console.info('[WA Notification] Notifikasi & aktivasi diteruskan ke n8n:', result);
        return { success: true, provider: 'n8n', result };
      }
      console.error(`[WA Notification] n8n webhook returned HTTP ${n8nRes.status}`);
    } catch (error) {
      console.error('[WA Notification] Gagal memanggil n8n webhook:', error);
    }
  }

  const fonnteToken = notifConfig?.fonnteToken || process.env.FONNTE_TOKEN || process.env.WHATSAPP_API_TOKEN;

  const formattedAmount = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

  const customerEmail = orderData?.user_email || 'Klien Fixprom';
  const billingCycle = orderData?.billing_cycle === 'yearly' ? 'Tahunan (1 Tahun)' : 'Bulanan (1 Bulan)';
  const dateStr = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });

  const message =
    `🔔 *NOTIFIKASI TRANSAKSI SUKSES — FIXPROM* 🔔\n\n` +
    `Halo Admin, pembayaran langganan baru telah berhasil diverifikasi oleh sistem:\n\n` +
    `🧾 *Invoice:* ${invoiceNumber}\n` +
    `💰 *Nominal:* ${formattedAmount}\n` +
    `💳 *Metode:* ${paymentCode || 'Duitku Gateway'}\n` +
    `👤 *Email User:* ${customerEmail}\n` +
    `📦 *Paket:* Pro ${billingCycle}\n` +
    `🔢 *Ref Duitku:* ${reference || '-'}\n` +
    `🕒 *Waktu:* ${dateStr} WIB\n\n` +
    `✅ *Status:* Langganan Pro user telah aktif otomatis di database.`;

  if (!fonnteToken) {
    console.info(
      `[WA Notification] Webhook n8n (N8N_PAYMENT_WEBHOOK_URL/N8N_PAYMENT_WEBHOOK_SECRET) atau Fonnte belum dikonfigurasi untuk ${targetPhone}.`
    );
    return { success: false, reason: 'NO_NOTIFICATION_PROVIDER' };
  }

  try {
    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: fonnteToken.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        target: targetPhone,
        message,
        countryCode: '62',
      }),
    });

    const result = await response.json();
    console.info('[WA Notification] Pesan WhatsApp berhasil dikirim via Fonnte:', result);
    return { success: true, result };
  } catch (error) {
    console.error('[WA Notification] Gagal mengirim pesan WhatsApp via Fonnte:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 1) Redirect Return Handler (/api/duitku-return -> /#/pricing?...)
 * Preserves all query parameters returned by Duitku while stripping internal `scope`.
 */
export function handleDuitkuReturn(req, res) {
  const incomingUrl = req.url || '';
  const qIdx = incomingUrl.indexOf('?');
  const params = new URLSearchParams(qIdx !== -1 ? incomingUrl.slice(qIdx + 1) : '');

  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (k !== 'scope' && v !== undefined && v !== null && !params.has(k)) {
        params.set(k, Array.isArray(v) ? String(v[0]) : String(v));
      }
    }
  }
  params.delete('scope');

  const qs = params.toString();
  const queryString = qs ? `?${qs}` : '';
  const safeOrigin = resolveSafeReturnOrigin(req);

  res.writeHead(302, {
    Location: `${safeOrigin}/#/pricing${queryString}`,
  });
  return res.end();
}

/**
 * 2) Invoice Creation Handler (/api/duitku-create-invoice)
 */
export async function handleDuitkuCreateInvoice(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const {
      planTier = 'pro',
      billingCycle = 'monthly',
      topUpPackageId = '',
      voucherCode = '',
      amount,
      userEmail,
      userName = 'Pelanggan Fixprom',
      userId,
      phoneNumber = '081234567890',
    } = req.body || {};

    if (!userEmail || !userEmail.includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Alamat email pemesan wajib diisi untuk konfirmasi pembayaran.',
      });
    }

    // Server-side official pricing + promo (harga coret) + voucher enforcement
    const activeTopUpKey = OFFICIAL_TOPUP_PRICES[topUpPackageId]
      ? topUpPackageId
      : OFFICIAL_TOPUP_PRICES[planTier]
        ? planTier
        : '';
    const productKey = resolveProductKey({ planTier, billingCycle, topUpPackageId });
    const [pricingConfig, promoPricing] = await Promise.all([
      fetchPricingConfig(Boolean(voucherCode)),
      fetchPromoPricing(Boolean(voucherCode)),
    ]);
    const isStudioPlan = planTier === 'studio';
    const productPrice = resolveProductPrice({ productKey, pricingConfig, promoPricing });
    const cleanVoucherCode = normalizePromoCode(voucherCode);

    let appliedVoucher = null;
    let voucherRow = null;
    const manual = req.body?.manualVoucher === true;
    if (manual && !cleanVoucherCode) return res.status(400).json({ success: false, message: 'Voucher wajib diisi.' });
    if (cleanVoucherCode) {
      voucherRow = await fetchVoucherByCode(cleanVoucherCode);
      if (!await voucherAccountMatches(req, voucherRow, productKey)) {
        return res.status(400).json({ ok: false, success: false, message: 'Promo tidak tersedia. Masuk dengan akun Anda dan gunakan email akun yang sama.' });
      }
      const alreadyUsed = voucherRow?.oncePerUser
        ? await hasUserRedeemedVoucher(voucherRow.id, userId, userEmail)
        : false;
      const evaluation = evaluateVoucher({
        voucher: voucherRow,
        productPrice,
        alreadyUsedByUser: alreadyUsed,
      });
      if (!evaluation.ok) {
        return res.status(400).json({
          success: false,
          error: evaluation.error,
          message: evaluation.message,
        });
      }
      appliedVoucher = evaluation;
    }

    const officialAmount = appliedVoucher ? appliedVoucher.finalAmount : productPrice.salePrice;

    if (amount !== undefined && amount !== null && Math.round(Number(amount)) !== officialAmount) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_AMOUNT',
        message: `Nominal pembayaran tidak sesuai dengan harga resmi server (Rp ${officialAmount.toLocaleString('id-ID')}). Silakan muat ulang halaman.`,
      });
    }
    const parsedAmount = officialAmount;

    const config = (await fetchDuitkuConfig()) || {};

    if (!manual && config.isEnabled === false) {
      return res.status(403).json({
        success: false,
        message:
          'Metode pembayaran otomatis Duitku sedang dinonaktifkan oleh administrator. Silakan gunakan opsi transfer manual.',
      });
    }

    const activeCreds = resolveActiveDuitkuCredentials(config);
    const environment = activeCreds.environment;
    const merchantCode = activeCreds.merchantCode;
    const apiKey = activeCreds.primaryApiKey;

    if (!manual && (!merchantCode || !apiKey)) {
      return res.status(400).json({
        success: false,
        message:
          'Kredensial Duitku (Merchant Code / API Key) belum diisi di Panel Admin. Silakan lengkapi pengaturan atau gunakan opsi transfer manual.',
      });
    }

    const duitkuUrl =
      environment === 'production'
        ? 'https://api-prod.duitku.com/api/merchant/createInvoice'
        : 'https://api-sandbox.duitku.com/api/merchant/createInvoice';

    const orderPrefix =
      activeTopUpKey === 'topup_100'
        ? 'FIXPROM-TOPUP100'
        : activeTopUpKey === 'topup_300'
          ? 'FIXPROM-TOPUP300'
          : isStudioPlan
            ? 'FIXPROM-STUDIO'
            : 'FIXPROM';
    const configured = Number(config.expiryPeriod);
    const minutes = Number.isSafeInteger(configured) && configured > 0 ? configured : 1440;
    const expiryPeriod = appliedVoucher ? Math.min(minutes, 1440) : minutes;
    const merchantOrderId = appliedVoucher
      ? (manual ? 'TF-V-' : orderPrefix + '-V-') + crypto.randomUUID().replaceAll('-', '').slice(0, 20)
      : orderPrefix + '-' + Date.now() + '-' + crypto.randomInt(1000, 10000);

    if (appliedVoucher) {
      if (!manual && !config.isEnabled && !config.environment) {
        return res.status(503).json({ success: false, message: 'Pengaturan pembayaran belum tersedia. Coba lagi.' });
      }
      const hold = await voucherRpc('reserve_voucher_order', {
        p_id: voucherRow.id, p_version: voucherRow.updatedAt, p_invoice: merchantOrderId,
        p_account: userId, p_email: userEmail, p_product: productKey,
        p_original: productPrice.originalPrice, p_sale: productPrice.salePrice, p_final: parsedAmount,
        p_minutes: manual ? 1440 : expiryPeriod, p_manual: manual,
      });
      if (!hold?.ok) {
        const message = hold?.error === 'FULL' ? 'Semua kuota sedang dipesan. Coba lagi setelah tagihan lain kedaluwarsa.'
          : hold?.error === 'PENDING' ? 'Masih ada reservasi voucher. Lanjutkan tagihan sebelumnya dengan paket dan metode yang sama.'
          : 'Voucher atau harga berubah. Periksa kembali sebelum membayar.';
        return res.status(409).json({ success: false, message, error: hold?.error });
      }
      if (manual || hold.resume) {
        return res.status(200).json({ success: true, merchantOrderId: hold.invoice, paymentUrl: hold.url,
          finalAmount: parsedAmount, uniqueCode: hold.extra, deadline: hold.deadline, appliedVoucherCode: appliedVoucher.voucherCode });
      }
    } else {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_duitku_order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          body: JSON.stringify({
            p_invoice_number: merchantOrderId,
            p_user_id: userId || null,
            p_user_email: userEmail.toLowerCase().trim(),
            p_plan_tier: planTier,
            p_billing_cycle: billingCycle,
            p_amount: parsedAmount,
            p_payment_url: null,
            p_duitku_reference: null,
          }),
        });
      } catch (orderErr) {
        console.warn('Non-fatal: failed to pre-record order in database', orderErr);
      }

      // Compatibility path for orders without a voucher.
      try {
        await fetch(
          `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
            body: JSON.stringify({
              voucher_code: null,
              original_amount: productPrice.originalPrice,
              discount_amount: productPrice.promoDiscountAmount,
              product_key: productKey,
            }),
          }
        );
      } catch (metaErr) {
        console.warn('Non-fatal: failed to persist voucher metadata on order', metaErr);
      }

    }

    const timestamp = Date.now().toString();
    const stringToSign = `${merchantCode}${timestamp}${apiKey}`;
    const signature = crypto.createHash('sha256').update(stringToSign).digest('hex');

    const durationLabel = billingCycle === 'yearly' ? '1 Tahun' : '1 Bulan';
    const baseProductTitle = activeTopUpKey
      ? OFFICIAL_TOPUP_PRICES[activeTopUpKey].title
      : isStudioPlan
        ? `Fixprom Studio Business (${durationLabel})`
        : `Fixprom Creator Pro (${durationLabel})`;
    const productTitle = appliedVoucher?.voucherCode
      ? `${baseProductTitle} [Voucher ${appliedVoucher.voucherCode}]`
      : baseProductTitle;

    const callbackUrl = 'https://www.fixprom.com/api/duitku-callback';
    const returnUrl = `https://www.fixprom.com/api/duitku-return?status=duitku_return&orderId=${merchantOrderId}`;


    const payload = {
      paymentAmount: parsedAmount,
      merchantOrderId,
      productDetails: productTitle,
      customerVaName: userName || 'Pelanggan Fixprom',
      email: userEmail.trim(),
      phoneNumber: phoneNumber || '081234567890',
      callbackUrl,
      returnUrl,
      expiryPeriod,
      itemDetails: [
        {
          name: productTitle,
          price: parsedAmount,
          quantity: 1,
        },
      ],
    };

    const duitkuRes = await fetch(duitkuUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-duitku-signature': signature,
        'x-duitku-timestamp': timestamp,
        'x-duitku-merchantcode': merchantCode,
      },
      body: JSON.stringify(payload),
    });

    const duitkuData = await duitkuRes.json();

    if (!duitkuRes.ok || duitkuData.statusCode !== '00') {
      // An ambiguous timeout can still produce a payable invoice. Release only a definite refusal.
      if (appliedVoucher && duitkuRes.status < 500 && duitkuData.statusCode && duitkuData.statusCode !== '00'
          && !duitkuData.paymentUrl && !duitkuData.reference) {
        await fetch(SUPABASE_URL + '/rest/v1/subscription_orders?invoice_number=eq.' + merchantOrderId +
          '&voucher_state=eq.held&status=eq.pending', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY },
          body: JSON.stringify({ voucher_state: 'released', status: 'rejected' }),
        });
      }
      console.error('Duitku invoice refused', duitkuData.statusCode);
      return res.status(400).json({
        success: false,
        statusCode: duitkuData.statusCode || '99',
        message: duitkuData.statusMessage || 'Gagal memproses transaksi dengan gateway Duitku.',

      });
    }

    try {
      const referenceResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_duitku_order_reference`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          p_invoice_number: merchantOrderId,
          p_reference: duitkuData.reference || null,
          p_payment_url: duitkuData.paymentUrl || null,
        }),
      });
      if (!referenceResponse.ok) throw new Error('Cannot store payment reference');
    } catch (refErr) {
      console.warn('Non-fatal: failed to update order reference', refErr);
    }

    return res.status(200).json({
      success: true,
      statusCode: '00',
      merchantOrderId,
      reference: duitkuData.reference,
      paymentUrl: duitkuData.paymentUrl,
      environment,
      appliedVoucherCode: appliedVoucher?.voucherCode || null,
      discountAmount: appliedVoucher ? appliedVoucher.voucherDiscountAmount : 0,
      finalAmount: parsedAmount,
    });
  } catch (error) {
    console.error('Unexpected Duitku Handler Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan sistem internal saat memproses invoice pembayaran.',
    });
  }
}

/**
 * 3) Webhook Callback Handler (/api/duitku-callback)
 */
export async function handleDuitkuCallback(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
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

    const {
      merchantCode,
      amount,
      merchantOrderId,
      paymentCode,
      resultCode,
      reference,
      signature,
    } = body || {};

    if (!merchantCode || !amount || !merchantOrderId || !signature) {
      console.warn('Duitku callback missing required fields:', body);
      return res.status(400).send('Bad Parameter');
    }

    const config = await fetchDuitkuConfig();
    const activeCreds = resolveActiveDuitkuCredentials(config);
    const candidateKeys = activeCreds.apiKeys;
    if (candidateKeys.length === 0) {
      console.error('No Duitku API keys found for active environment to verify signature.');
      return res.status(500).send('API Key not configured');
    }

    if (
      activeCreds.merchantCode &&
      String(merchantCode).trim() !== String(activeCreds.merchantCode).trim()
    ) {
      console.error('Duitku callback merchantCode mismatch against active environment:', {
        environment: activeCreds.environment,
        expectedMerchantCode: activeCreds.merchantCode,
        receivedMerchantCode: merchantCode,
        merchantOrderId,
      });
      return res.status(400).send('Invalid Merchant Code');
    }

    let isSignatureValid = false;
    const stringToSign = `${merchantCode}${amount}${merchantOrderId}`;

    for (const key of candidateKeys) {
      const hmacSha256 = crypto.createHmac('sha256', key).update(stringToSign).digest('hex');
      if (timingSafeHexEqual(hmacSha256, signature)) {
        isSignatureValid = true;
        break;
      }

      const md5Hash = crypto
        .createHash('md5')
        .update(`${merchantCode}${amount}${merchantOrderId}${key}`)
        .digest('hex');
      if (timingSafeHexEqual(md5Hash, signature)) {
        isSignatureValid = true;
        break;
      }
    }

    if (!isSignatureValid) {
      console.error('Duitku callback signature mismatch:', {
        environment: activeCreds.environment,
        merchantCode,
        amount,
        merchantOrderId,
      });
      return res.status(400).send('Bad Signature');
    }

    console.info(
      `Duitku Webhook Verified (${activeCreds.environment}): Order ${merchantOrderId}, ResultCode ${resultCode}, Reference ${reference}`
    );

    if (resultCode === '00') {
      const paidAmount = Math.round(Number(amount));

      let orderData = null;
      try {
        const orderRes = await fetch(
          `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}&select=invoice_number,user_id,user_email,billing_cycle,total_amount,payment_method,status,voucher_code,original_amount,discount_amount,product_key`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
          }
        );
        if (orderRes.ok) {
          const rows = await orderRes.json();
          if (rows && rows.length > 0) {
            orderData = rows[0];
          }
        }
      } catch (errFetchOrder) {
        console.warn('Could not pre-fetch order details:', errFetchOrder);
      }

      // Idempotency short-circuit: never re-grant credits or overwrite balances on duplicate/replayed callbacks
      if (orderData && (orderData.status === 'paid' || orderData.status === 'verified')) {
        return res.status(200).json({
          status: 'SUCCESS',
          idempotent: true,
          message: 'Order already processed.',
          orderId: merchantOrderId,
        });
      }

      if (orderData?.total_amount && paidAmount < Math.round(Number(orderData.total_amount))) {
        console.error('Duitku callback paid amount below recorded order total:', {
          merchantOrderId,
          paidAmount,
          expectedAmount: orderData.total_amount,
        });
        return res.status(400).send('Amount Mismatch');
      }

      const isTopUp100 = String(merchantOrderId).startsWith('FIXPROM-TOPUP100-');
      const isTopUp300 = String(merchantOrderId).startsWith('FIXPROM-TOPUP300-');
      let alreadyActivated = false;

      const reserved = /^FIXPROM(?:-STUDIO|-TOPUP100|-TOPUP300)?-V-/.test(merchantOrderId);
      if (reserved) {
        if (!orderData?.voucher_code || paidAmount !== Number(orderData.total_amount)) {
          return res.status(503).send('Cannot verify reserved invoice');
        }
        const settled = await voucherRpc('settle_voucher_order', {
          p_invoice: merchantOrderId, p_amount: paidAmount, p_manual: false,
          p_reference: reference || null, p_method: paymentCode || 'duitku',
        });
        if (!settled?.ok) return res.status(503).send('Voucher settlement pending');
        if (settled.duplicate) return res.status(200).json({ status: 'SUCCESS', idempotent: true });
        if (settled.state === 'review') console.warn('Delayed payment requires voucher review', merchantOrderId);
        alreadyActivated = true;
      } else if (isTopUp100 || isTopUp300) {
        const topUpCredits = isTopUp300 ? 300 : 100;
        if (!orderData) {
          console.error('Top-Up callback rejected: order record not found for', merchantOrderId);
          return res.status(404).send('Order Not Found');
        }
        const expectedMin = orderData.total_amount
          ? Math.round(Number(orderData.total_amount))
          : isTopUp300 ? 65000 : 25000;
        if (paidAmount < expectedMin) {
          return res.status(400).send('TopUp Amount Mismatch');
        }
        let targetUserId = orderData?.user_id || null;
        if (!targetUserId && orderData?.user_email) {
          const profRes = await fetch(
            `${SUPABASE_URL}/rest/v1/profiles?email=eq.${encodeURIComponent(orderData.user_email)}&select=id`,
            { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
          );
          if (profRes.ok) {
            const profRows = await profRes.json();
            if (profRows?.[0]?.id) targetUserId = profRows[0].id;
          }
        }
        if (targetUserId) {
          // Atomic pending -> paid claim first so concurrent callbacks cannot double-grant Top-Up credits
          const claimRes = await fetch(
            `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}&status=eq.pending`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Prefer: 'return=representation',
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
              },
              body: JSON.stringify({ status: 'paid', duitku_reference: reference || null }),
            }
          );
          const claimedRows = claimRes.ok ? await claimRes.json().catch(() => []) : [];
          if (Array.isArray(claimedRows) && claimedRows.length > 0) {
            const grantRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/grant_user_credits`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
              },
              body: JSON.stringify({
                target_user_id: targetUserId,
                grant_amount: topUpCredits,
                reason: `Duitku Top-Up ${merchantOrderId} (+${topUpCredits} kredit)`,
              }),
            });
            alreadyActivated = grantRes.ok;
            if (!grantRes.ok) {
              // Roll back status to pending so Duitku retry can re-attempt credit grant cleanly
              await fetch(
                `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}`,
                {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    apikey: SUPABASE_KEY,
                    Authorization: `Bearer ${SUPABASE_KEY}`,
                  },
                  body: JSON.stringify({ status: 'pending' }),
                }
              ).catch(() => {});
            }
          } else {
            // Concurrent worker already transitioned order out of pending
            alreadyActivated = true;
          }
        }
      } else {
        const wasOrderPending = !orderData || orderData.status === 'pending';
        const activateRes = await fetch(
          `${SUPABASE_URL}/rest/v1/rpc/activate_subscription_from_payment`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
            body: JSON.stringify({
              p_invoice_number: merchantOrderId,
              p_duitku_reference: reference || null,
              p_amount: paidAmount,
              p_payment_code: paymentCode || 'duitku',
            }),
          }
        );

        const activateData = await activateRes.json().catch(() => null);
        alreadyActivated = Boolean(
          activateRes.ok && activateData && activateData.success !== false
        );
        const isStudioInvoice = String(merchantOrderId).startsWith('FIXPROM-STUDIO-');
        const wasNewlyActivated =
          wasOrderPending && !activateData?.already_activated && !activateData?.idempotent;
        if (alreadyActivated && isStudioInvoice && wasNewlyActivated && orderData?.user_id) {
          // activate_subscription_from_payment grants Pro baseline (350 monthly / 4200 yearly);
          // grant only the Studio delta (+650 monthly / +7800 yearly) so existing non-expiring Top-Up balance is preserved!
          const studioDeltaCredits = orderData?.billing_cycle === 'yearly' ? 7800 : 650;
          await fetch(
            `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(orderData.user_id)}`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
              },
              body: JSON.stringify({
                plan_tier: 'studio',
                monthly_credits_allowance: 1000,
                updated_at: new Date().toISOString(),
              }),
            }
          ).catch(() => {});
          await fetch(`${SUPABASE_URL}/rest/v1/rpc/grant_user_credits`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
            body: JSON.stringify({
              target_user_id: orderData.user_id,
              grant_amount: studioDeltaCredits,
              reason: `Alokasi kuota Studio Business ${merchantOrderId} (+${studioDeltaCredits} kredit tambahan di atas Pro)`,
            }),
          }).catch(() => {});
        }
        if (!alreadyActivated) {
          console.error(
            'Supabase activate_subscription_from_payment failed in Duitku callback:',
            activateRes.status,
            activateData
          );
        } else {
          console.info('Subscription activated via Duitku callback:', activateData);
        }
      }

      // Atomically redeem promo voucher quota ONLY after payment succeeds (idempotent per invoice).
      if (!reserved && alreadyActivated && orderData?.voucher_code) {
        try {
          await fetch(`${SUPABASE_URL}/rest/v1/rpc/redeem_promo_voucher`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
            body: JSON.stringify({
              p_voucher_code: orderData.voucher_code,
              p_invoice_number: merchantOrderId,
              p_user_id: orderData.user_id || null,
              p_user_email: orderData.user_email || '',
              p_product_key: orderData.product_key || (isTopUp300 ? 'topup_300' : isTopUp100 ? 'topup_100' : 'pro_monthly'),
              p_original_amount: Math.round(Number(orderData.original_amount || paidAmount)),
              p_discount_amount: Math.round(Number(orderData.discount_amount || 0)),
              p_final_amount: paidAmount,
            }),
          });
        } catch (voucherErr) {
          console.warn('Non-fatal: failed to record voucher redemption:', voucherErr);
        }
      }

      try {
        await sendAdminWhatsAppNotification({
          invoiceNumber: merchantOrderId,
          amount: Math.round(Number(amount)),
          paymentCode: paymentCode || orderData?.payment_method || 'Duitku',
          reference,
          orderData,
          alreadyActivated,
        });
      } catch (errWA) {
        console.error('Error invoking sendAdminWhatsAppNotification:', errWA);
      }

      if (!alreadyActivated) {
        return res.status(500).json({
          status: 'ERROR',
          message: 'Failed to activate subscription.',
          orderId: merchantOrderId,
        });
      }

      return res.status(200).json({
        status: 'SUCCESS',
        message: 'Payment verified and plan activated successfully.',
        orderId: merchantOrderId,
      });
    }

    return res.status(200).json({
      status: 'RECEIVED',
      message: `Transaction reported with resultCode: ${resultCode}`,
      orderId: merchantOrderId,
    });
  } catch (err) {
    console.error('Unhandled error in Duitku callback:', err);
    return res.status(500).send('Internal Server Error');
  }
}

export function resolveDuitkuScope(req) {
  const explicitScope = String(req.query?.scope || '').trim().toLowerCase();
  if (
    explicitScope === 'return' ||
    explicitScope === 'callback' ||
    explicitScope === 'create' ||
    explicitScope === 'promo-quote'
  ) {
    return explicitScope;
  }

  const urlStr = String(req.url || '');
  if (urlStr.includes('duitku-return') || urlStr.includes('status=duitku_return')) {
    return 'return';
  }
  if (urlStr.includes('duitku-callback')) {
    return 'callback';
  }
  if (urlStr.includes('duitku-create-invoice')) {
    return 'create';
  }

  if (req.method === 'GET') {
    return 'return';
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = Object.fromEntries(new URLSearchParams(body).entries());
    }
  }
  if (body && body.signature && body.merchantOrderId && body.merchantCode) {
    return 'callback';
  }

  return 'create';
}

export default async function handler(req, res) {
  const scope = resolveDuitkuScope(req);
  if (scope === 'promo-quote') {
    return handlePromoQuote(req, res);
  }
  if (scope === 'return') {
    return handleDuitkuReturn(req, res);
  }
  if (scope === 'callback') {
    return handleDuitkuCallback(req, res);
  }
  return handleDuitkuCreateInvoice(req, res);
}
