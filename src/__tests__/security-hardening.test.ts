// @ts-nocheck
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  recordApiKeyUse,
  createInternalMcpHeaders,
  verifyInternalMcpHeaders,
  getSigningSecret,
} from '../lib/flowstoryboard/security.mjs';
import {
  KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
  buildPerClipVideoPrompts,
  PILOT_VIRAL_CATEGORY_IDS,
  getPilotViralDirective,
  buildPublishingPackFallback,
  resolveStyleSpec,
} from '../lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  resolveCategoryWithOverrides,
  getBuiltinCategoryDirective,
} from '../lib/flowstoryboard/category-prompt-registry.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '../lib/flowstoryboard/category-defaults.mjs';

describe('Security Hardening — API Key Usage, Internal HMAC, Fail-Closed Auth', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.OAUTH_SIGNING_SECRET = 'test_signing_secret_32_characters_min';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('fails closed when signing secret is missing', () => {
    delete process.env.OAUTH_SIGNING_SECRET;
    delete process.env.MCP_VERIFY_SECRET;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(getSigningSecret()).toBeNull();
  });

  it('creates and verifies cryptographic internal MCP headers (rejecting tampered/forged headers)', () => {
    const headers = createInternalMcpHeaders('user-uuid-123');
    expect(headers).toBeTruthy();

    const verifiedUser = verifyInternalMcpHeaders({ headers });
    expect(verifiedUser).toBe('user-uuid-123');

    const tampered = { ...headers, 'x-mcp-user-id': 'attacker-uuid' };
    expect(verifyInternalMcpHeaders({ headers: tampered })).toBeNull();
  });

  it('records API key usage without storing, binding, or logging the caller IP', () => {
    const updates = [];
    const inserts = [];
    const mockSupabase = {
      from: (table) => ({
        update: (patch) => ({
          eq: () => {
            updates.push({ table, patch });
            return Promise.resolve({ data: null, error: null });
          },
        }),
        insert: (row) => {
          inserts.push({ table, row });
          return Promise.resolve({ data: null, error: null });
        },
      }),
    };

    recordApiKeyUse(mockSupabase, {
      id: 'key-1',
      user_id: 'user-1',
      bound_ip: '203.0.113.10',
    });

    expect(updates).toHaveLength(1);
    expect(updates[0].table).toBe('api_keys');
    expect(updates[0].patch).toHaveProperty('last_used_at');
    expect(updates[0].patch).not.toHaveProperty('bound_ip');
    expect(updates[0].patch).not.toHaveProperty('last_ip');
    expect(inserts).toHaveLength(0);
  });

  it('builds per-clip video prompts and COPY ALL block for MCP/API storyboard outputs', () => {
    expect(KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT).toContain('BABY ELEPHANT');
    expect(KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT).toContain('BABY DUCK');

    const bundle = buildPerClipVideoPrompts(
      {
        imageJson: {
          global_consistency: {
            anchor_description: 'Cute blue-grey baby elephant and fluffy yellow baby duck',
            lighting: 'warm morning sunlight',
            environment: 'meadow by a sparkling pond',
          },
          panels: [
            { panel: 1, beat: 'Hook', shot_type: 'Wide', camera: 'Slow push-in', description: 'Both discover a giant watermelon.' },
            { panel: 2, beat: 'Splash', shot_type: 'Close-up', camera: 'Low angle', description: 'Duck splashes puddle.' },
          ],
        },
        videoJson: {
          aspect_ratio: '9:16',
          style: '3D Cartoon animation',
          timeline: [
            { frame_ref: 'panel 1', time: '0.0s-1.1s', action: 'Elephant sniffs watermelon gently.', camera_move: 'push-in', audio: 'SFX: leaves rustling + cheerful giggle' },
            { frame_ref: 'panel 2', time: '1.1s-2.2s', action: 'Duck hops into splash.', camera_move: 'orbit', audio: 'SFX: water splashing' },
          ],
        },
      },
      { visualStyle: '3D Cartoon animation', aspectRatio: '9:16', targetModel: 'google-veo-3-1' }
    );

    expect(bundle.clipPrompts.length).toBe(2);
    expect(bundle.clipPrompts[0].sceneCode).toBe('SCENE 01');
    expect(bundle.clipPrompts[0].videoPrompt).toContain('Aspect Ratio: 9:16');
    expect(bundle.clipPrompts[0].videoPrompt).toContain('Cute blue-grey baby elephant');
    expect(bundle.copyAllVideoPrompts).toContain('SCENE 01 — Hook');
    expect(bundle.copyAllVideoPrompts).toContain('SCENE 02 — Splash');
  });

  it('scopes pilot viral directives and Publishing Pack strictly to kids-animation and stickman', () => {
    expect(Array.from(PILOT_VIRAL_CATEGORY_IDS).sort()).toEqual(['kids-animation', 'stickman']);

    expect(getPilotViralDirective('kids-animation')).toContain('0-2s ADORABLE SCROLL-STOPPER HOOK');
    expect(getPilotViralDirective('stickman')).toContain('0-2s PATTERN-INTERRUPT HOOK');
    expect(getPilotViralDirective('relatable-animation')).toBe('');
    expect(getPilotViralDirective('psychology')).toBe('');

    const kidsPack = buildPublishingPackFallback(
      { title: 'Semangka Ajaib', hook: 'Bebek terkejut melihat semangka raksasa!', categoryId: 'kids-animation' },
      [],
      'indonesian'
    );
    expect(kidsPack?.viralTitle).toContain('Semangka Ajaib');
    expect(kidsPack?.hashtags).toContain('#AnimasiAnak');
    expect(kidsPack?.loopCue).toContain('Scene 1');

    const stickmanPack = buildPublishingPackFallback(
      { title: 'Rebutan Charger 1%', hook: 'Dua stickman loncat berebut kabel!', categoryId: 'stickman' },
      [],
      'english'
    );
    expect(stickmanPack?.viralTitle).toContain('Rebutan Charger 1%');
    expect(stickmanPack?.hashtags).toContain('#StickmanAnimation');
    expect(stickmanPack?.loopCue).toContain('Scene 1');

    expect(
      buildPublishingPackFallback({ title: 'Other', hook: 'Test', categoryId: 'what-if' }, [], 'indonesian')
    ).toBeUndefined();
  });

  it('resolves stylized Pixar 3D CGI style with anti-2D comic negative prompts', () => {
    const spec = resolveStyleSpec('stylized');
    expect(spec.label).toContain('Pixar');
    expect(spec.promptKeywords).toContain('Pixar-inspired 3D CGI');
    expect(spec.negativePrompt).toContain('2D comic art');
    expect(spec.negativePrompt).toContain('heavy black ink outlines');
  });

  it('uses only the 31 category prompts and category-isolated built-in directives', () => {
    expect(Object.keys(DEFAULT_CATEGORY_PROMPTS)).toHaveLength(31);
    expect(getBuiltinCategoryDirective('kids-animation')).toContain('BABY ELEPHANT');
    expect(getBuiltinCategoryDirective('stickman')).toContain('ANIMASI STICKMAN');

    const category = {
      id: 'stickman',
      name: 'Animasi Stickman',
      creativeFramework: DEFAULT_CATEGORY_PROMPTS.stickman.creativeFramework,
      hookStyle: DEFAULT_CATEGORY_PROMPTS.stickman.hookStyle,
      visualGuidance: DEFAULT_CATEGORY_PROMPTS.stickman.visualGuidance,
      globalGuidance: DEFAULT_CATEGORY_PROMPTS.stickman.globalGuidance,
      customDirective: DEFAULT_CATEGORY_PROMPTS.stickman.customDirective,
    };
    const customHook = 'CUSTOM CATEGORY HOOK RULE — this is a long category-local test override.';
    const overridden = resolveCategoryWithOverrides(category, {
      categories: {
        stickman: {
          hookStyle: customHook,
          customDirective: 'CATEGORY-LOCAL LOOP RULE — do not borrow instructions from another category.',
          disableBuiltinDirective: true,
        },
        microdrama: {
          hookStyle: 'This override belongs to another category and must remain isolated.',
        },
      },
    });
    expect(overridden?.hookStyle).toBe(customHook);
    expect(overridden?.customDirective).toContain('CATEGORY-LOCAL LOOP RULE');
    expect(overridden?.disableBuiltinDirective).toBe(true);
    expect(overridden?.isCustomized).toBe(true);
    expect(overridden?.creativeFramework).toBe(category.creativeFramework);
  });

  it('enforces admin authentication in api/admin-users.js and server-side price validation in Duitku endpoints', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');

    const adminUsersSrc = fs.readFileSync(path.resolve(process.cwd(), 'api/admin-users.js'), 'utf-8');
    expect(adminUsersSrc).toContain('async function verifyAdminRequest');
    expect(adminUsersSrc).toContain('timingSafeEqual');
    expect(adminUsersSrc).toContain("rpc('is_admin')");
    expect(adminUsersSrc).toContain('verifyAdminRequest(req)');

    const duitkuSrc = fs.readFileSync(path.resolve(process.cwd(), 'api/duitku.js'), 'utf-8');
    expect(duitkuSrc).toContain('OFFICIAL_TOPUP_PRICES');
    expect(duitkuSrc).toContain("error: 'INVALID_AMOUNT'");
    expect(duitkuSrc).toContain('const parsedAmount = officialAmount;');
    expect(duitkuSrc).toContain('paidAmount < Math.round(Number(orderData.total_amount))');
    expect(duitkuSrc).toContain('FIXPROM-TOPUP300-');
    expect(duitkuSrc).toContain('/rest/v1/rpc/grant_user_credits');
  });

  it('provides category preview images on disk and functional bilingual metadata for all 73 curated Nano Banana templates', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { NANO_BANANA_CATEGORIES, NANO_BANANA_TOOLS } = await import('../data/nano-banana-tools.mjs');
    const { AI_IMAGE_CATEGORY_META, AI_IMAGE_TOOL_META, getAiImageToolPreview } = await import('../data/ai-image-tools-meta');
    const { NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT } = await import('../lib/nano-banana/prompt-compiler.mjs');

    expect(NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT).toContain('You are Fixprom Universal Image Generation Engine');
    for (const cat of NANO_BANANA_CATEGORIES) {
      const meta = AI_IMAGE_CATEGORY_META[cat];
      expect(meta).toBeTruthy();
      const diskPath = path.resolve(process.cwd(), 'public', meta.previewImage.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
    }

    const guidePath = path.resolve(process.cwd(), 'docs/AI_IMAGE_TOOLS_80_PREVIEW_GUIDE.md');
    expect(fs.existsSync(guidePath)).toBe(true);
    const guideContent = fs.readFileSync(guidePath, 'utf-8');

    expect(Object.keys(AI_IMAGE_TOOL_META).length).toBe(73);
    for (const tool of NANO_BANANA_TOOLS) {
      expect(AI_IMAGE_TOOL_META[tool.id]).toBeTruthy();
      expect(AI_IMAGE_TOOL_META[tool.id].titleId.length).toBeGreaterThan(5);
      expect(AI_IMAGE_TOOL_META[tool.id].titleEn.length).toBeGreaterThan(5);
      expect(guideContent).toContain(`${tool.id}.jpg`);
      const preview = getAiImageToolPreview(tool.id, tool.category);
      expect(preview.url).toContain('/previews/ai-image-tools/');
    }
  });
});
