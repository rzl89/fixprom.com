import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  canPermanentlyDeleteAiImageTool,
  getAiImageBulkTargets,
  summarizeAiImageAction,
  type AiImageAdminTool,
} from '../lib/ai-image-tools-admin';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8');
const tool = (tool_id: string, status: AiImageAdminTool['status'], is_protected = false): AiImageAdminTool => ({
  tool_id,
  status,
  is_protected,
});

describe('AI Image Tools deletion policy', () => {
  it('allows permanent deletion only for a verified Super Admin and only after the tool is in Trash', () => {
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'trash'), true)).toBe(true);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'trash'), false)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'active'), true)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'inactive'), true)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('a', 'permanently_deleted'), true)).toBe(false);
    expect(canPermanentlyDeleteAiImageTool(tool('studio', 'trash', true), true)).toBe(false);
  });

  it('splits a mixed selection so each bulk action only touches tools in a valid status', () => {
    const selection = [
      tool('active-a', 'active'),
      tool('active-b', 'active'),
      tool('inactive-a', 'inactive'),
      tool('trash-a', 'trash'),
      tool('studio-trash', 'trash', true),
      tool('deleted-a', 'permanently_deleted'),
    ];

    const adminTargets = getAiImageBulkTargets(selection, false);
    expect(adminTargets).toEqual({
      deactivate: ['active-a', 'active-b'],
      activate: ['inactive-a'],
      trash: ['active-a', 'active-b', 'inactive-a'],
      restore: ['trash-a', 'studio-trash'],
      permanentDelete: [],
    });

    const superAdminTargets = getAiImageBulkTargets(selection, true);
    expect(superAdminTargets.permanentDelete).toEqual(['trash-a']);
    expect(superAdminTargets.trash).toEqual(['active-a', 'active-b', 'inactive-a']);
    expect(superAdminTargets.restore).toEqual(['trash-a', 'studio-trash']);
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
        { toolId: 'a', message: 'Pindahkan tool ke Trash sebelum menghapus permanen.' },
        { toolId: 'b', message: 'Pindahkan tool ke Trash sebelum menghapus permanen.' },
      ],
    });
    expect(feedback.type).toBe('error');
    expect(feedback.title).toBe('Penghapusan Permanen Gagal');
    expect(feedback.message).toContain('2 tool gagal dihapus');
    expect(feedback.message).not.toContain('0 berhasil');
  });

  it('uses clear soft-delete copy and distinguishes successful, partial, and failed status changes', () => {
    expect(summarizeAiImageAction('ai_image_tools_change_status', { tool: { status: 'trash' } })).toMatchObject({
      type: 'success',
      title: 'Tool Dipindahkan ke Trash',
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

describe('AI Image Tools permanent delete transport and database contract', () => {
  const api = read('api/admin-users.js');
  const migration = read('supabase/migrations/20261217180000_ai_image_tools_delete_rpc.sql');
  const component = read('src/components/admin/AiImageToolsManager.tsx');

  it('calls the PostgREST-exposed public RPC instead of the unreachable private schema', () => {
    expect(api).not.toContain(".schema('private')");
    expect(api).toContain("supabase.rpc('admin_permanently_delete_ai_image_tool'");
    expect(api).toContain("if (tool.status !== 'trash')");
    expect(migration).toContain('create or replace function public.admin_permanently_delete_ai_image_tool(');
    expect(migration).toContain('select private.admin_permanently_delete_ai_image_tool(');
  });

  it('locks the public wrapper to service_role only', () => {
    expect(migration).toContain('revoke all on function public.admin_permanently_delete_ai_image_tool(text, uuid, text, text) from public, anon, authenticated;');
    expect(migration).toContain('grant execute on function public.admin_permanently_delete_ai_image_tool(text, uuid, text, text) to service_role;');
    expect(migration).not.toMatch(/grant execute on function public\.admin_permanently_delete_ai_image_tool[^;]+to (anon|authenticated)/);
  });

  it('cleans operational prompt-copy claims atomically but preserves tombstones, audit, and credit records', () => {
    expect(migration).toContain("if v_tool.status <> 'trash' then");
    expect(migration).toContain('delete from public.ai_image_tool_prompt_copies where tool_id = v_tool.tool_id;');
    expect(migration).toContain("set status = 'permanently_deleted'");
    expect(migration).toContain('where tool_id = v_tool.tool_id and status = \'trash\' and is_protected = false;');
    expect(migration).toContain("insert into public.ai_image_tool_audit_log");
    expect(migration).not.toMatch(/delete from public\.(ai_image_tool_audit_log|credit_transactions)/);
    expect(migration).not.toContain('delete from public.ai_image_tool_registry');
  });

  it('keeps the UI aligned with the trash-first policy and handles failures honestly', () => {
    expect(component).toContain('canPermanentlyDeleteAiImageTool(tool, isSuperAdmin)');
    expect(component).toContain('getAiImageBulkTargets(selectedVisible, isSuperAdmin)');
    expect(component).not.toContain("isSuperAdmin ? 'Hapus permanen' : 'Hapus'");
    expect(component).not.toContain('Sebagian perubahan berhasil');
    expect(component).toContain('summarizeAiImageAction(action, result as AiImageAdminActionResult)');
  });
});
