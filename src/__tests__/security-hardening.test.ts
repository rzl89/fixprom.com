// @ts-nocheck
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  extractClientIp,
  isAiPlatformCloudAgent,
  verifyAndBindApiKeyIp,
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
  CATEGORY_ARCHETYPE_MAP,
  ENGINE_ARCHETYPE_DEFAULTS,
  resolveCategoryWithOverrides,
  getBuiltinCategoryDirective,
} from '../lib/flowstoryboard/prompt-engine-registry.mjs';

describe('Security Hardening — IP Binding, Internal HMAC, Fail-Closed Auth', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.OAUTH_SIGNING_SECRET = 'test_signing_secret_32_characters_min';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('extracts normalized IPv4 from proxy headers', () => {
    const req = {
      headers: { 'x-forwarded-for': '::ffff:203.0.113.42, 10.0.0.1' },
    };
    expect(extractClientIp(req)).toBe('203.0.113.42');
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

  it('locks non-cloud API keys to bound_ip and rejects different device IPs with 403 IP_MISMATCH', async () => {
    const inserts = [];
    const updates = [];
    const mockSupabase = {
      from: (table) => ({
        insert: (row) => {
          inserts.push({ table, row });
          return Promise.resolve({ data: null, error: null });
        },
        update: (patch) => ({
          eq: () => {
            updates.push({ table, patch });
            return Promise.resolve({ data: null, error: null });
          },
        }),
      }),
    };

    const keyRow = {
      id: 'key-1',
      user_id: 'user-1',
      bound_ip: '203.0.113.10',
      ip_lock_enabled: true,
    };

    // Allowed from bound IP
    const okRes = await verifyAndBindApiKeyIp(mockSupabase, {
      keyRow,
      req: { headers: { 'x-forwarded-for': '203.0.113.10', 'user-agent': 'curl/8.0' } },
      clientType: 'openapi_v1_tools',
      endpoint: '/api/v1-tools',
    });
    expect(okRes.ok).toBe(true);

    // Blocked from a second device IP
    const blockedRes = await verifyAndBindApiKeyIp(mockSupabase, {
      keyRow,
      req: { headers: { 'x-forwarded-for': '198.51.100.77', 'user-agent': 'curl/8.0' } },
      clientType: 'openapi_v1_tools',
      endpoint: '/api/v1-tools',
    });
    expect(blockedRes.ok).toBe(false);
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.error).toBe('IP_MISMATCH');
    expect(inserts.some((i) => i.row.status === 'blocked_ip_mismatch')).toBe(true);
  });

  it('identifies Claude/ChatGPT cloud connector runners and logs telemetry', () => {
    expect(
      isAiPlatformCloudAgent({
        headers: { 'user-agent': 'Claude-User/1.0', origin: 'https://claude.ai' },
      })
    ).toBe(true);
    expect(
      isAiPlatformCloudAgent({
        headers: { 'user-agent': 'python-requests/2.31' },
      })
    ).toBe(false);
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

  it('provides 31-category archetype mappings, 4 core engines, and category override resolution', () => {
    expect(Object.keys(CATEGORY_ARCHETYPE_MAP).length).toBe(31);
    expect(Object.keys(ENGINE_ARCHETYPE_DEFAULTS).sort()).toEqual([
      'commercial',
      'how_to',
      'storytelling',
      'thought_experiment',
    ]);
    expect(getBuiltinCategoryDirective('kids-animation')).toContain('BABY ELEPHANT');
    expect(getBuiltinCategoryDirective('stickman')).toContain('ANIMASI STICKMAN');

    const base = {
      id: 'stickman',
      name: 'Animasi Stickman',
      creativeFramework: 'DEFAULT_FW',
      hookStyle: 'DEFAULT_HOOK',
      visualGuidance: 'DEFAULT_VIS',
      globalGuidance: 'DEFAULT_GLOBAL',
    };
    const overridden = resolveCategoryWithOverrides(base, {
      categories: {
        stickman: {
          hookStyle: 'CUSTOM_HOOK',
          customDirective: 'ALWAYS_LOOP',
          disableBuiltinDirective: true,
        },
      },
    });
    expect(overridden.creativeFramework).toBe('DEFAULT_FW');
    expect(overridden.hookStyle).toBe('CUSTOM_HOOK');
    expect(overridden.customDirective).toBe('ALWAYS_LOOP');
    expect(overridden.disableBuiltinDirective).toBe(true);
    expect(overridden.isCustomized).toBe(true);
  });
});
