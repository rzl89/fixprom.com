import { supabase } from '@/lib/supabase';

export type AiImageToolPromptCopyResult = {
  alreadyCopied: boolean;
  charged: number;
  balance: number;
};

export class AiImageToolPromptCopyError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AiImageToolPromptCopyError';
    this.code = code;
  }
}

/**
 * Claims the one-time prompt-copy entitlement on the server, then copies the
 * ready-to-paste prompt. The database primary key makes the first-use charge
 * idempotent per authenticated user and tool.
 */
export async function copyAiImageToolPromptOnce(
  toolId: string,
  toolName: string,
  prompt: string
): Promise<AiImageToolPromptCopyResult> {
  if (!toolId.trim() || !toolName.trim() || !prompt.trim()) {
    throw new AiImageToolPromptCopyError('INVALID_PROMPT', 'Prompt untuk tool ini belum tersedia.');
  }

  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    throw new AiImageToolPromptCopyError(
      'CLIPBOARD_UNAVAILABLE',
      'Browser tidak mengizinkan akses clipboard. Aktifkan izin clipboard atau gunakan preview prompt.'
    );
  }

  const { data, error } = await supabase.rpc('claim_ai_image_tool_prompt_copy', {
    p_tool_id: toolId,
    p_tool_name: toolName,
  });

  if (error) {
    throw new AiImageToolPromptCopyError(
      'COPY_CLAIM_FAILED',
      error.message || 'Tidak dapat memverifikasi penggunaan kredit untuk prompt ini.'
    );
  }

  if (!data?.success) {
    const code = String(data?.error || 'COPY_CLAIM_FAILED');
    const messages: Record<string, string> = {
      UNAUTHENTICATED: 'Silakan login terlebih dahulu untuk menyalin prompt.',
      INSUFFICIENT_CREDITS: 'Kredit tidak mencukupi. Diperlukan 1 kredit untuk copy prompt pertama kali.',
      USER_NOT_FOUND: 'Profil akun tidak ditemukan. Muat ulang halaman atau login kembali.',
      INVALID_TOOL: 'Identitas tool tidak valid.',
    };
    throw new AiImageToolPromptCopyError(code, messages[code] || 'Prompt belum dapat disalin.');
  }

  // Claim/charge is completed before the clipboard action to avoid granting
  // a free copy when two browser tabs attempt the first copy simultaneously.
  await navigator.clipboard.writeText(prompt);

  return {
    alreadyCopied: data.already_copied === true,
    charged: Number(data.charged) || 0,
    balance: Number(data.balance) || 0,
  };
}
