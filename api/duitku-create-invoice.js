/**
 * Serverless Duitku Invoice Creation Endpoint — Fixprom
 * Handles secure communication with Duitku POP API (Sandbox & Production).
 * Documentation source: Context 7 (/websites/duitku_api_id)
 */

import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import crypto from 'crypto';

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

async function fetchPricingConfig() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_settings?key=eq.pricing_config&select=value`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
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
    console.warn('Failed to fetch pricing_config from Supabase:', err);
  }
  return {
    proPriceMonthly: DEFAULT_PRO_MONTHLY,
    proPriceYearly: DEFAULT_PRO_YEARLY,
    studioPriceMonthly: DEFAULT_STUDIO_MONTHLY,
    studioPriceYearly: DEFAULT_STUDIO_YEARLY,
  };
}

export default async function handler(req, res) {
  // Restricted CORS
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

    // Server-side official pricing enforcement (never trust client-supplied amount)
    const activeTopUpKey = OFFICIAL_TOPUP_PRICES[topUpPackageId]
      ? topUpPackageId
      : OFFICIAL_TOPUP_PRICES[planTier]
        ? planTier
        : '';
    const pricingConfig = await fetchPricingConfig();
    const isStudioPlan = planTier === 'studio';
    const officialAmount = activeTopUpKey
      ? OFFICIAL_TOPUP_PRICES[activeTopUpKey].price
      : isStudioPlan
        ? billingCycle === 'yearly'
          ? pricingConfig.studioPriceYearly
          : pricingConfig.studioPriceMonthly
        : billingCycle === 'yearly'
          ? pricingConfig.proPriceYearly
          : pricingConfig.proPriceMonthly;

    if (amount !== undefined && amount !== null && Math.round(Number(amount)) !== officialAmount) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_AMOUNT',
        message: `Nominal pembayaran tidak sesuai dengan harga resmi server (Rp ${officialAmount.toLocaleString('id-ID')}). Silakan muat ulang halaman.`,
      });
    }
    const parsedAmount = officialAmount;

    // Load configuration
    const config = (await fetchDuitkuConfig()) || {};

    // Check if Duitku gateway is disabled by admin
    if (config.isEnabled === false) {
      return res.status(403).json({
        success: false,
        message: 'Metode pembayaran otomatis Duitku sedang dinonaktifkan oleh administrator. Silakan gunakan opsi transfer manual.',
      });
    }

    const environment = config.environment === 'production' ? 'production' : 'sandbox';
    let merchantCode = '';
    let apiKey = '';

    if (environment === 'production') {
      merchantCode = config.prodMerchantCode || config.merchantCode || process.env.DUITKU_MERCHANT_CODE || '';
      apiKey = config.prodApiKey || config.apiKey || process.env.DUITKU_API_KEY || '';
    } else {
      merchantCode =
        config.sandboxMerchantCode ||
        config.merchantCode ||
        process.env.DUITKU_SANDBOX_MERCHANT_CODE ||
        process.env.DUITKU_MERCHANT_CODE ||
        '';
      apiKey =
        config.sandboxApiKey ||
        config.apiKey ||
        process.env.DUITKU_SANDBOX_API_KEY ||
        process.env.DUITKU_API_KEY ||
        '';
    }

    if (!merchantCode || !apiKey) {
      return res.status(400).json({
        success: false,
        message:
          'Kredensial Duitku (Merchant Code / API Key) belum diisi di Panel Admin. Silakan lengkapi pengaturan atau gunakan opsi transfer manual.',
      });
    }

    // Determine Base URL
    const duitkuUrl =
      environment === 'production'
        ? 'https://api-prod.duitku.com/api/merchant/createInvoice'
        : 'https://api-sandbox.duitku.com/api/merchant/createInvoice';

    // Unique Merchant Order ID (encodes TOPUP or STUDIO tier)
    const orderPrefix = activeTopUpKey === 'topup_100'
      ? 'FIXPROM-TOPUP100'
      : activeTopUpKey === 'topup_300'
        ? 'FIXPROM-TOPUP300'
        : isStudioPlan
          ? 'FIXPROM-STUDIO'
          : 'FIXPROM';
    const merchantOrderId = `${orderPrefix}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Record pending order in Supabase
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_duitku_order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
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

    // 2. Generate Duitku Signature
    // Context 7 Spec: SHA256(merchantCode + timestamp + apiKey)
    const timestamp = Date.now().toString();
    const stringToSign = `${merchantCode}${timestamp}${apiKey}`;
    const signature = crypto.createHash('sha256').update(stringToSign).digest('hex');

    const durationLabel = billingCycle === 'yearly' ? '1 Tahun' : '1 Bulan';
    const productTitle = activeTopUpKey
      ? OFFICIAL_TOPUP_PRICES[activeTopUpKey].title
      : isStudioPlan
        ? `Fixprom Studio Business (${durationLabel})`
        : `Fixprom Creator Pro (${durationLabel})`;

    const callbackUrl = 'https://www.fixprom.com/api/duitku-callback';
    const returnUrl = `https://www.fixprom.com/api/duitku-return?status=duitku_return&orderId=${merchantOrderId}`;

    const expiryPeriod = Number(config.expiryPeriod) > 0 ? Number(config.expiryPeriod) : 1440; // 24 hours in minutes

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

    // 3. Send request to Duitku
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
      console.error('Duitku API Error Response:', duitkuData);
      return res.status(400).json({
        success: false,
        statusCode: duitkuData.statusCode || '99',
        message: duitkuData.statusMessage || 'Gagal memproses transaksi dengan gateway Duitku.',
        details: duitkuData,
      });
    }

    // 4. Update order with payment reference & paymentUrl
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_duitku_order_reference`, {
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
    });
  } catch (error) {
    console.error('Unexpected Duitku Handler Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan sistem internal saat memproses invoice pembayaran.',
      error: error.message,
    });
  }
}
