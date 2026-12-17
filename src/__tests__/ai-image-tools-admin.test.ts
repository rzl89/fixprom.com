import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  canPermanentlyDeleteAiImageTool,
  getAiImageBulkTargets,
  isAiImageToolInactive,
  summarizeAiImageAction,
  type AiImageAdminTool,
} from '../lib/ai-image-tools-admin';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8');
const tool = (tool_id: string, status: AiImageAdminTool['status'], is_protected = false): AiImageAdminTool => ({
  tool_id,
  status,
  is_protected,
});

describe('AI Image Tools direct permanent deletion policy', () => {
  it('allows a verified Super Admin to permanently delete any existing unprotected tool without a Trash step', () => {
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'active'), true)).toBe(true);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'inactive'), true)).toBe(true);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'trash'), true)).toBe(true);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'permanently_deleted'), true)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('studio', 'active', true), true)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('studio', 'trash', true), true)).toBe(false);
  });

  it('does not expose permanent deletion to regular Admins', () => {
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'active'), false)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'inactive'), false)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'trash'), false)).toBe(false);
  });

  it('treats legacy Trash rows as inactive and offers no soft-delete, restore, or trash bulk targets', () => {
    expect(isAiImageToolInactive('inactive')).toBe(true);
    expect(isAiImageToolInactive('trash')).toBe(true);
    expect(isAiImageToolInactive('active')).toBe(false);
    expect(isAiImageToolInactive('permanently_deleted')).toBe(false);

    const selection = [
      tool('active-a', 'active'),
      tool('active-b', 'active'),
      tool('inactive-a', 'inactive'),
      tool('legacy-trash', 'trash'),
      tool('studio-trash', 'trash', true),
      tool('deleted-a', 'permanently_deleted'),
    ];
    const adminTargets = getAiImageBulkTargets(selection, false);
    expect(adminTargets).toEqual({
      deactivate: ['active-a', 'active-b'],
      activate: ['inactive-a', 'legacy-trash', 'studio-trash'],
      permanentDelete: [],
    });
    expect('trash' in adminTargets).toBe(false);
    expect('restore' in adminTargets).toBe(false);

    const superAdminTargets = getAiImageBulkTargets(selection, true);
    expect(superAdminTargets.permanentDelete).toEqual(['active-a', 'active-b', 'inactive-a', 'legacy-trash']);
  });
});

describe('AI Image Tools action feedback', () => {
  it('reports a single permanent deletion with its actual prompt-copy cleanup count', () => {
    expect(summarizeAiImageAction('ai_image_tools_permanent_delete', { tool: { status: 'permanently_deleted', deletedPromptCopyRows: 2 } }))
      .toEqual({
        type: 'success',
        title: 'Tool Dihapus Permanen',
        message: '2 catatan Copy Prompt dihapus. Audit, transaksi kredit, dan aset gambar tetap tersimpan.',
      });
  });

  it('sums prompt-copy cleanup across every tool in a successful bulk permanent deletion', () => {
    const feedback = summarizeAiImageAction('ai_image_tools_bulk_permanent_delete', {
      updated: [
        { tool_id: 'a', status: 'permanently_deleted', deletedPromptCopyRows: 1 },
        { tool_id: 'b', status: 'permanently_deleted', deletedPromptCopyRows: 3 },
      ],
      failed: [],
    });
    expect(feedback.type).toBe('success');
    expect(feedback.title).toBe('Tool Dihapus Permanen');
    expect(feedback.message).toContain('2 tool dihapus permanen');
    expect(feedback.message).toContain('4 catatan Copy Prompt');
  });

  it('reports partial bulk permanent deletion as a warning with success and failure counts', () => {
    const feedback = summarizeAiImageAction('ai_image_tools_bulk_permanent_delete', {
      updated: [{ tool_id: 'a', status: 'permanently_deleted', deletedPromptCopyRows: 2 }],
      failed: [{ toolId: 'studio', message: 'Studio sistem utama dilindungi dari penghapusan permanen.' }],
    });
    expect(feedback.type).toBe('warning');
    expect(feedback.title).toContain('Sebagian');
    expect(feedback.message).toContain('1 tool dihapus permanen (2 catatan Copy Prompt)');
    expect(feedback.message).toContain('1 gagal');
  });

  it('never labels an all-failed bulk operation as a success or partial success', () => {
    const feedback = summarizeAiImageAction('ai_image_tools_bulk_permanent_delete', {
      updated: [],
      failed: [
        { toolId: 'a', message: 'Penghapusan permanen gagal karena layanan database sementara tidak tersedia.' },
        { toolId: 'b', message: 'Penghapusan permanen gagal karena layanan database sementara tidak tersedia.' },
      ],
    });
    expect(feedback.type).toBe('error');
    expect(feedback.title).toBe('Penghapusan Permanen Gagal');
    expect(feedback.message).toContain('2 tool gagal dihapus');
    expect(feedback.message).not.toContain('0 berhasil');
  });

  it('keeps visibility feedback clear and distinguishes successful, partial, and failed status changes', () => {
    expect(summarizeAiImageAction('ai_image_tools_change_status', { tool: { status: 'inactive' } })).toMatchObject({
      type: 'success',
      title: 'Tool Dinonaktifkan',
    });
    expect(summarizeAiImageAction('ai_image_tools_change_status', { tool: { status: 'active' } })).toMatchObject({
      type: 'success',
      title: 'Tool Diaktifkan',
    });
    expect(summarizeAiImageAction('ai_image_tools_bulk_change_status', {
      updated: [{ tool_id: 'a', status: 'inactive' }],
      failed: [],
    })).toMatchObject({ type: 'success', title: 'Tool Dinonaktifkan' });
    expect(summarizeAiImageAction('ai_image_tools_bulk_change_status', {
      updated: [{ tool_id: 'a', status: 'inactive' }],
      failed: [{ toolId: 'b', message: 'Status tool berubah di sesi lain.' }],
    })).toMatchObject({ type: 'warning', title: 'Perubahan Sebagian Berhasil' });
    expect(summarizeAiImageAction('ai_image_tools_bulk_change_status', {
      updated: [],
      failed: [{ toolId: 'b', message: 'Status tool berubah di sesi lain.' }],
    })).toMatchObject({ type: 'error', title: 'Aksi Gagal', message: 'Status tool berubah di sesi lain.' });
  });
});

describe('AI Image Tools permanent delete uses existing REST tables, not an unapplied RPC', () => {
  const api = read('api/admin-users.js').replace(/\r\n/g, '\n');
  const component = read('src/components/admin/AiImageToolsManager.tsx');

  it('does not depend on a private schema or custom RPC and allows permanent deletion from any live status', () => {
    expect(api).not.toContain(".schema('private')");
    expect(api).not.toContain("supabase.rpc('admin_permanently_delete_ai_image_tool'");
    expect(api).toContain("if (!['active', 'inactive', 'trash'].includes(tool.status))");
    expect(api).not.toContain('Pindahkan tool ke Trash sebelum menghapus permanen.');
    expect(fs.existsSync(path.resolve(process.cwd(), 'supabase/migrations/20261217180000_ai_image_tools_delete_rpc.sql'))).toBe(false);
  });

  it('performs cleanup through existing public tables with the service-role client', () => {
    expect(api).toContain("const AI_IMAGE_PROMPT_COPIES_TABLE = 'ai_image_tool_prompt_copies';");
    expect(api).toContain('.from(AI_IMAGE_PROMPT_COPIES_TABLE)');
    expect(api).toContain(".delete()\n    .eq('tool_id', tool.tool_id)\n    .select('tool_id')");
    expect(api).toContain("status: 'permanently_deleted'");
    expect(api).toContain(".neq('status', 'permanently_deleted')\n    .eq('is_protected', false)");
    expect(api).toContain('.from(AI_IMAGE_AUDIT_TABLE).insert({');
    expect(api).not.toMatch(/\.from\(AI_IMAGE_PROMPT_COPIES_TABLE\)[\s\S]{0,200}\.delete\(\)[\s\S]{0,150}\.eq\('user_id'/);
  });

  it('logs the failing database stage and returns a clear message without leaking schema internals', () => {
    expect(api).toContain("console.error('[admin-users API] Permanent delete failed at ' + stage + ':', error?.code || 'unknown_error')");
    expect(api).toContain("'Penghapusan permanen gagal karena layanan database sementara tidak tersedia. Silakan coba lagi.'");
    expect(api).not.toContain('Invalid schema: private');
  });

  it('removes every soft-delete, Trash, and restore choice from the admin manager', () => {
    expect(component).toContain('canPermanentlyDeleteAiImageTool(tool, isSuperAdmin)');
    expect(component).toContain('getAiImageBulkTargets(selectedVisible, isSuperAdmin)');
    expect(component).not.toContain("id: 'trash'");
    expect(component).not.toContain('moveToTrash');
    expect(component).not.toContain('Pindahkan ke Trash');
    expect(component).not.toContain('Pulihkan (');
    expect(component).not.toContain('ACTION_DANGER');
    expect(component).not.toContain("isSuperAdmin ? 'Hapus permanen' : 'Hapus'");
    expect(component).not.toContain('Sebagian perubahan berhasil');
    expect(component).toContain('Hapus permanen');
    expect(component).toContain('summarizeAiImageAction(action, result as AiImageAdminActionResult)');
  });
});
