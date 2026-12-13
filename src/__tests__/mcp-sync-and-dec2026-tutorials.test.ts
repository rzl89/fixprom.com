import { describe, expect, it } from 'vitest';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import {
  buildGrouped31CategoriesCatalog,
  buildGuidedQuickPickStepText,
} from '@/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';
import { buildMcpQuickStudioHtml } from '@/lib/flowstoryboard/mcp-quick-studio-widget.mjs';
import { buildSafeStdioToolPayload } from '../../mcp-server/payload-utils.mjs';
import {
  SUPPORTED_TUTORIAL_MODELS,
  TUTORIAL_RULES_UPDATED_DATE,
  VIDEO_GENERATOR_TUTORIALS_DEC2026,
  buildFinalPromptUsageTutorial,
  normalizeTutorialModelId,
} from '@/lib/flowstoryboard/video-generator-tutorials.mjs';

describe('Fixprom MCP Server v2.8 Sync (Highlights, Unified Params & Stdio Payload)', () => {
  it('surfaces Admin Viral Highlights & pinToTop order in grouped catalog and guided text', () => {
    const sampleCategories = [
      { id: 'time-travel', name: 'Perjalanan Waktu & POV Sejarah', highlight: null },
      {
        id: 'microdrama',
        name: 'Microdrama & Mini Seri',
        highlight: { enabled: true, badgeText: 'Lagi Viral', pinToTop: true },
      },
      {
        id: 'affiliate-marketing',
        name: 'Affiliate & Review Produk TikTok/Shopee',
        highlight: { enabled: true, badgeText: 'Booming', pinToTop: false },
      },
    ];

    const grouped = buildGrouped31CategoriesCatalog(sampleCategories);
    const totalCount = grouped.reduce((acc, g) => acc + g.categories.length, 0);
    expect(totalCount).toBe(31);

    const guided = buildGuidedQuickPickStepText({ categories: sampleCategories });
    expect(guided).toContain('Kategori Sedang Viral / Highlight Admin (2)');
    expect(guided).toContain('🔥 **[Lagi Viral]');
    expect(guided).toContain('🔥 **[Booming]');
    expect(guided.indexOf('Microdrama & Mini Seri')).toBeLessThan(guided.indexOf('Affiliate & Review'));
  });

  it('embeds highlight CSS/pin-sort & updated duration presets (8s, 30s, 60s, 90s) inside MCP Quick Studio HTML widget', () => {
    const html = buildMcpQuickStudioHtml({
      categories: [
        {
          id: 'microdrama',
          name: 'Microdrama & Mini Seri',
          highlight: { enabled: true, badgeText: 'Trending', pinToTop: true },
        },
      ],
      styles: [{ id: '01_cinematic_realistic', name: '01 — Ultra Photorealistic Cinematic' }],
      models: [],
    });

    expect(html).toContain('card-btn.is-highlighted');
    expect(html).toContain('hl-pill');
    expect(html).toContain("value: '8s'");
    expect(html).toContain("value: '90s'");
    expect(html).toContain('"badgeText":"Trending"');
  });

  it('preserves unified user params & subcat fields in local Stdio MCP payload while blocking untrusted overrides', () => {
    const ideasPayload = buildSafeStdioToolPayload(
      'fixprom_generate_ideas',
      {
        category: 'microdrama',
        subcategoryId: 'in-law-conflict',
        subcatName: 'Konflik Mertua-Menantu & Ujian Rumah Tangga',
        subcatDescription: 'Menantu diremehkan lalu bukti kebenaran terungkap',
        tropeArchetype: 'hidden-heir-reveal',
        cliffhangerStyle: 'cliffhanger-receipt',
        topic: 'Menantu diam-diam melunasi KPR rumah keluarga',
        cameraMode: 'cinematic_third_person',
        duration: '30s',
        action: 'hack_override',
        customApiKey: 'sk-injected-evil',
      },
      'sk-owner-legit-key'
    );

    expect(ideasPayload.action).toBe('generate_viral_ideas');
    expect(ideasPayload.customApiKey).toBe('sk-owner-legit-key');
    expect(ideasPayload.subcatName).toBe('Konflik Mertua-Menantu & Ujian Rumah Tangga');
    expect(ideasPayload.tropeArchetype).toBe('hidden-heir-reveal');
    expect(ideasPayload.cliffhangerStyle).toBe('cliffhanger-receipt');
    expect(ideasPayload.duration).toBe('30s');

    const sbPayload = buildSafeStdioToolPayload('fixprom_generate_storyboard', {
      ideaTitle: 'Rahasia Sertifikat Rumah',
      premise: 'Mertua menghina menantu di depan tamu',
      categoryId: 'microdrama',
      subcategoryId: 'in-law-conflict',
      subcatName: 'Konflik Mertua-Menantu & Ujian Rumah Tangga',
      targetModel: 'google-veo-3-1',
      duration: '30s',
      dialogueMode: 'character_dialogue',
    });

    expect(sbPayload.action).toBe('generate_storyboard');
    expect(sbPayload.targetModel).toBe('google-veo-3-1');
    expect(sbPayload.subcatName).toBe('Konflik Mertua-Menantu & Ujian Rumah Tangga');
    expect(sbPayload.dialogueMode).toBe('character_dialogue');
  });
});

describe('Updated Video Generator Tutorials (Per 13 December 2026)', () => {
  it('provides an updated Dec 13, 2026 tutorial for every catalog model and upgrades legacy aliases', () => {
    expect(TUTORIAL_RULES_UPDATED_DATE).toBe('13 Desember 2026');
    for (const model of MODEL_CAPABILITIES) {
      expect(SUPPORTED_TUTORIAL_MODELS).toContain(model.modelId);
      expect(VIDEO_GENERATOR_TUTORIALS_DEC2026[model.modelId]).toBeDefined();
    }

    expect(normalizeTutorialModelId('google-veo-2')).toBe('google-veo-3-1');
    expect(normalizeTutorialModelId('kling-1-5')).toBe('kling-3-0');
    expect(normalizeTutorialModelId('runway-gen3')).toBe('runway-gen4-5');
    expect(normalizeTutorialModelId('luma-dream-machine')).toBe('luma-ray3-2');
    expect(normalizeTutorialModelId('openai-sora')).toBe('openai-sora-2');
    expect(normalizeTutorialModelId('wan-2-1')).toBe('wan-2-2');
    expect(normalizeTutorialModelId('minimax-hailuo')).toBe('minimax-hailuo-2-3');
  });

  it('builds current Google Flow Animate guidance and recommendation-only duration settings alongside other generator tutorials', () => {
    const flowLong = buildFinalPromptUsageTutorial({
      targetModel: 'google-veo-3-1',
      totalSeconds: 30,
      panelCount: 8,
      hasSegmentPack: true,
      segmentCount: 4,
      avgClipSeconds: 7.5,
      aspectRatio: '9:16',
      includeVo: true,
    });

    expect(flowLong.updatedLabel).toContain('13 Desember 2026');
    expect(flowLong.steps).toHaveLength(4);
    expect(flowLong.steps[0].detail).toContain('Potong Panel Tunggal');
    expect(flowLong.steps[1].title).toContain('Animate');
    expect(flowLong.steps[1].detail).toContain('Pilih gambar');
    expect(flowLong.steps[2].detail).toContain('prompt gerakan');
    expect(flowLong.steps[2].detail).toContain('tidak mengubah atau memodifikasi kode/prompt');
    expect(flowLong.steps[1].detail).not.toContain('generation length');
    const flowRecommendations = flowLong.recommendations!;
    expect(flowRecommendations.recommendedMaxClipSeconds).toBe(10);
    expect(flowRecommendations.durationNotice).toContain('Omni Flash 1.2');
    expect(flowRecommendations.durationNotice).toContain('3 bagian × 10 detik');
    expect(flowRecommendations.durationNotice).toContain('Veo 3.1 Lite');
    expect(flowRecommendations.durationNotice).toContain('minimal 4 bagian');
    expect(flowRecommendations.durationNotice).toContain('8 + 8 + 8 + 6 detik');
    expect(flowRecommendations.promptIntegrityNote).toContain('tidak memodifikasi');
    expect(flowRecommendations.parameters.join(' ')).toContain('Orientation');
    expect(flowLong.avoidLegacyRules.join(' ')).toContain('Animate Android');

    const klingAff = buildFinalPromptUsageTutorial({
      targetModel: 'kling-3-0',
      totalSeconds: 15,
      panelCount: 4,
      isAffiliateCategory: true,
      hasSegmentPack: false,
      includeVo: true,
    });
    expect(klingAff.generatorName).toContain('Kling 3.0 Omni');
    expect(klingAff.steps[0].title).toContain('Satu Gambar Grid Storyboard');
    expect(klingAff.steps[0].detail).toContain('satu gambar grid storyboard utuh');
    expect(klingAff.steps[0].detail).not.toContain('Potong Panel Tunggal');
    expect(klingAff.steps[1].detail).toContain('Elements / Omni Reference');
    expect(klingAff.steps[1].detail).toContain('bukan sebagai First Frame / Start Frame');
    expect(klingAff.steps[2].detail).toContain('Prompt Image-to-Video');
    expect(klingAff.steps[2].detail).toContain('grid utuh pada mode referensi gambar');
    expect(klingAff.avoidLegacyRules.join(' ')).toContain('JANGAN memotong');

    const universalAff = buildFinalPromptUsageTutorial({
      targetModel: 'universal-neutral',
      totalSeconds: 15,
      panelCount: 9,
      isAffiliateCategory: true,
      includeVo: true,
    });
    expect(universalAff.referenceSlotsSpec).toContain('Satu gambar grid storyboard utuh');
    expect(universalAff.steps[0].detail).not.toContain('Potong Panel Tunggal');
    expect(universalAff.steps[1].detail).toContain('image-reference / Ingredients / Elements / Multi-Reference');
    expect(universalAff.avoidLegacyRules.join(' ')).toContain('tidak dapat menjamin');

    const morphLuma = buildFinalPromptUsageTutorial({
      targetModel: 'luma-ray3-2',
      totalSeconds: 10,
      panelCount: 2,
      isKeyframeMorph: true,
      includeVo: false,
    });
    expect(morphLuma.steps[0].detail).toContain('Unduh Start Frame');
    expect(morphLuma.steps[2].detail).toContain('Salin Prompt Morphing');
    expect(morphLuma.steps[3].detail).toContain('Tanpa Suara/VO');
  });
});
