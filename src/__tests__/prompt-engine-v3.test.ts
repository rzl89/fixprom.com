import { describe, it, expect } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  DEFAULT_CATEGORY_PROMPTS,
  SILENT_BY_DEFAULT_CATEGORIES,
  buildCameraModeDirective,
  normalizeCameraMode,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  ENGINE_ARCHETYPE_DEFAULTS,
  VIRAL_ENGAGEMENT_RUBRIC_V3,
  resolveEffectiveEnginePrompts,
  buildLiveTrendDirectiveForCategory,
  getArchetypeForCategory,
  stripLegacyEngineOverrides,
} from '@/lib/flowstoryboard/prompt-engine-registry.mjs';
import {
  getProjectAnchorDescription,
  generateStoryboardImageJson,
} from '@/lib/prompt-compiler';
import { DEFAULT_CONTEXT_PROFILE } from '@/context-engine';
import { VERIFIED_TREND_OBSERVATIONS } from '@/stores/trend-store';

describe('Prompt Engine v3.0 — 31-Category Viral Matrix, 4 Engines & Live Trend Injection', () => {
  it('syncs all 31 CONTENT_CATEGORIES with DEFAULT_CATEGORY_PROMPTS v3.0 without drift', () => {
    const keys = Object.keys(DEFAULT_CATEGORY_PROMPTS);
    expect(keys.length).toBe(31);
    expect(CONTENT_CATEGORIES.length).toBe(31);

    for (const cat of CONTENT_CATEGORIES) {
      const def = DEFAULT_CATEGORY_PROMPTS[cat.id];
      expect(def, `Missing DEFAULT_CATEGORY_PROMPTS entry for ${cat.id}`).toBeDefined();
      expect(cat.creativeFramework).toBe(def.creativeFramework);
      expect(cat.hookStyle).toBe(def.hookStyle);
      expect(cat.visualGuidance).toBe(def.visualGuidance);
      expect(cat.globalGuidance).toBe(def.globalGuidance);
      expect(cat.customDirective).toBe(def.customDirective);
      expect((def.negativePrompt || '').length).toBeGreaterThan(20);

      // Every category hookStyle explicitly defines 0-3s / 0-2s scroll-stop rules
      expect(def.hookStyle).toMatch(/0-[23] detik/i);

      // Non-commercial categories use adaptive 8/9-panel framing without hardcoded '(9) end frame'
      const arch = getArchetypeForCategory(cat.id);
      if (cat.id === 'what-if') {
        expect(def.creativeFramework).toContain('Kerangka What If Viral Creators 1M+ (8 panel)');
        expect(def.creativeFramework).toContain('Seamless Replay Loop');
      } else if (arch !== 'commercial') {
        expect(def.creativeFramework).toContain('adaptif 8/9 panel');
      } else {
        expect(def.creativeFramework).toContain('9-Panel Grid');
      }
    }
  });

  it('resolves v3.0 defaults and Admin overrides for all 4 Core Engines', () => {
    const archetypes = ['commercial', 'how_to', 'thought_experiment', 'storytelling'] as const;
    for (const arch of archetypes) {
      expect(ENGINE_ARCHETYPE_DEFAULTS[arch].name).toContain('v3.0');
      const resolved = resolveEffectiveEnginePrompts(arch, { engines: {}, categories: {} });
      expect(resolved.ideasPrompt).toContain('v3.0');
      expect(resolved.storyboardPrompt).toContain('v3.0');
      expect(resolved.isIdeasOverridden).toBe(false);
    }

    const custom = resolveEffectiveEnginePrompts('commercial', {
      engines: {
        commercial: {
          ideasPrompt: 'Custom high-ticket luxury commercial ideas prompt override for testing.',
        },
      },
      categories: {},
    });
    expect(custom.isIdeasOverridden).toBe(true);
    expect(custom.ideasPrompt).toContain('Custom high-ticket luxury');
    expect(VIRAL_ENGAGEMENT_RUBRIC_V3).toContain('8-12s MID-VIDEO RE-HOOK');
  });

  it('injects matching Live Trend Radar signals per category with Trend-First and Balanced modes', () => {
    const mockTrendConfig = {
      weekLabelId: 'Minggu ke-1 Desember 2026',
      items: VERIFIED_TREND_OBSERVATIONS,
    };

    const microdramaRes = buildLiveTrendDirectiveForCategory(
      mockTrendConfig,
      'microdrama',
      'trend_first'
    );
    expect(microdramaRes.matchedTrends.length).toBeGreaterThan(0);
    expect(microdramaRes.directiveBlock).toContain('LIVE SOCIAL TREND RADAR SIGNALS');
    expect(microdramaRes.directiveBlock).toContain('MODE TREND-FIRST AKTIF');

    const balancedRes = buildLiveTrendDirectiveForCategory(
      mockTrendConfig,
      'howto-cooking',
      'balanced'
    );
    expect(balancedRes.directiveBlock).toContain('KONTEKS ALGORITMA MINGGU INI');
  });

  it('enables spoken VLOG & POV for time-travel and pov-experience while defaulting stickman to silent visual pantomime', () => {
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('time-travel')).toBe(false);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('pov-experience')).toBe(false);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('stickman')).toBe(true);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('satisfying-restoration')).toBe(true);

    const tt = DEFAULT_CATEGORY_PROMPTS['time-travel'];
    expect(tt.creativeFramework).toMatch(/VLOG/i);
    expect(tt.creativeFramework).toMatch(/POV/i);
    expect(tt.customDirective).not.toContain('Dilarang keras: wajah pemilik POV terlihat');

    expect(normalizeCameraMode('vlog')).toBe('vlog_host');
    expect(normalizeCameraMode('pov')).toBe('first_person_pov');

    const vlogIdeaDir = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'time-travel',
      dialogLanguage: 'indonesian',
      stage: 'ideas',
    });
    expect(vlogIdeaDir).toContain('VLOG HOST ON-CAMERA');
    expect(vlogIdeaDir).toContain('berinteraksi langsung');

    const povStoryDir = buildCameraModeDirective({
      cameraMode: 'first_person_pov',
      categoryId: 'time-travel',
      dialogLanguage: 'indonesian',
      stage: 'storyboard',
    });
    expect(povStoryDir).toContain('INTERACTIVE FIRST-PERSON POV VLOGGER');
    expect(povStoryDir).toContain('First-Person Vlogger perspective');
  });

  it('strips legacy silent-portal overrides while keeping pure English execution prompts separate from Indonesian explanations', () => {
    const { cleaned, changed } = stripLegacyEngineOverrides({
      engines: {},
      categories: {
        'time-travel': {
          customDirective: 'Dilarang keras: wajah pemilik POV terlihat. Tanpa dialog langsung; VO opsional berupa monolog batin',
        },
      },
    });
    expect(changed).toBe(true);
    expect(cleaned.categories['time-travel']).toBeUndefined();

    const dualLangProject: any = {
      id: 'proj-dual-1',
      userId: 'u-1',
      name: 'Vlog Pasar Majapahit 1350',
      categoryId: 'time-travel',
      contextProfile: DEFAULT_CONTEXT_PROFILE,
      characters: [
        {
          id: 'c-1',
          projectId: 'proj-dual-1',
          name: 'Dimas',
          role: 'Vlogger Penjelajah Waktu',
          appearance: 'Pria muda Indonesia usia 24 tahun dengan rambut ikal rapi',
          clothing: 'Jaket linen krem kasual',
          personality: 'Ramah dan penasaran',
          consistencyAnchors: ['Jaket linen krem'],
          englishAnchor:
            'Dimas, 24-year-old Indonesian male travel vlogger, neat curly black hair, wearing a casual cream linen overshirt',
        },
      ],
      scenes: Array.from({ length: 8 }, (_, idx) => ({
        id: `s-${idx + 1}`,
        projectId: 'proj-dual-1',
        sceneNumber: idx + 1,
        beatTitle: `Panel ${idx + 1} Bahasa Indonesia`,
        purpose: 'Menjelaskan interaksi vlogger dalam Bahasa Indonesia',
        summary: 'Dimas memegang kamera selfie sambil menyapa pedagang Majapahit.',
        action: 'Dimas berjalan sambil memegang kamera vlog dan menyapa pedagang.',
        englishAction:
          'Handheld selfie-vlog shot of Dimas walking through bustling 1350 Majapahit red-brick market, smiling and chatting with a friendly spice vendor',
        location: {
          environmentType: 'historical',
          description: 'Ancient Majapahit open-air market with red terracotta gates',
          timeOfDay: 'Morning sunlight',
          weather: 'Clear warm haze',
        },
        characterActions: 'Dimas mengajak ngobrol pedagang lokal.',
        props: ['Ancient bronze coins'],
        dialogue: 'Permisi Pak, jajanan pasar tahun 1350 ini harganya berapa keping?',
        camera: {
          shot: 'Medium Selfie Vlog Shot',
          angle: 'Eye-level handheld 22mm',
          movement: 'Natural walk-and-talk gimbal tracking',
          framing: 'Two-shot vlogger and local merchant',
        },
        lighting: 'Warm dusty morning sunlight',
        continuityAnchors: ['Cream linen overshirt'],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: '',
        locked: false,
      })),
      status: 'draft',
      createdAt: '2026-12-05T00:00:00Z',
      updatedAt: '2026-12-05T00:00:00Z',
    };

    const anchor = getProjectAnchorDescription(dualLangProject);
    expect(anchor).toContain('24-year-old Indonesian male travel vlogger');
    expect(anchor).not.toContain('Pria muda Indonesia');

    const imageJson = generateStoryboardImageJson(dualLangProject);
    expect(imageJson.global_consistency.anchor_description).toContain('24-year-old Indonesian male travel vlogger');
    expect(imageJson.panels[0].description).toContain('Handheld selfie-vlog shot of Dimas');
    expect(imageJson.panels[0].voiceover).toContain('Permisi Pak');
  });
});
