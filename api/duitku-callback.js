/**
 * Serverless Duitku Webhook Callback Handler — Fixprom
 * Receives payment status from Duitku server, verifies HMAC-SHA256 signature,
 * and automatically upgrades the customer's subscription to Pro.
 * Documentation source: Context 7 (/websites/duitku_api_id)
 */

import crypto from 'crypto';

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a.trim().toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.trim().toLowerCase(), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

async function fetchDuitkuApiKeys() {
  const keys = new Set();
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
        const val = rows[0].value;
        if (val.apiKey) keys.add(val.apiKey.trim());
        if (val.sandboxApiKey) keys.add(val.sandboxApiKey.trim());
        if (val.prodApiKey) keys.add(val.prodApiKey.trim());
      }
    }
  } catch (err) {
    console.error('Failed to query duitku_config in webhook:', err);
  }

  // Also include environment variable fallbacks
  if (process.env.DUITKU_API_KEY) keys.add(process.env.DUITKU_API_KEY.trim());
  if (process.env.DUITKU_SANDBOX_API_KEY) keys.add(process.env.DUITKU_SANDBOX_API_KEY.trim());

  return Array.from(keys).filter(Boolean);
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

  if (n8nWebhookUrl && n8nWebhookSecret) {
    try {
      const n8nRes = await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [n8nHeaderName]: n8nWebhookSecret,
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

  // Format currency
  const formattedAmount = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

  const customerEmail = orderData?.user_email || 'Klien Fixprom';
  const billingCycle = orderData?.billing_cycle === 'yearly' ? 'Tahunan (1 Tahun)' : 'Bulanan (1 Bulan)';
  const dateStr = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });

  const message = `🔔 *NOTIFIKASI TRANSAKSI SUKSES — FIXPROM* 🔔\n\n` +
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
    console.info(`[WA Notification] Webhook n8n (N8N_PAYMENT_WEBHOOK_URL/N8N_PAYMENT_WEBHOOK_SECRET) atau Fonnte belum dikonfigurasi untuk ${targetPhone}.`);
    return { success: false, reason: 'NO_NOTIFICATION_PROVIDER' };
  }

  try {
    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        'Authorization': fonnteToken.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        target: targetPhone,
        message: message,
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

export default async function handler(req, res) {
  // CORS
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
    // Duitku sends application/x-www-form-urlencoded or application/json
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

    // Retrieve possible API keys to validate against
    const candidateKeys = await fetchDuitkuApiKeys();

    if (candidateKeys.length === 0) {
      console.error('No Duitku API keys found to verify signature.');
      return res.status(500).send('API Key not configured');
    }

    // Check signature against candidates
    let isSignatureValid = false;
    const stringToSign = `${merchantCode}${amount}${merchantOrderId}`;

    for (const key of candidateKeys) {
      // 1. HMAC-SHA256 (Duitku standard)
      const hmacSha256 = crypto.createHmac('sha256', key).update(stringToSign).digest('hex');
      if (timingSafeHexEqual(hmacSha256, signature)) {
        isSignatureValid = true;
        break;
      }

      // 2. MD5 fallback (Older Duitku projects)
      const md5Hash = crypto.createHash('md5').update(`${merchantCode}${amount}${merchantOrderId}${key}`).digest('hex');
      if (timingSafeHexEqual(md5Hash, signature)) {
        isSignatureValid = true;
        break;
      }
    }

    if (!isSignatureValid) {
      console.error('Duitku callback signature mismatch:', {
        merchantCode,
        amount,
        merchantOrderId,
        receivedSignature: signature,
      });
      return res.status(400).send('Bad Signature');
    }

    console.info(`Duitku Webhook Verified: Order ${merchantOrderId}, ResultCode ${resultCode}, Reference ${reference}`);

    // If payment successful (resultCode '00')
    if (resultCode === '00') {
      const paidAmount = Math.round(Number(amount));

      // Pre-fetch recorded order details to validate amount & user identity
      let orderData = null;
      try {
        const orderRes = await fetch(
          `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}&select=invoice_number,user_id,user_email,billing_cycle,total_amount,payment_method,status`,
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

      if (isTopUp100 || isTopUp300) {
        const topUpCredits = isTopUp300 ? 300 : 100;
        const expectedMin = isTopUp300 ? 65000 : 25000;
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
        if (targetUserId && orderData?.status !== 'paid') {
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
          await fetch(
            `${SUPABASE_URL}/rest/v1/subscription_orders?invoice_number=eq.${encodeURIComponent(merchantOrderId)}`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
              },
              body: JSON.stringify({ status: 'paid', duitku_reference: reference || null }),
            }
          ).catch(() => {});
        } else if (orderData?.status === 'paid') {
          alreadyActivated = true;
        }
      } else {
        const activateRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/activate_subscription_from_payment`, {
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
        });

        const activateData = await activateRes.json().catch(() => null);
        alreadyActivated = Boolean(activateRes.ok && activateData && activateData.success !== false);
        const isStudioInvoice = String(merchantOrderId).startsWith('FIXPROM-STUDIO-');
        if (alreadyActivated && isStudioInvoice && orderData?.user_id) {
          const studioCredits = orderData?.billing_cycle === 'yearly' ? 12000 : 1000;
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
                credits_balance: studioCredits,
                monthly_credits_allowance: 1000,
                updated_at: new Date().toISOString(),
              }),
            }
          ).catch(() => {});
        }
        if (!alreadyActivated) {
          console.error('Supabase activate_subscription_from_payment failed in Duitku callback:', activateRes.status, activateData);
        } else {
          console.info('Subscription activated via Duitku callback:', activateData);
        }
      }

      // Send automated WhatsApp notification to admin (085217975733) via n8n/Evolution API
      let waResult = { success: false };
      try {
        waResult = await sendAdminWhatsAppNotification({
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

      if (!alreadyActivated && waResult?.provider !== 'n8n') {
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

    // Non-success results (e.g. 01 = Failed / Expired)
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
