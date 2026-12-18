import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NANO_BANANA_TOOLS } from '../data/nano-banana-tools.mjs';
import {
  collectNanoBananaPromptWarnings,
  findNanoBananaTool,
  getNanoBananaPromptDefaults,
  normalizeNanoBananaPromptOverride,
  promptOverrideFromRow,
  validateNanoBananaPromptOverride,
} from '../lib/nano-banana/prompt-overrides.mjs';
import { buildNanoBananaPrompt, buildNanoBananaExternalPrompt } from '../lib/nano-banana/prompt-compiler.mjs';
import { buildAiImageToolExternalPrompt } from '../lib/ai-image-tool-external-prompts';
// @ts-expect-error -- the plain ESM engine has a declaration only for its alias import
import { generateNanoBananaImage } from '../lib/flowstoryboard/nano-banana-engine.mjs';
import { canEditAiImagePrompt } from '../lib/ai-image-tools-admin';
import { parsePublicAiImagePromptOverrides } from '../hooks/useAiImagePromptOverrides';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8');
const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

function customBlocks() {
  return {
    system: 'CUSTOM SYSTEM for {{tool_title}} in {{category}}.',
    template: 'CUSTOM TEMPLATE {{aspect_ratio}} for {{selected_variation}} plus {{unknown_token}} literal.',
    reference: 'CUSTOM REFERENCE\n{{slot_map}}\n{{single_product_guard}}\n{{attachment_rule}}',
    final: 'CUSTOM FINAL for {{aspect_ratio}} only.',
  };
}

describe('Nano Banana prompt overrides', () => {
  it('replaces every editable block and uses one template for every visual variation', () => {
    const tool = findNanoBananaTool('brand-logo-sculpture-studio')!;
    const override = customBlocks();
    for (const variant of tool.variants!) {
      const prompt = buildNanoBananaPrompt({
        tool,
        variantId: variant.id,
        userBrief: 'Brief unik 987 di meja kayu.',
        aspectRatio: '16:9',
        referenceImages: [{ slotId: 'logo', dataUrl: SAMPLE_PNG }],
        promptOverride: override,
      });
      expect(prompt).toContain('CUSTOM SYSTEM for ' + tool.title + ' in ' + tool.category + '.');
      expect(prompt).toContain('CUSTOM TEMPLATE 16:9 for ' + variant.labelEn + ' plus {{unknown_token}} literal.');
      expect(prompt).toContain('CUSTOM REFERENCE');
      expect(prompt).toContain(tool.inputSlots[0].label + ': an image is attached for this slot.');
      expect(prompt).toContain('CRITICAL IMAGE-TO-IMAGE OVERRIDE');
      expect(prompt).toContain('CUSTOM FINAL for 16:9 only.');
      expect(prompt).toContain('Brief unik 987 di meja kayu.');
      expect(prompt).not.toContain(tool.promptTemplate);
      expect(prompt).not.toContain(variant.promptTemplate);
      expect(prompt).not.toContain('{{aspect_ratio}}');
      expect(prompt).not.toContain('{{slot_map}}');
      expect(prompt).toContain('{{unknown_token}}');
    }
  });

  it('keeps the single-product guard editable through its token and still supports no-reference prompts', () => {
    const tool = findNanoBananaTool('industrial-packaging-reference-sheet')!;
    const defaults = getNanoBananaPromptDefaults(tool);
    expect(defaults.reference).toContain('{{single_product_guard}}');
    const withoutGuard = buildNanoBananaPrompt({
      tool,
      userBrief: 'Kemasan teh.',
      aspectRatio: '4:5',
      referenceImages: [{ slotId: 'package', dataUrl: SAMPLE_PNG }],
      promptOverride: customBlocks(),
    });
    expect(withoutGuard).toContain('CUSTOM REFERENCE');
    expect(withoutGuard).toContain('STRICT SINGLE-PRODUCT LOCK');
    const replacedGuard = buildNanoBananaPrompt({
      tool,
      userBrief: 'Kemasan teh.',
      aspectRatio: '4:5',
      referenceImages: [{ slotId: 'package', dataUrl: SAMPLE_PNG }],
      promptOverride: { ...customBlocks(), reference: 'CUSTOM REFERENCE only.\n{{attachment_rule}}' },
    });
    expect(replacedGuard).toContain('CUSTOM REFERENCE only.');
    expect(replacedGuard).not.toContain('STRICT SINGLE-PRODUCT LOCK');
    expect(replacedGuard).not.toContain('{{slot_map}}');
  });

  it('uses the override in ready-to-paste external prompts', () => {
    const tool = findNanoBananaTool('industrial-packaging-reference-sheet')!;
    const override = customBlocks();
    const external = buildNanoBananaExternalPrompt({
      tool,
      userBrief: 'Kotak teh herbal.',
      aspectRatio: '1:1',
      promptOverride: override,
    });
    expect(external).toContain('CUSTOM SYSTEM');
    expect(external).toContain('CUSTOM TEMPLATE 1:1');
    expect(external).toContain('CUSTOM FINAL for 1:1 only.');
    expect(external).not.toContain(tool.promptTemplate);
    const catalogExternal = buildAiImageToolExternalPrompt(tool.id, {
      userBrief: 'Kotak teh herbal.',
      aspectRatio: '1:1',
      promptOverride: override,
    });
    expect(catalogExternal).toBe(external);
  });

  it('passes a server-provided override through the image generation engine to the model request', async () => {
    const tool = findNanoBananaTool('cinematic-selfie-identity-lock')!;
    const calls: Array<Record<string, any>> = [];
    const result = await generateNanoBananaImage({
      toolId: tool.id,
      userBrief: 'Brief dari pengguna.',
      referenceImages: [{ slotId: tool.inputSlots[0].id, dataUrl: SAMPLE_PNG }],
      aspectRatio: '4:5',
      quality: 'medium',
      apiKey: 'sk-test-123',
      promptOverride: customBlocks(),
      fetchImpl: async (_url: string, init?: RequestInit) => {
        calls.push(JSON.parse(String(init?.body || '{}')));
        return new Response(
          JSON.stringify({ output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    });
    expect(result.ok).toBe(true);
    expect(result.promptUsed).toContain('CUSTOM TEMPLATE 4:5');
    expect(result.promptUsed).toContain('CUSTOM SYSTEM');
    const requestBody = JSON.stringify(calls[0]);
    expect(requestBody).toContain('CUSTOM TEMPLATE 4:5');
    expect(requestBody).toContain('Brief dari pengguna.');
    expect(requestBody).not.toContain(tool.variants ? tool.variants[0].promptTemplate : tool.promptTemplate);
  });
});

describe('AI Image prompt override validation and warnings', () => {
  const tool = findNanoBananaTool('industrial-packaging-reference-sheet')!;
  const defaults = getNanoBananaPromptDefaults(tool);

  it('normalizes valid blocks and only rejects empty or oversized input', () => {
    const ok = validateNanoBananaPromptOverride({ ...defaults, system: '  Sistem\r\nbaris dua  ' });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.blocks.system).toBe('Sistem\nbaris dua');
    expect(normalizeNanoBananaPromptOverride({ ...defaults, extra: 'diabaikan' })).toEqual(defaults);

    const empty = validateNanoBananaPromptOverride({ ...defaults, final: '   ' });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.errors[0].field).toBe('final');
      expect(empty.errors[0].message).toContain('Syarat akhir wajib diisi.');
    }
    const tooLongBlock = validateNanoBananaPromptOverride({ ...defaults, template: 'x'.repeat(20001) });
    expect(tooLongBlock.ok).toBe(false);
    if (!tooLongBlock.ok) expect(tooLongBlock.errors.some((error) => error.code === 'BLOCK_TOO_LONG')).toBe(true);
    const tooLongTotal = validateNanoBananaPromptOverride({
      system: 'a'.repeat(11000),
      template: 'b'.repeat(11000),
      reference: 'c'.repeat(11000),
      final: 'd'.repeat(11000),
    });
    expect(tooLongTotal.ok).toBe(false);
    if (!tooLongTotal.ok) expect(tooLongTotal.errors.some((error) => error.field === 'total')).toBe(true);
    expect(validateNanoBananaPromptOverride(null).ok).toBe(false);
    expect(validateNanoBananaPromptOverride({ ...defaults, final: 123 }).ok).toBe(false);
  });

  it('warns about removed reference tokens but does not block saving', () => {
    expect(collectNanoBananaPromptWarnings({ tool, blocks: defaults })).toEqual([]);
    const blocks = { ...defaults, reference: 'Gunakan foto referensi yang dilampirkan apa adanya.' };
    expect(validateNanoBananaPromptOverride(blocks).ok).toBe(true);
    const warnings = collectNanoBananaPromptWarnings({ tool, blocks }).join('\n');
    expect(warnings).toContain('{{slot_map}}');
    expect(warnings).toContain('{{single_product_guard}}');
    expect(warnings).toContain('{{attachment_rule}}');
    const missingFinalToken = collectNanoBananaPromptWarnings({ tool, blocks: { ...defaults, final: 'Tanpa rujukan rasio.' } }).join('\n');
    expect(missingFinalToken).toContain('{{aspect_ratio}}');
  });

  it('warns about removed placeholders, broken JSON, and unknown tokens without rejecting them', () => {
    const brand = findNanoBananaTool('brand-logo-sculpture-studio')!;
    const brandDefaults = getNanoBananaPromptDefaults(brand);
    expect(brandDefaults.template).toContain('[BRAND NAME]');
    const plainTemplate = 'Buat logo 3D dari bahan es yang bening.';
    expect(validateNanoBananaPromptOverride({ ...brandDefaults, template: plainTemplate }).ok).toBe(true);
    const placeholderWarnings = collectNanoBananaPromptWarnings({
      tool: brand,
      blocks: { ...brandDefaults, template: plainTemplate },
    }).join('\n');
    expect(placeholderWarnings).toContain('[BRAND NAME]');
    expect(placeholderWarnings).toContain('Placeholder bawaan tidak ditemukan lagi');

    const jsonTool = findNanoBananaTool('cinematic-selfie-identity-lock')!;
    const jsonDefaults = getNanoBananaPromptDefaults(jsonTool);
    expect(() => JSON.parse(jsonDefaults.template)).not.toThrow();
    const broken = validateNanoBananaPromptOverride({ ...jsonDefaults, template: 'Tulis ulang sebagai paragraf biasa.' });
    expect(broken.ok).toBe(true);
    expect(collectNanoBananaPromptWarnings({ tool: jsonTool, blocks: { ...jsonDefaults, template: 'Tulis ulang sebagai paragraf biasa.' } }).join('\n')).toContain('JSON');
    const reduced = JSON.parse(jsonDefaults.template);
    delete reduced.lighting;
    const structureWarnings = collectNanoBananaPromptWarnings({
      tool: jsonTool,
      blocks: { ...jsonDefaults, template: JSON.stringify(reduced) },
    }).join('\n');
    expect(structureWarnings).toContain('Struktur JSON bawaan berubah');
    expect(structureWarnings).toContain('lighting');

    const unknown = collectNanoBananaPromptWarnings({
      tool,
      blocks: { ...defaults, system: defaults.system + '\n{{nama_model}}' },
    }).join('\n');
    expect(unknown).toContain('{{nama_model}}');
  });

  it('maps database rows and public API payloads into safe block objects', () => {
    const blocks = customBlocks();
    expect(promptOverrideFromRow({
      tool_id: tool.id,
      system_prompt: blocks.system,
      template_prompt: blocks.template,
      reference_prompt: blocks.reference,
      final_prompt: blocks.final,
    })).toEqual(blocks);
    expect(promptOverrideFromRow({ system_prompt: 'a', template_prompt: 'b', reference_prompt: 'c', final_prompt: '' })).toBeNull();
    expect(normalizeNanoBananaPromptOverride(blocks)).toEqual(blocks);
    expect(parsePublicAiImagePromptOverrides({ ok: true, prompts: { [tool.id]: blocks, broken: { system: 'x' } } })).toEqual({ [tool.id]: blocks });
    expect(parsePublicAiImagePromptOverrides({ ok: true, prompts: [] })).toBeNull();
    expect(parsePublicAiImagePromptOverrides(null)).toBeNull();
  });
});

describe('AI Image prompt override rules and wiring', () => {
  it('only allows a verified Super Admin to edit prompts of active Nano Banana tools', () => {
    expect(canEditAiImagePrompt({ status: 'active', tool_type: 'nano_banana' }, true)).toBe(true);
    expect(canEditAiImagePrompt({ status: 'active', tool_type: 'nano_banana' }, false)).toBe(false);
    expect(canEditAiImagePrompt({ status: 'inactive', tool_type: 'nano_banana' }, true)).toBe(false);
    expect(canEditAiImagePrompt({ status: 'trash', tool_type: 'nano_banana' }, true)).toBe(false);
    expect(canEditAiImagePrompt({ status: 'permanently_deleted', tool_type: 'nano_banana' }, true)).toBe(false);
    expect(canEditAiImagePrompt({ status: 'active', tool_type: 'studio' }, true)).toBe(false);
  });

  it('stores overrides in a service-role-only table with reset-by-delete semantics', () => {
    const migration = read('supabase/migrations/20261218030000_ai_image_tool_prompt_overrides.sql');
    expect(migration).toContain('create table if not exists public.ai_image_tool_prompt_overrides');
    expect(migration).toContain('tool_id text primary key');
    expect(migration).toContain('alter table public.ai_image_tool_prompt_overrides enable row level security;');
    expect(migration).toContain('revoke all on table public.ai_image_tool_prompt_overrides from public, anon, authenticated;');
    expect(migration).toContain('grant select, insert, update, delete on table public.ai_image_tool_prompt_overrides to service_role;');
    expect(migration).not.toContain('audit');
    const api = read('api/admin-users.js');
    expect(api).toContain("const AI_IMAGE_PROMPT_OVERRIDES_TABLE = 'ai_image_tool_prompt_overrides';");
    expect(api).toContain("if (action === 'ai_image_tools_save_prompt')");
    expect(api).toContain("if (action === 'ai_image_tools_reset_prompt')");
    expect(api).toContain("if (action === 'ai_image_tools_public_prompts')");
    expect((api.match(/aiImageRequirePromptSuperAdmin\(actor\);/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(api).toContain("if (tool.status !== 'active')");
    expect(api).toContain("if (tool.tool_type !== 'nano_banana'");
    expect(api).toContain('await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)');
    expect(api).toContain("prompt_override_cleanup");
  });

  it('loads the override on generation requests and passes it into the engine', () => {
    const api = read('api/generate.js');
    expect(api).toContain("from('ai_image_tool_prompt_overrides')");
    expect(api).toContain('const promptOverride = await getAiImagePromptOverride(toolId);');
    expect(api).toContain("import { promptOverrideFromRow } from '../src/lib/nano-banana/prompt-overrides.mjs';");
    const engine = read('src/lib/flowstoryboard/nano-banana-engine.mjs');
    expect(engine).toContain('fetchImpl = globalThis.fetch, timeoutMs = 55_000, renderfulByok = null, promptOverride = null');
    expect(engine).toContain('referenceImages: validated.referenceImages, promptOverride });');
  });

  it('wires the drawer to the Super Admin UI and refreshes public overrides for copied prompts', () => {
    const manager = read('src/components/admin/AiImageToolsManager.tsx');
    expect(manager).toContain('canEditAiImagePrompt(tool, isSuperAdmin)');
    expect(manager).toContain('Edit Prompt');
    expect(manager).toContain('<AiImagePromptDrawer');
    expect(manager).toContain("action: 'ai_image_tools_save_prompt'");
    expect(manager).toContain("action: 'ai_image_tools_reset_prompt'");
    const studio = read('src/components/tools/NanoBananaPromptStudio.tsx');
    expect(studio).toContain('useAiImagePromptOverrides');
    expect(studio).toContain('refreshPromptOverrides');
    expect(studio).toContain('promptOverride: (latestOverrides[toolId]');
    expect(NANO_BANANA_TOOLS.length).toBe(73);
  });
});
