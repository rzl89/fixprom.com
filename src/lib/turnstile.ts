/**
 * Cloudflare Turnstile Configuration & Client Verification Helper
 * Protects forms against automated bot abuse and replay attacks.
 */

export const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAAGNQoml2zrkWwNjk';

export function isTurnstileEnabled(): boolean {
  return Boolean(String(import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim());
}

export interface VerifyTurnstileResult {
  success: boolean;
  message: string;
  turnstileProof?: string;
  errorCodes?: string[];
}

/**
 * Validates a client Turnstile response token against our backend siteverify endpoint.
 */
export async function verifyTurnstileToken(
  token: string,
  action = 'submit'
): Promise<VerifyTurnstileResult> {
  if (!token) {
    return {
      success: false,
      message: 'Verifikasi keamanan Turnstile diperlukan.',
    };
  }

  try {
    const res = await fetch('/api/verify-turnstile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, action }),
    });

    const data = await res.json();
    return {
      success: Boolean(data?.success),
      message: data?.message || (data?.success ? 'Verifikasi sukses' : 'Verifikasi bot gagal'),
      turnstileProof: typeof data?.turnstileProof === 'string' ? data.turnstileProof : undefined,
      errorCodes: data?.errorCodes,
    };
  } catch (err: unknown) {
    console.warn('Network error during Turnstile verification:', err);
    if (import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV_TURNSTILE_BYPASS === 'true') {
      return { success: true, message: 'Dev bypass' };
    }
    return {
      success: false,
      message: 'Koneksi verifikasi keamanan gagal. Silakan coba sesaat lagi.',
    };
  }
}
