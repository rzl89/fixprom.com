export type AiImageToolStatus = 'active' | 'inactive' | 'trash' | 'permanently_deleted';

export interface AiImageAdminTool {
  tool_id: string;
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

/**
 * Permanent deletion is a Trash-only action for verified Super Admins.
 * Regular Admins and protected system studios can only be restored from Trash.
 */
export function canPermanentlyDeleteAiImageTool(
  tool: Pick<AiImageAdminTool, 'status' | 'is_protected'>,
  isSuperAdmin: boolean
): boolean {
  return Boolean(isSuperAdmin && tool.status === 'trash' && !tool.is_protected);
}

/**
 * Splits a mixed selection into the exact subset each bulk action is allowed to touch.
 * Bulk permanent deletion never includes active, inactive, or protected tools.
 */
export function getAiImageBulkTargets<T extends AiImageAdminTool>(selected: T[], isSuperAdmin: boolean) {
  const ids = (items: T[]) => items.map((item) => item.tool_id);
  return {
    deactivate: ids(selected.filter((item) => item.status === 'active')),
    activate: ids(selected.filter((item) => item.status === 'inactive')),
    trash: ids(selected.filter((item) => item.status === 'active' || item.status === 'inactive')),
    restore: ids(selected.filter((item) => item.status === 'trash')),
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
  if (status === 'trash') {
    return { title: 'Tool Dipindahkan ke Trash', message: 'Tool tidak tampil di katalog publik dan masih dapat dipulihkan dari tab Trash.' };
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
  const isRestore = action.endsWith('restore');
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
    if (isRestore) {
      return { type: 'success', title: 'Tool Dipulihkan', message: 'Tool kembali aktif dan tampil di katalog publik.' };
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
  if (isRestore) {
    return { type: 'success', title: 'Tool Dipulihkan', message: `${updatedCount} tool kembali aktif dan tampil di katalog publik.` };
  }
  const copy = statusSuccessCopy(targetStatus);
  return {
    type: 'success',
    title: copy.title,
    message: `${updatedCount} tool berhasil diperbarui. ${copy.message}`,
  };
}
