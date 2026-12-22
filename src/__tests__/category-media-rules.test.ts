// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  getCategoryMediaRule,
  normalizeReferenceLockMode,
  buildCharacterAnchorDirective,
  buildVisionIdeasDirective,
  buildVisionStoryDirective,
  synchronizeReferenceLocksOnPackage,
  COMMERCIAL_CATEGORY_IDS,
  NON_MODEL_CATEGORY_IDS,
  HOW_TO_PRESENTER_CATEGORY_IDS,
  HUMAN_CHARACTER_CATEGORY_IDS,
} from '../lib/flowstoryboard/category-media-rules.mjs';
import { buildFlowStoryboardWidgetHtml } from '../lib/flowstoryboard/chatgpt-workflow-widget.mjs';
import { buildProductAdWidgetHtml } from '../lib/flowstoryboard/chatgpt-product-widget.mjs';
import { calculateActionCredits } from '../stores/subscription-store';
import {
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
  applyReferenceSettingsToProject,
} from '../lib/prompt-compiler';
import { CONTEXT_PRESETS, CONTENT_CATEGORIES } from '../context-engine';

describe('24-Category Visual Reference, Model Photo Lock & AI Vision Pipeline', () => {
  it('covers all 24 categories with tailored upload rules and zero unsupported blind spots', () => {
    const allIds = [
      ...COMMERCIAL_CATEGORY_IDS,
      ...NON_MODEL_CATEGORY_IDS,
      ...HOW_TO_PRESENTER_CATEGORY_IDS,
      ...HUMAN_CHARACTER_CATEGORY_IDS,
    ];
    expect(allIds.length).toBe(24);
    expect(new Set(allIds).size).toBe(24);

    for (const cat of CONTENT_CATEGORIES) {
      const rule = getCategoryMediaRule(cat.id);
      expect(rule.supportsUpload).toBe(true);
      expect(rule.supportsModelUpload).toBe(true);
      expect(rule.uploadTitle.length).toBeGreaterThan(5);
      expect(rule.modelSlotLabel.length).toBeGreaterThan(5);
    }
  });

  it('enables Product + Model + OUTFIT_3_QUARTER_VIEW strictly for commercial ad categories', () => {
    for (const catId of ['product-story', 'affiliate-marketing']) {
      const rule = getCategoryMediaRule(catId);
      expect(rule.mediaMode).toBe('commercial_ad');
      expect(rule.supportsUpload).toBe(true);
      expect(rule.supportsProductUpload).toBe(true);
      expect(rule.supportsModelUpload).toBe(true);
      expect(rule.usesOutfit3QuarterView).toBe(true);
      expect(rule.allowProductCta).toBe(true);
    }
  });

  it('provides specialized non-human / environment / trait reference modes for animal-pet, scenic-aesthetic, and stickman', () => {
    const petRule = getCategoryMediaRule('animal-pet');
    expect(petRule.mediaMode).toBe('pet_subject');
    expect(petRule.supportsUpload).toBe(true);
    expect(petRule.supportsModelUpload).toBe(true);
    expect(petRule.usesOutfit3QuarterView).toBe(false);

    const scenicRule = getCategoryMediaRule('scenic-aesthetic');
    expect(scenicRule.mediaMode).toBe('location_scene');
    expect(scenicRule.supportsUpload).toBe(true);
    expect(scenicRule.supportsModelUpload).toBe(true);

    const stickmanRule = getCategoryMediaRule('stickman');
    expect(stickmanRule.mediaMode).toBe('stickman_traits');
    expect(stickmanRule.supportsUpload).toBe(true);
    expect(stickmanRule.supportsModelUpload).toBe(true);
  });

  it('locks Time Travel to face-only adaptive wardrobe while other era-transform categories may still lock outfit', () => {
    for (const catId of ['ai-transformation', 'fantasy-mythology']) {
      const rule = getCategoryMediaRule(catId);
      expect(rule.mediaMode).toBe('era_transform_character');
      expect(rule.defaultLockMode).toBe('face_only_adaptive');
      expect(rule.supportsLockModeToggle).toBe(true);
      expect(normalizeReferenceLockMode(undefined, catId)).toBe('face_only_adaptive');
      expect(normalizeReferenceLockMode('face_and_outfit', catId)).toBe('face_and_outfit');
    }
    const travelRule = getCategoryMediaRule('time-travel');
    expect(travelRule.mediaMode).toBe('era_transform_character');
    expect(travelRule.defaultLockMode).toBe('face_only_adaptive');
    expect(travelRule.supportsLockModeToggle).toBe(false);
    expect(normalizeReferenceLockMode(undefined, 'time-travel')).toBe('face_only_adaptive');
    expect(normalizeReferenceLockMode('face_and_outfit', 'time-travel')).toBe('face_only_adaptive');

    const adaptiveDirective = buildVisionStoryDirective({
      categoryId: 'time-travel',
      isAdOrAffiliate: false,
      hasModelImg: true,
      referenceLockMode: 'face_only_adaptive',
    });
    expect(adaptiveDirective).toContain('IDENTITY FACE LOCK + ADAPTIVE ERA/STORY WARDROBE');
    expect(adaptiveDirective).toContain('PRIORITY #1 VISUAL OVERRIDE');

    const legacyFullLockDirective = buildVisionStoryDirective({
      categoryId: 'time-travel',
      isAdOrAffiliate: false,
      hasModelImg: true,
      referenceLockMode: 'face_and_outfit',
    });
    expect(legacyFullLockDirective).toContain('IDENTITY FACE LOCK + ADAPTIVE ERA/STORY WARDROBE');
    expect(legacyFullLockDirective).not.toContain('FULL FACE + WARDROBE CONTINUITY LOCK');
  });

  it('defaults Microdrama reference photos to face lock with story-adaptive wardrobe while preserving explicit full lock', () => {
    const rule = getCategoryMediaRule('microdrama');
    expect(rule.defaultLockMode).toBe('face_only_adaptive');
    expect(normalizeReferenceLockMode(rule.defaultLockMode, 'microdrama')).toBe('face_only_adaptive');
    expect(normalizeReferenceLockMode('face_and_outfit', 'microdrama')).toBe('face_and_outfit');
  });

  it('overrides default Baby Elephant & Baby Duck in kids-animation when IMAGE_A photo is uploaded and aligns generate_ideas', () => {
    const kidsIdeasVision = buildVisionIdeasDirective({
      categoryId: 'kids-animation',
      hasModelImg: true,
    });
    expect(kidsIdeasVision).toContain('OVERRIDING default Baby Elephant & Baby Duck');

    const kidsStoryVision = buildVisionStoryDirective({
      categoryId: 'kids-animation',
      isAdOrAffiliate: false,
      hasModelImg: true,
    });
    expect(kidsStoryVision).toContain('DO NOT use default Baby Elephant & Baby Duck');

    const howToRule = getCategoryMediaRule('howto-cooking');
    expect(howToRule.mediaMode).toBe('presenter_hands');
    expect(howToRule.supportsModelUpload).toBe(true);
    expect(howToRule.supportsProductUpload).toBe(true);
    expect(howToRule.usesOutfit3QuarterView).toBe(false);

    const directive = buildCharacterAnchorDirective({
      categoryId: 'microdrama',
      visionNotes: 'Labels: Portrait, Jacket | Dominant Colors: #1E293B',
    });
    expect(directive.directiveText).toContain('NON-COMMERCIAL CHARACTER ANCHOR LOCK');
    expect(directive.directiveText).toContain('Do NOT generate OUTFIT 3 QUARTER VIEW');
    expect(directive.ingredientsReferences[0].id).toBe('REF_CHARACTER_01 (IMAGE_A)');
  });

  it('persists uploaded base64 model photo into Project, CharacterBible, CODE BLOCK 1 & 2, and passes validation on time-travel', () => {
    const sampleDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const baseProject = {
      id: 'proj_tt_vision',
      userId: 'user_1',
      name: 'Petualangan Majapahit 1350',
      categoryId: 'time-travel',
      contextProfile: {
        ...CONTEXT_PRESETS.indonesia_natural,
        visualStyle: 'imax_epic_historical',
      },
      characters: [
        {
          id: 'char_1',
          projectId: 'proj_tt_vision',
          name: 'Nadia',
          role: 'Penjelajah Waktu',
          appearance: 'Wanita Indonesia usia 24 tahun, wajah oval, kacamata bulat tipis, hijab pashmina krem',
          clothing: 'Busana bangsawan Majapahit klasik berpadu jam tangan digital',
          personality: 'Cerdas dan berani',
          consistencyAnchors: ['Kacamata bulat tipis', 'Hijab pashmina krem'],
        },
      ],
      scenes: Array.from({ length: 8 }, (_, idx) => ({
        id: `s_${idx + 1}`,
        projectId: 'proj_tt_vision',
        sceneNumber: idx + 1,
        beatTitle: `Beat ${idx + 1}`,
        purpose: 'Story progression',
        summary: `Nadia menjelajahi gerbang kota Majapahit di adegan ${idx + 1}.`,
        location: {
          environmentType: 'historical',
          description: 'Alun-alun Majapahit megah',
          timeOfDay: 'Golden Hour',
          weather: 'Clear',
        },
        characterActions: 'Melangkah takjub menatap gapura bata merah raksasa',
        props: ['Jam tangan digital'],
        camera: {
          shot: 'Medium Shot',
          angle: 'Eye-level',
          movement: 'Smooth dolly in',
          framing: 'Rule of thirds',
        },
        lighting: 'Warm golden hour sunlight',
        continuityAnchors: ['Kacamata bulat tipis'],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: 'blurry',
        locked: false,
      })),
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const patch = applyReferenceSettingsToProject(baseProject, {
      modelReferenceImage: sampleDataUrl,
      modelReferenceName: 'nadia-portrait.jpg',
      referenceLockMode: 'face_only_adaptive',
    });

    expect(patch.modelReferenceImage).toBe(sampleDataUrl);
    expect(patch.characters[0].photoReference).toBe(sampleDataUrl);
    expect(patch.scenes[0].imagePrompt).toContain('IMAGE_A');
    expect(patch.scenes[0].videoPrompt).toContain('IMAGE_A');

    const imgJson = patch.masterStoryboardImagePrompt;
    const vidJson = patch.masterStoryboardVideoPrompt;
    expect(imgJson.global_consistency.anchor_description).toContain('IMAGE_A Face Identity Lock');
    expect(imgJson.ingredients_references[0].id).toBe('REF_CHARACTER_01');
    expect(imgJson.ingredients_references[0].source_image).toContain('IMAGE_A');
    expect(vidJson.consistency_lock).toBe(imgJson.global_consistency.anchor_description);
    expect(patch.storyboardValidationReport.anchorConsistent).toBe(true);
    expect(patch.storyboardValidationReport.ingredientRefsMatch).toBe(true);

    // Also verify server post-processor synchronizeReferenceLocksOnPackage
    const serverSynced = synchronizeReferenceLocksOnPackage(
      {
        characters: patch.characters,
        imagePromptJson: generateStoryboardImageJson(baseProject),
        videoPromptJson: generateStoryboardVideoJson(baseProject),
      },
      {
        hasModelImg: true,
        hasProductImg: false,
        categoryId: 'time-travel',
        referenceLockMode: 'face_and_outfit',
      }
    );
    expect(serverSynced.imagePromptJson.global_consistency.anchor_description).toContain('Face Identity Lock');
    expect(serverSynced.imagePromptJson.global_consistency.anchor_description).not.toContain('Full Subject & Outfit Lock');
    expect(serverSynced.videoPromptJson.consistency_lock).toBe(
      serverSynced.imagePromptJson.global_consistency.anchor_description
    );
  });

  it('embeds category-aware character upload & Vision tool hooks in MCP widgets', () => {
    const workflowHtml = buildFlowStoryboardWidgetHtml([{ id: 'microdrama', name: 'Microdrama' }], []);
    expect(workflowHtml).toContain('id="char-upload-section"');
    expect(workflowHtml).toContain('analyze_vision_assets');
    expect(workflowHtml).toContain('NON_MODEL_CATS');
    expect(workflowHtml).toContain('COMMERCIAL_CATS');

    const adHtml = buildProductAdWidgetHtml([]);
    expect(adHtml).toContain('analyze_vision_assets');
  });

  it('calculates +1 Vision credit cleanly in calculateActionCredits', () => {
    const visionOnly = calculateActionCredits('vision_analyze', 0);
    expect(visionOnly.totalCost).toBe(1);

    const storyboardPlain = calculateActionCredits('generate_storyboard', 120);
    expect(storyboardPlain.visionCredits).toBe(0);
    expect(storyboardPlain.totalCost).toBe(3);

    const storyboardWithVision = calculateActionCredits('generate_storyboard', 120, {
      hasVisionImages: true,
    });
    expect(storyboardWithVision.visionCredits).toBe(1);
    expect(storyboardWithVision.totalCost).toBe(4);
  });
});
