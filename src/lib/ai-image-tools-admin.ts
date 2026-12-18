import type { NanoBananaPromptBlocks } from './nano-banana/prompt-overrides.mjs';

export type AiImageToolStatus = 'active' | 'inactive' | 'trash' | 'permanently_deleted';
export type AiImagePromptBlocks = NanoBananaPromptBlocks;
export type AiImagePromptOverrides = Record<string, AiImagePromptBlocks>;

export interface AiImageAdminTool {
  tool_id: string;
  tool_type?: string;
  status: AiImageToolStatus;
  is_protected?: boolean;
}

export interface AiImageAdminFailure {
  toolId?: string;
  message?: string;
}

export interface AiImageAdminActionResult {
  tool?: {
    status?: string;
    deletedPromptCopyRows?: number;
  };
  updated?: Array<{
    tool_id?: string;
    status?: string;
    deletedPromptCopyRows?: number;
  }>;
  failed?: AiImageAdminFailure[];
}

export interface AdminActionFeedback {
  type: 'success' | 'warning' | 'error';
  title: string;
  message: string;
}

/** Legacy Trash rows are treated as inactive because Trash is no longer offered in the panel. */
export function isAiImageToolInactive(status: AiImageToolStatus): boolean {
  return status === 'inactive' || status === 'trash';
}

/**
 * Super Admin can permanently delete any existing, unprotected tool directly from its current
 * status. No soft-delete or Trash step is required. Regular Admins only manage visibility.
 */
export function canPermanentlyDeleteAiImageTool(
  tool: Pick<AiImageAdminTool, 'status' | 'is_protected'>,
  isSuperAdmin: boolean
): boolean {
  return Boolean(isSuperAdmin && tool.status !== 'permanently_deleted' && !tool.is_protected);
}

/**
 * Default prompts can only be edited by a verified Super Admin and only while the Nano Banana
 * tool is active. Studio prompts are assembled from their own preset engines and are out of scope.
 */
export function canEditAiImagePrompt(
  tool: Pick<AiImageAdminTool, 'status' | 'tool_type'>,
  isSuperAdmin: boolean
): boolean {
  return Boolean(isSuperAdmin && tool.status === 'active' && tool.tool_type === 'nano_banana');
}

/**
 * Splits a mixed selection into the exact subset each bulk action may touch.
 * Activation only affects inactive tools. Permanent deletion applies to every selected eligible
 * tool regardless of whether it is active, inactive, or a legacy Trash row.
 */
export function getAiImageBulkTargets<T extends AiImageAdminTool>(selected: T[], isSuperAdmin: boolean) {
  const ids = (items: T[]) => items.map((item) => item.tool_id);
  return {
    deactivate: ids(selected.filter((item) => item.status === 'active')),
    activate: ids(selected.filter((item) => isAiImageToolInactive(item.status))),
    permanentDelete: ids(selected.filter((item) => canPermanentlyDeleteAiImageTool(item, isSuperAdmin))),
  };
}

function firstFailureReason(result: AiImageAdminActionResult): string {
  const raw = String(result.failed?.[0]?.message || '').trim();
  if (!raw) return 'Tidak ada tool yang berhasil diproses.';
  return raw.length > 180 ? raw.slice(0, 177) + '...' : raw;
}

function promptCopyCount(rows: AiImageAdminActionResult['updated']): number {
  return (rows || []).reduce((total, item) => total + Math.max(0, Number(item?.deletedPromptCopyRows) || 0), 0);
}

function statusSuccessCopy(status: string): Pick<AdminActionFeedback, 'title' | 'message'> {
  if (status === 'inactive') {
    return { title: 'Tool Dinonaktifkan', message: 'Tool disembunyikan dari katalog publik dan masih dapat diaktifkan kembali.' };
  }
  if (status === 'active') {
    return { title: 'Tool Diaktifkan', message: 'Tool aktif kembali dan tampil di katalog publik.' };
  }
  return { title: 'Perubahan Tersimpan', message: 'Status katalog AI Image Tools berhasil diperbarui.' };
}

/**
 * Converts an API result into honest feedback. In particular, a bulk operation where every
 * item failed is an error, never a partial success with "0 berhasil".
 */
export function summarizeAiImageAction(action: string, result: AiImageAdminActionResult): AdminActionFeedback {
  const isPermanentDelete = action.endsWith('permanent_delete');
  const isBulk = action.includes('_bulk_');

  if (!isBulk) {
    if (isPermanentDelete) {
      const copies = Math.max(0, Number(result.tool?.deletedPromptCopyRows) || 0);
      return {
        type: 'success',
        title: 'Tool Dihapus Permanen',
        message: `${copies} catatan Copy Prompt dihapus. Audit, transaksi kredit, dan aset gambar tetap tersimpan.`,
      };
    }
    return { type: 'success', ...statusSuccessCopy(String(result.tool?.status || '')) };
  }

  const updated = Array.isArray(result.updated) ? result.updated : [];
  const failed = Array.isArray(result.failed) ? result.failed : [];
  const updatedCount = updated.length;
  const failedCount = failed.length;
  const copies = promptCopyCount(updated);
  const reason = firstFailureReason(result);

  if (isPermanentDelete) {
    if (updatedCount === 0) {
      return {
        type: 'error',
        title: 'Penghapusan Permanen Gagal',
        message: failedCount > 1 ? `${failedCount} tool gagal dihapus. ${reason}` : reason,
      };
    }
    if (failedCount > 0) {
      return {
        type: 'warning',
        title: 'Penghapusan Permanen Sebagian Berhasil',
        message: `${updatedCount} tool dihapus permanen (${copies} catatan Copy Prompt), ${failedCount} gagal. ${reason}`,
      };
    }
    return {
      type: 'success',
      title: 'Tool Dihapus Permanen',
      message: `${updatedCount} tool dihapus permanen. ${copies} catatan Copy Prompt dibersihkan; audit dan transaksi kredit tetap tersimpan.`,
    };
  }

  const targetStatus = String(updated[0]?.status || '');
  if (updatedCount === 0) {
    return {
      type: 'error',
      title: 'Aksi Gagal',
      message: failedCount > 1 ? `${failedCount} tool gagal diproses. ${reason}` : reason,
    };
  }
  if (failedCount > 0) {
    return {
      type: 'warning',
      title: 'Perubahan Sebagian Berhasil',
      message: `${updatedCount} tool berhasil diperbarui, ${failedCount} gagal. ${reason}`,
    };
  }
  const copy = statusSuccessCopy(targetStatus);
  return {
    type: 'success',
    title: copy.title,
    message: `${updatedCount} tool berhasil diperbarui. ${copy.message}`,
  };
}
