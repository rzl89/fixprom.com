// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  getCategoryMediaRule,
  buildCharacterAnchorDirective,
  COMMERCIAL_CATEGORY_IDS,
  NON_MODEL_CATEGORY_IDS,
  HOW_TO_PRESENTER_CATEGORY_IDS,
  HUMAN_CHARACTER_CATEGORY_IDS,
} from '../lib/flowstoryboard/category-media-rules.mjs';
import { buildFlowStoryboardWidgetHtml } from '../lib/flowstoryboard/chatgpt-workflow-widget.mjs';
import { buildProductAdWidgetHtml } from '../lib/flowstoryboard/chatgpt-product-widget.mjs';
import { calculateActionCredits } from '../stores/subscription-store';

describe('Category-Aware Media Upload Rules & Credit Alignment', () => {
  it('covers all 31 categories with non-overlapping media modes', () => {
    const allIds = [
      ...COMMERCIAL_CATEGORY_IDS,
      ...NON_MODEL_CATEGORY_IDS,
      ...HOW_TO_PRESENTER_CATEGORY_IDS,
      ...HUMAN_CHARACTER_CATEGORY_IDS,
    ];
    expect(allIds.length).toBe(31);
    expect(new Set(allIds).size).toBe(31);
  });

  it('enables Product + Model + OUTFIT_3_QUARTER_VIEW for commercial ad categories', () => {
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

  it('disables human model upload for stickman, animal-pet, and scenic-aesthetic', () => {
    for (const catId of ['stickman', 'animal-pet', 'scenic-aesthetic']) {
      const rule = getCategoryMediaRule(catId);
      expect(rule.mediaMode).toBe('none');
      expect(rule.supportsUpload).toBe(false);
      expect(rule.supportsModelUpload).toBe(false);
      expect(rule.usesOutfit3QuarterView).toBe(false);
    }
  });

  it('enables Character/Anchor Lock (no OUTFIT_3_QUARTER_VIEW, no product CTA) for human & how-to categories', () => {
    const storyRule = getCategoryMediaRule('microdrama');
    expect(storyRule.mediaMode).toBe('character_reference');
    expect(storyRule.supportsUpload).toBe(true);
    expect(storyRule.supportsProductUpload).toBe(false);
    expect(storyRule.supportsModelUpload).toBe(true);
    expect(storyRule.usesOutfit3QuarterView).toBe(false);
    expect(storyRule.allowProductCta).toBe(false);

    const howToRule = getCategoryMediaRule('howto-cooking');
    expect(howToRule.mediaMode).toBe('presenter_hands');
    expect(howToRule.supportsUpload).toBe(true);
    expect(howToRule.supportsProductUpload).toBe(false);
    expect(howToRule.usesOutfit3QuarterView).toBe(false);

    const directive = buildCharacterAnchorDirective({
      categoryId: 'microdrama',
      visionNotes: 'Labels: Portrait, Jacket | Dominant Colors: #1E293B',
    });
    expect(directive.directiveText).toContain('NON-COMMERCIAL CHARACTER ANCHOR LOCK');
    expect(directive.directiveText).toContain('Do NOT generate OUTFIT 3 QUARTER VIEW');
    expect(directive.ingredientsReferences[0].id).toBe('REF_CHARACTER_01 (IMAGE_A)');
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
