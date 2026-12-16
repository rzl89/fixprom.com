// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { buildTimeline } from '../lib/flowstoryboard/timing.mjs';
import { composeNegativePrompts, spec } from '../lib/flowstoryboard/spec.mjs';
import {
  validateStoryboard,
  canonicalizeStoryboardPair,
  SCENIC_SMOOTH_TRANSITIONS,
  SCENIC_VIDEO_NEGATIVE_EXTRAS,
} from '../lib/flowstoryboard/validate.mjs';
import { buildPerClipVideoPrompts } from '../lib/flowstoryboard/kids-animation-prompt.mjs';
import { pkceS256, signJwt, verifyJwt, safeEqual } from '../lib/flowstoryboard/crypto.mjs';
import {
  AI_MODEL_GALLERY,
  AI_MODEL_UPLOAD_RULES,
  isValidGalleryPreviewImage,
  normalizeGalleryOverrides,
  mergeGalleryModels,
  listProductAdModels,
  recommendProductAdModels,
  buildProductAdDirective,
  OUTFIT_3QV_VERBATIM_PROMPT,
  isFashionProductCategory,
  buildOutfit3QuarterViewPrompt,
} from '../lib/flowstoryboard/product-ad-models.mjs';
import {
  PRODUCT_AD_WIDGET_URI,
  PRODUCT_AD_WIDGET_MIME,
  getProductAdToolMeta,
  buildProductAdWidgetHtml,
} from '../lib/flowstoryboard/chatgpt-product-widget.mjs';
import {
  FLOWSTORYBOARD_WIDGET_URI,
  FLOWSTORYBOARD_WIDGET_MIME,
  getFlowStoryboardToolMeta,
  buildFlowStoryboardWidgetHtml,
} from '../lib/flowstoryboard/chatgpt-workflow-widget.mjs';
import { renderForm } from '../../api/oauth.js';
import {
  MCP_PROJECT_WIZARD_URI,
  MCP_PROJECT_WIZARD_MIME,
  getMcpProjectWizardToolMeta,
  buildMcpProjectWizardHtml,
} from '../lib/flowstoryboard/mcp-project-wizard-widget.mjs';
import {
  MCP_ALL_24_CATEGORIES,
  MCP_CATEGORY_GROUPS,
  MCP_CATEGORY_STYLE_MAP,
  resolveMcpCategorySmartDefaults,
  buildGroupedCategoriesCatalog,
  buildGuidedQuickPickStepText,
} from '../lib/flowstoryboard/mcp-quick-pick-catalog.mjs';
import {
  MCP_QUICK_STUDIO_URI,
  MCP_QUICK_STUDIO_MIME,
  getMcpQuickStudioToolMeta,
  buildMcpQuickStudioHtml,
} from '../lib/flowstoryboard/mcp-quick-studio-widget.mjs';

describe('FlowStoryboard MCP Engine & Helpers', () => {
  describe('OAuth consent form feedback', () => {
    it('shows accessible verification progress and uses a nonce-protected inline handler', () => {
      const html = renderForm(
        {
          client_id: 'claude-client',
          redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
          state: 'test-state',
          code_challenge: 'a'.repeat(43),
          code_challenge_method: 'S256',
        },
        'API Key tidak valid.',
        { clientName: 'Claude' },
        'test-nonce-123'
      );
      expect(html).toContain('role="alert"');
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-live="polite"');
      expect(html).toContain('Memverifikasi API Key...');
      expect(html).toContain('test-nonce-123');
      expect(html).toContain('Sedang memeriksa API Key dan status langganan');
    });
  });

  describe('1. Timing Engine (timing.mjs)', () => {
    it('builds standard 10-second timeline with 9 panels', () => {
      const tl = buildTimeline();
      expect(tl.ok).toBe(true);
      expect(tl.total_seconds).toBe(10);
      expect(tl.slots.length).toBe(9);
      expect(tl.is_standard).toBe(true);
      expect(tl.slots[0]).toBe('0.0s-1.1s');
      expect(tl.slots[8]).toBe('8.8s-10.0s');
      expect(tl.voiceover_windows).toEqual(['1.1s-3.3s', '6.6s-8.8s']);
    });

    it('builds custom 15-second timeline with weighted slots', () => {
      const customSlots = [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5];
      const tl = buildTimeline(customSlots);
      expect(tl.ok).toBe(true);
      expect(tl.total_seconds).toBe(15);
      expect(tl.is_standard).toBe(false);
      expect(tl.slots[0]).toBe('0.0s-1.5s');
      expect(tl.slots[8]).toBe('13.5s-15.0s');
    });

    it('builds custom 30-second timeline', () => {
      const slots = [3.0, 3.0, 3.5, 3.5, 4.0, 4.0, 3.5, 2.5, 3.0];
      const tl = buildTimeline(slots);
      expect(tl.ok).toBe(true);
      expect(tl.total_seconds).toBe(30);
    });

    it('rejects invalid panel counts or negative durations', () => {
      expect(buildTimeline([1, 2, 3]).ok).toBe(false);
      expect(buildTimeline([1, 1, 1, 1, 1, 1, 1, 1, -1]).ok).toBe(false);
    });
  });

  describe('2. Negative Prompts Composer & Spec (spec.mjs)', () => {
    it('contains all 27 official visual styles (01-27 incl. the microdrama style)', () => {
      expect(Object.keys(spec.styles).length).toBe(27);
      expect(spec.styles['27'].label.toLowerCase()).toContain('microdrama');
      expect(spec.styles['01'].label).toBe('Ultra photorealistic cinematic');
      expect(spec.styles['07'].label).toBe('Glossy 3D product commercial');
      expect(spec.styles['10'].label).toBe('Documentary realism');
      expect(spec.styles['11'].label).toContain('Stickman');
      expect(spec.styles['15'].label).toContain('UGC');
      expect(spec.styles['22'].label.toLowerCase()).toContain('noir');
      expect(spec.styles['23'].label.toLowerCase()).toContain('macro');
      expect(spec.styles['24'].label.toLowerCase()).toContain('quiet luxury');
      expect(spec.styles['25'].label.toLowerCase()).toContain('imax');
      expect(spec.styles['26'].label.toLowerCase()).toContain('webtoon');
    });

    it('composes negative prompts with language specific exclusions', () => {
      const negID = composeNegativePrompts({ styleCode: '07', voiceoverLanguage: 'ID', userDialogueSupplied: false });
      expect(negID.image_negative_prompt).toContain('no cartoon look');
      expect(negID.video_negative_prompt).toContain('no English voiceover');

      const negEN = composeNegativePrompts({ styleCode: '07', voiceoverLanguage: 'EN', userDialogueSupplied: false });
      expect(negEN.video_negative_prompt).toContain('no Indonesian voiceover');
    });

    it('removes dialogue restrictions when cinematic dialogue is provided', () => {
      const withDialogue = composeNegativePrompts({ styleCode: '01', voiceoverLanguage: 'ID', userDialogueSupplied: true });
      expect(withDialogue.video_negative_prompt).not.toContain('no talking characters');
    });

    it('supports category_id negative prompt and silent NONE voiceover mode in MCP composeNegativePrompts', () => {
      const silentStickman = composeNegativePrompts({
        styleCode: '04',
        voiceoverLanguage: 'NONE',
        categoryId: 'stickman',
        includeVoiceover: false,
      });
      expect(silentStickman.image_negative_prompt).toContain('photorealistic human anatomy');
      expect(silentStickman.video_negative_prompt).toContain('no voiceover');
      expect(silentStickman.video_negative_prompt).not.toContain('no English voiceover');
      expect(silentStickman.video_negative_prompt).not.toContain('no Indonesian voiceover');
    });
  });

  describe('3. Storyboard Validation Engine (validate.mjs)', () => {
    const ANCHOR = 'Sleek matte-teal stainless steel tumbler, 24oz, cylindrical silhouette';

    function buildValidStoryboard(styleCode = '07', lang = 'ID') {
      const tl = buildTimeline();
      const neg = composeNegativePrompts({ styleCode, voiceoverLanguage: lang });
      const beats = ['Hook', 'Problem', 'Product Reveal', 'Feature A', 'Feature B', 'Benefit Demo', 'Lifestyle', 'Proof', 'CTA + Logo'];
      const lines = lang === 'ID'
        ? ['Rasakan kesegaran baru setiap pagi bersama kami', 'Aero siap menemani setiap langkah harimu']
        : ['Feel the freshness of every single morning', 'Built to keep up with your whole day'];

      const image_json = {
        ...structuredClone(spec.templates.image_json),
        style: 'Minimalist studio aesthetic with clean studio lighting and neutral backdrop',
        aspect_ratio: '9:16',
        global_consistency: {
          anchor_description: ANCHOR,
          color_palette: 'teal, white, silver',
          lighting: 'soft diffused',
          environment: 'clean studio',
        },
        on_screen_text: {
          placements: [{ panel: 1, text: 'Segar Setiap Pagi', style: 'clean sans-serif' }],
        },
        ingredients_references: [{ id: 'REF_PRODUCT_01', description: 'Tumbler photo', used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9] }],
        panels: beats.map((b, i) => ({
          panel: i + 1,
          beat: b,
          shot_type: 'Close-up',
          camera: '50mm',
          description: `${ANCHOR}. Panel ${i + 1}: ${b}.`,
        })),
        negative_prompt: neg.image_negative_prompt,
      };

      const video_json = {
        ...structuredClone(spec.templates.video_json),
        style: image_json.style,
        aspect_ratio: image_json.aspect_ratio,
        consistency_lock: ANCHOR,
        duration_seconds: 10,
        ingredients_references: ['REF_PRODUCT_01'],
        on_screen_text: {
          placements: [{ appears_at: tl.slots[0], text: 'Segar Setiap Pagi', animation: 'fade' }],
        },
        timeline: tl.slots.map((s, i) => ({
          frame_ref: `panel ${i + 1}`,
          time: s,
          action: `${ANCHOR} shown with smooth cinematic motion for beat ${i + 1}.`,
          camera_move: 'slow push-in',
          motion_intensity: 'medium',
          transition_to_next: i === 8 ? 'end' : 'morph',
          audio: 'SFX: gentle click',
        })),
        audio_design: {
          ...structuredClone(spec.templates.video_json.audio_design),
          music_mood: 'modern and clean',
          sfx_layers: 'soft ambient',
          voiceover: {
            ...structuredClone(spec.templates.video_json.audio_design.voiceover),
            language: spec.voiceoverLanguageStrings[lang],
            lines: [
              { time: tl.voiceover_windows[0], line: lines[0] },
              { time: tl.voiceover_windows[1], line: lines[1] },
            ],
          },
        },
        negative_prompt: neg.video_negative_prompt,
      };

      return { image_json, video_json };
    }

    it('passes validation for valid 9-panel ID and EN storyboards', () => {
      const idSb = buildValidStoryboard('07', 'ID');
      const resID = validateStoryboard({
        image_json: idSb.image_json,
        video_json: idSb.video_json,
        style_code: '07',
        voiceover_language: 'ID',
      });
      expect(resID.valid).toBe(true);

      const enSb = buildValidStoryboard('07', 'EN');
      const resEN = validateStoryboard({
        image_json: enSb.image_json,
        video_json: enSb.video_json,
        style_code: '07',
        voiceover_language: 'EN',
      });
      expect(resEN.valid).toBe(true);
    });

    it('detects mismatched duration and missing panels', () => {
      const sb = buildValidStoryboard('07', 'ID');
      sb.video_json.duration_seconds = 15; // Mismatch with 10s timeline
      const res = validateStoryboard({
        image_json: sb.image_json,
        video_json: sb.video_json,
        style_code: '07',
        voiceover_language: 'ID',
      });
      expect(res.valid).toBe(false);
      expect(res.checks.some(c => c.id === 'video.duration' && c.status === 'fail')).toBe(true);
    });

    it('validates silent NONE voiceover mode cleanly with empty lines and no voiceover negative', () => {
      const silentNeg = composeNegativePrompts({
        styleCode: '04',
        voiceoverLanguage: 'NONE',
        categoryId: 'stickman',
        includeVoiceover: false,
      });
      const sb = buildValidStoryboard('04', 'ID');
      sb.image_json.negative_prompt = silentNeg.image_negative_prompt;
      sb.video_json.negative_prompt = silentNeg.video_negative_prompt;
      sb.video_json.audio_design.voiceover.lines = [];
      const resSilent = validateStoryboard({
        image_json: sb.image_json,
        video_json: sb.video_json,
        style_code: '04',
        voiceover_language: 'NONE',
        include_voiceover: false,
      });
      expect(resSilent.valid).toBe(true);
    });

    it('passes 30s human-character storyboard with 0 errors and 0 warnings even when voice_profile and panel_durations are omitted', () => {
      const humanAnchor =
        'Young Indonesian woman in her twenties wearing sage-green linen blazer over white silk camisole holding frosted 30ml glass serum bottle with gold dropper';
      const tl30 = buildTimeline([3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0]);
      const neg24 = composeNegativePrompts({ styleCode: '24', voiceoverLanguage: 'ID' });
      const sb = buildValidStoryboard('24', 'ID');

      sb.image_json.global_consistency.anchor_description = humanAnchor;
      sb.image_json.panels = sb.image_json.panels.map((p, i) => ({
        ...p,
        description: `${humanAnchor}. Scene ${i + 1}: ${p.beat} in sunlit editorial studio.`,
      }));
      sb.image_json.negative_prompt = `${neg24.image_negative_prompt}, no added, fabricated, garbled, misspelled, or unintended overlay text`;

      sb.video_json.duration_seconds = 30;
      sb.video_json.task = 'image-to-video, single continuous 30-second video built from the 9-panel storyboard grid; panels become sequential scenes';
      sb.video_json.consistency_lock = humanAnchor;
      sb.video_json.timeline = tl30.slots.map((slot, i) => ({
        frame_ref: `panel ${i + 1}`,
        time: slot,
        action: `${humanAnchor} — graceful natural hand motion showcasing serum bottle in beat ${i + 1}.`,
        camera_move: 'subtle dolly push-in',
        motion_intensity: 'medium',
        transition_to_next: i === 8 ? 'end' : 'smooth cut',
        audio: 'SFX: delicate glass clink',
      }));
      sb.video_json.on_screen_text.placements = [
        { appears_at: tl30.slots[0], text: 'Segar Setiap Pagi', animation: 'fade' },
      ];
      sb.video_json.audio_design.voiceover.lines = [
        { time: tl30.voiceover_windows[0], line: 'Kulit cerah lembap alami sejak tetes pertama' },
        { time: tl30.voiceover_windows[1], line: 'Saatnya rawat wajahmu dengan kemewahan lembut' },
      ];
      sb.video_json.negative_prompt = `${neg24.video_negative_prompt}, no newly generated text artifacts, no product morphing`;

      // Call validateStoryboard WITHOUT voice_profile and WITHOUT panel_durations (exact ChatGPT MCP call pattern)
      const res30 = validateStoryboard({
        image_json: sb.image_json,
        video_json: sb.video_json,
        style_code: '24_quiet_luxury_editorial',
        voiceover_language: 'ID',
      });
      expect(res30.valid).toBe(true);
      expect(res30.summary.errors).toBe(0);
      expect(res30.summary.warnings).toBe(0);
    });

    it('canonicalizeStoryboardPair auto-locks verbatim anchor_description, REF_OUTFIT_3QV_01 IDs, negative_prompt, and voice_profile to 0 errors & 0 warnings', () => {
      const tl30 = buildTimeline([3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0]);
      const base = buildValidStoryboard('01', 'ID');
      const fullAnchor =
        'Indonesian hijab female model in her twenties with warm olive skin wearing emerald silk gamis dress with pearl cuff buttons';

      // Simulate imperfect LLM output: paraphrased/missing anchor in panels & timeline, object refs in video, missing style/lang negatives
      base.image_json.style = 'Ultra photorealistic cinematic'; // bare label that previously failed image.style
      base.image_json.global_consistency.anchor_description = fullAnchor;
      base.image_json.ingredients_references = [
        { id: 'REF_OUTFIT_3QV_01', description: '3QV fused reference sheet', used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
        { id: 'REF_PRODUCT_01', description: 'Emerald silk gamis photo', used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
      ];
      base.image_json.panels = base.image_json.panels.map((p, idx) => ({
        ...p,
        description: `Model walks gracefully in sunlit courtyard for beat ${idx + 1}.`, // missing verbatim anchor!
      }));
      base.image_json.negative_prompt = 'no blurry panels'; // incomplete negative prompt!

      base.video_json.duration_seconds = 30;
      base.video_json.consistency_lock = 'Emerald gamis model'; // mismatched consistency_lock!
      base.video_json.ingredients_references = base.image_json.ingredients_references; // objects instead of string IDs!
      base.video_json.on_screen_text.placements = []; // un-synced overlays!
      base.video_json.timeline = tl30.slots.map((slot, idx) => ({
        frame_ref: `panel ${idx + 1}`,
        time: slot,
        action: `Silk fabric sways gently in slow motion during beat ${idx + 1}.`, // missing verbatim anchor!
        camera_move: 'tracking shot',
        motion_intensity: 'medium',
        transition_to_next: idx === 8 ? 'end' : 'dissolve',
        audio: 'SFX: soft silk rustle',
      }));
      base.video_json.audio_design.voiceover.language =
        'Bahasa Indonesia (Indonesian ONLY — native Indonesian speaker, do NOT speak English)';
      base.video_json.audio_design.voiceover.lines = [
        { time: '1.1s-3.3s', line: 'Anggun berkilau lembut di setiap langkahmu' },
        { time: '6.6s-8.8s', line: 'Miliki koleksi eksklusif kami hari ini' },
      ];
      base.video_json.negative_prompt = 'no watermark'; // incomplete video negative prompt!

      const synced = canonicalizeStoryboardPair({
        image_json: base.image_json,
        video_json: base.video_json,
        style_code: '01_cinematic_realistic',
        style_description: '35mm ARRI Alexa lens, natural skin texture, volumetric daylight',
        voiceover_language: 'ID',
        panel_durations: tl30.panel_durations,
      });

      // Existing scene descriptions are preserved AFTER the verbatim anchor
      expect(synced.image_json.panels.every((p) => p.description.startsWith(fullAnchor))).toBe(true);
      expect(synced.image_json.panels[0].description).toContain('Model walks gracefully in sunlit courtyard');
      expect(synced.video_json.consistency_lock).toBe(fullAnchor);
      expect(synced.video_json.timeline.every((t) => t.action.startsWith(fullAnchor))).toBe(true);
      expect(synced.video_json.ingredients_references).toEqual(['REF_OUTFIT_3QV_01', 'REF_PRODUCT_01']);

      const report = validateStoryboard({
        image_json: synced.image_json,
        video_json: synced.video_json,
        style_code: synced.style_code,
        voiceover_language: synced.voiceover_language,
        voice_profile: synced.voice_profile,
        panel_durations: synced.panel_durations,
      });
      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
      expect(report.summary.warnings).toBe(0);
    });
  });

  describe('4. Cryptographic Security Engine (crypto.mjs)', () => {
    it('computes and verifies PKCE S256 challenges', () => {
      const verifier = 'E9Melhoa2OwvFrGMTJguCH5rtG6j344-93_375T5_ad8';
      const challenge = pkceS256(verifier);
      expect(challenge).toBeTruthy();
      expect(typeof challenge).toBe('string');
      expect(pkceS256(verifier)).toBe(challenge);
    });

    it('signs and verifies JWT tokens with HS256', () => {
      const secret = 'super_secret_test_key_32_characters_long!';
      const nowSec = Math.floor(Date.now() / 1000);
      const payload = { sub: 'user_123', aud: 'https://api.fixprom.com/mcp', exp: nowSec + 60 };

      const token = signJwt(payload, secret, 'access');
      expect(token).toBeTruthy();

      const decoded = verifyJwt(token, secret, 'access');
      expect(decoded.sub).toBe('user_123');
      expect(decoded.aud).toBe('https://api.fixprom.com/mcp');
    });

    it('rejects expired or tampered JWTs', () => {
      const secret = 'super_secret_test_key_32_characters_long!';
      const nowSec = Math.floor(Date.now() / 1000);
      const expiredPayload = { sub: 'user_abc', exp: nowSec - 10 };
      const expiredToken = signJwt(expiredPayload, secret, 'access');
      expect(() => verifyJwt(expiredToken, secret, 'access')).toThrow(/token_expired/);

      const validPayload = { sub: 'user_xyz', exp: nowSec + 60 };
      const validToken = signJwt(validPayload, secret, 'access');
      const tampered = validToken.slice(0, -4) + 'abcd';
      expect(() => verifyJwt(tampered, secret, 'access')).toThrow(/token_signature/);
    });

    it('enforces the click-first two-project flow and automated defaults in spec.json', () => {
      const q1 = spec.sections.intake_step1_questions;
      expect(q1).toContain('Click-First Project Wizard');
      expect(q1).toContain('Proyek Produk Iklan');
      expect(q1).toContain('Cinematic Storyboard');
      expect(q1).toContain('clickable');
      expect(q1).toContain('Never ask the user to pick a named AI model');
      expect(q1).not.toContain('ONE single quick-pick message');
      expect(spec.sections.intake_step2_path_inputs).toContain('flowstoryboard_prepare_blueprint');
      expect(spec.sections.intake_step2_path_inputs).toContain('Automated Production Defaults');
    });

    it('performs timing-safe string comparison', () => {
      expect(safeEqual('secret_token_12345', 'secret_token_12345')).toBe(true);
      expect(safeEqual('secret_token_12345', 'secret_token_12346')).toBe(false);
      expect(safeEqual('short', 'longer_string')).toBe(false);
    });
  });

  describe('5. Product Ad Model Gallery & OUTFIT_3_QUARTER_VIEW (product-ad-models.mjs)', () => {
    it('exposes 9 curated Indonesian studio models with gender labels, 2 hijab females, and preview portraits', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      expect(AI_MODEL_GALLERY.length).toBe(9);
      expect(listProductAdModels('female').length).toBe(7);
      expect(listProductAdModels('male').length).toBe(2);

      const hijabModels = AI_MODEL_GALLERY.filter((m) => m.hijab === true);
      expect(hijabModels.length).toBe(2);
      expect(hijabModels.every((m) => m.gender === 'Female')).toBe(true);

      for (const m of AI_MODEL_GALLERY) {
        expect(m.genderLabel).toBe(m.gender === 'Female' ? 'Wanita' : 'Pria');
        expect(m.ethnicity).toContain('Indonesia');
        expect(m.previewImage.split('?')[0]).toBe(`/previews/models/${m.id}.jpg`);
        const diskPath = path.resolve(process.cwd(), 'public', m.previewImage.split('?')[0].replace(/^\//, ''));
        expect(fs.existsSync(diskPath)).toBe(true);
      }
    });

    it('recommends top 3 models matching product category and brand vibe', () => {
      const recs = recommendProductAdModels({
        productCategory: 'skincare',
        brandVibe: 'natural eco',
        genderPreference: 'female',
      });
      expect(recs.length).toBe(3);
      expect(recs[0].gender).toBe('Female');
      expect(recs[0].matchScore).toBeGreaterThan(20);
    });

    it('activates OUTFIT 3 QUARTER VIEW exclusively for Fashion Product Ads WITH Model and embeds REF_OUTFIT_3QV_01 into CODE BLOCK 1', () => {
      // Fashion Product Ad WITH Model -> activates OUTFIT 3 QUARTER VIEW + embeds directly into CODE BLOCK 1
      expect(isFashionProductCategory('4', 'Gamis Silk')).toBe(true);
      expect(isFashionProductCategory('1', 'MatchaGlow Serum')).toBe(false);

      const fashionDir = buildProductAdDirective({
        isAd: true,
        includeModel: true,
        modelId: 'f_04',
        productCategory: '4',
        imageBRef: 'Emerald green silk dress with pearl buttons',
        productKeyFeatures: ['Breathable silk', 'Tailored waist'],
        ctaText: 'Beli Sekarang',
        productOrTitle: 'Gamis Silk Emerald',
      });
      expect(fashionDir.useModel).toBe(true);
      expect(fashionDir.isFashionAd).toBe(true);
      expect(fashionDir.outfit3QuarterView?.prompt).toBe(OUTFIT_3QV_VERBATIM_PROMPT);
      expect(fashionDir.directiveText).toContain('DO NOT OUTPUT A SEPARATE CODE BLOCK 0');
      expect(fashionDir.ingredientsReferences.some((r) => r.id === 'REF_OUTFIT_3QV_01')).toBe(true);

      // Non-fashion Product Ad (Skincare) -> NO OUTFIT 3 QUARTER VIEW
      const skincareDir = buildProductAdDirective({
        isAd: true,
        includeModel: true,
        modelId: 'f_02',
        productCategory: '1',
        imageBRef: 'Frosted glass green tea serum bottle 30ml with gold dropper',
        productKeyFeatures: ['Niacinamide 10%', 'Instant glow'],
        ctaText: 'Beli Sekarang',
        productOrTitle: 'MatchaGlow Serum',
      });
      expect(skincareDir.useModel).toBe(true);
      expect(skincareDir.isFashionAd).toBe(false);
      expect(skincareDir.outfit3QuarterView).toBeNull();
      expect(skincareDir.ingredientsReferences.some((r) => r.id === 'REF_OUTFIT_3QV_01')).toBe(false);
      expect(skincareDir.ingredientsReferences.length).toBe(2);

      // Non-commercial DB category -> NO OUTFIT 3 QUARTER VIEW
      const dbCatDir = buildProductAdDirective({
        isAd: false,
        includeModel: true,
        modelId: 'f_04',
        imageBRef: 'Botol Saus Sambal Nusantara 350ml',
        productCategory: 'Memasak & Resep Viral',
        productOrTitle: 'Sambal Nusantara',
      });
      expect(dbCatDir.isFashionAd).toBe(false);
      expect(dbCatDir.outfit3QuarterView).toBeNull();
    });

    it('supports product-only mode without human model', () => {
      const dir = buildProductAdDirective({
        isAd: true,
        includeModel: false,
        imageBRef: 'Matte black espresso tumbler',
        productOrTitle: 'AeroMug Pro',
      });
      expect(dir.useModel).toBe(false);
      expect(dir.activeModel).toBeNull();
      expect(dir.directiveText).toContain('PRODUCT-ONLY MODE');
      expect(dir.ingredientsReferences.length).toBe(1);
    });

    it('validates upload rules, sanitizes admin gallery overrides, and merges custom models cleanly', () => {
      expect(AI_MODEL_UPLOAD_RULES.maxFileBytes).toBe(2 * 1024 * 1024);
      expect(AI_MODEL_UPLOAD_RULES.minWidth).toBe(400);
      expect(AI_MODEL_UPLOAD_RULES.minHeight).toBe(400);

      expect(isValidGalleryPreviewImage('/previews/models/f_01.jpg')).toBe(true);
      expect(isValidGalleryPreviewImage('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
      expect(isValidGalleryPreviewImage('javascript:alert(1)')).toBe(false);
      expect(isValidGalleryPreviewImage('https://127.0.0.1/evil.jpg')).toBe(false);

      const clean = normalizeGalleryOverrides({
        unknown_slot: { label: 'Hacked' },
        f_01: {
          label: 'Tiara — Modest Nusantara',
          hijab: true,
          gender: 'Female',
          previewImage: 'data:image/jpeg;base64,/9j/4AAQ',
        },
        f_02: {
          previewImage: 'http://insecure.local/x.png',
        },
      });
      expect(clean.unknown_slot).toBeUndefined();
      expect(clean.f_02).toBeUndefined();
      expect(clean.f_01).toEqual({
        label: 'Tiara — Modest Nusantara',
        hijab: true,
        previewImage: 'data:image/jpeg;base64,/9j/4AAQ',
      });

      const merged = mergeGalleryModels(clean);
      const tiara = merged.find((m) => m.id === 'f_01');
      expect(tiara.label).toBe('Tiara — Modest Nusantara');
      expect(tiara.hijab).toBe(true);
      expect(tiara.genderLabel).toBe('Wanita');
      expect(tiara.isOverridden).toBe(true);
      expect(merged.find((m) => m.id === 'm_01').isOverridden).toBe(false);
    });
  });

  describe('6. ChatGPT MCP UI Widget (chatgpt-product-widget.mjs)', () => {
    it('exposes official OpenAI Apps SDK resource metadata and valid dark-mode HTML/JS widget without external CDNs', () => {
      const meta = getProductAdToolMeta();
      expect(PRODUCT_AD_WIDGET_URI).toBe('ui://widget/product-ad-form.html');
      expect(PRODUCT_AD_WIDGET_MIME).toBe('text/html;profile=mcp-app');
      expect(meta['openai/outputTemplate']).toBe(PRODUCT_AD_WIDGET_URI);
      expect(meta.ui.resourceUri).toBe(PRODUCT_AD_WIDGET_URI);

      const html = buildProductAdWidgetHtml([{ id: '01_cinematic_realistic', name: 'Ultra Photorealistic' }]);
      expect(html).not.toContain('cdn.tailwindcss.com');
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).toContain('id="media-file-input"');
      expect(html).toContain('id="ratio-grid"');
      expect(html).toContain("ratio: '4:5'");
      expect(html).toContain('chatgptWidgetSubmit');
      expect(html).toContain('window.openai.uploadFile');
      expect(html).toContain('window.openai.sendFollowUpMessage');
      expect(html).toContain('f_01');
      expect(html).toContain('f_07');
      expect(html).toContain('m_02');

      expect(spec.aspectRatios).toContain('4:5');

      const match = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(match).toBeTruthy();
      expect(() => new Function(match[1])).not.toThrow();
      expect(html).toContain('id="brand-pills"');
      expect(html).toContain('id="feature-pills"');
      expect(html).toContain('id="cta-pills"');
    });

    it('exposes click-first FlowStoryboard workflow widget without external CDNs and parses cleanly', () => {
      const meta = getFlowStoryboardToolMeta();
      expect(FLOWSTORYBOARD_WIDGET_URI).toBe('ui://widget/flowstoryboard-workflow.html');
      expect(FLOWSTORYBOARD_WIDGET_MIME).toBe('text/html;profile=mcp-app');
      expect(meta['openai/outputTemplate']).toBe(FLOWSTORYBOARD_WIDGET_URI);
      expect(meta.ui.resourceUri).toBe(FLOWSTORYBOARD_WIDGET_URI);

      const html = buildFlowStoryboardWidgetHtml(
        [{ id: '01_edukasi', name: 'Edukasi', description: 'Konten edukatif' }],
        [{ id: '01_cinematic_realistic', name: 'Ultra Photorealistic' }],
      );
      expect(html).not.toContain('cdn.tailwindcss.com');
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).toContain('id="topic-pills"');
      expect(html).toContain('id="dur-pills"');
      expect(html).toContain('id="ratio-pills"');
      expect(html).toContain('id="vo-pills"');
      expect(html).toContain('id="cta-pills"');
      expect(html).toContain('id="mood-pills"');
      expect(html).toContain('id="product-ad-studio"');
      expect(html).toContain('id="wf-cta-pills"');
      expect(html).toContain('window.openai.sendFollowUpMessage');
      expect(html).toContain('ui/initialize');
      expect(html).toContain('ui/notifications/initialized');
      expect(html).toContain('ui/message');
      expect(html).toContain('ui/notifications/size-changed');
      expect(html).toContain('tools/call');
      expect(html).toContain('ui/update-model-context');

      // Ensure zero duplicate element IDs across unified Product Ad + Cinematic Studio DOM
      const wfDom = html.split('<script>')[0];
      const idMatches = [...wfDom.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(idMatches).size).toBe(idMatches.length);

      const match = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(match).toBeTruthy();
      expect(() => new Function(match[1])).not.toThrow();
    });

    it('includes MCP Apps ui/initialize handshake, Canvas preview fallback, verbatim OUTFIT 3 QUARTER VIEW, and zero-LLM-quota blueprint execution', () => {
      const html = buildProductAdWidgetHtml([{ id: '01_cinematic_realistic', name: 'Ultra Photorealistic' }]);
      expect(html).toContain('ui/initialize');
      expect(html).toContain('ui/notifications/initialized');
      expect(html).toContain('ui/message');
      expect(html).toContain('ui/notifications/tool-result');
      expect(html).toContain('tools/call');
      expect(html).toContain('ui/update-model-context');
      expect(html).toContain('prev-canvas');
      expect(html).toContain('drawBitmapToCanvas');
      expect(html).toContain('createImageBitmap');
      expect(html).toContain('flowstoryboard_prepare_blueprint');
      expect(html).toContain('KODE BLOK 0 (OUTFIT 3 QUARTER VIEW');
      expect(html).toContain('WAJIB KODE BLOK 1');
      expect(html).toContain('pixel_exact_lock');
      expect(html).not.toContain('db-cat-select');
      expect(html).toContain('27 Gaya Visual');
      expect(html).toContain('ad-style-grid');
      expect(html).toContain('22_dark_noir_mystery');
      expect(html).toContain('26_korean_webtoon');
      expect(html).toContain('style_product_calibration');
      expect(html).toContain('buildUniversalOutfit3qvClient');
      expect(html).toContain('ARRI Alexa 65 with 35mm Prime Lens');
      expect(html).not.toContain("callTool('flowstoryboard_pro'");

      const adDom = html.split('<script>')[0];
      const idMatches = [...adDom.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(idMatches).size).toBe(idMatches.length);

      const sheet = buildOutfit3QuarterViewPrompt({ image1FaceRef: 'Face Ref', image2OutfitRef: 'Dress Ref' });
      expect(sheet.prompt).toBe(OUTFIT_3QV_VERBATIM_PROMPT);
      expect(sheet.prompt).toContain('• Image 1 = The character\'s FACE reference');
      expect(sheet.prompt).toContain('• Image 2 = The OUTFIT / DRESS reference');
      expect(sheet.prompt).toContain('PURE SOLID WHITE background (#FFFFFF)');
    });

    it('renders OAuth authorize HTML without uninterpolated template placeholders', () => {
      const cleanHtml = renderForm({
        client_id: 'cid_123',
        redirect_uri: 'https://chatgpt.com/aip/plugin/oauth/callback',
        state: 'st_abc',
        code_challenge: 'cc_xyz',
        code_challenge_method: 'S256',
      });
      expect(cleanHtml).not.toContain('${');
      expect(cleanHtml).not.toContain('class="error"');
      expect(cleanHtml).toContain('value="https://chatgpt.com/aip/plugin/oauth/callback"');

      const errHtml = renderForm({ redirect_uri: 'https://chatgpt.com/cb' }, 'API Key tidak valid');
      expect(errHtml).not.toContain('${');
      expect(errHtml).toContain('class="error"');
      expect(errHtml).toContain('API Key tidak valid');
    });
  });

  describe('7. Click-First MCP Project Wizard', () => {
    it('exposes a widget resource with exactly two initial project buttons and no parameter forms', () => {
      const meta = getMcpProjectWizardToolMeta();
      expect(MCP_PROJECT_WIZARD_URI).toBe('ui://widget/flowstoryboard-project-wizard.html');
      expect(MCP_PROJECT_WIZARD_MIME).toBe('text/html;profile=mcp-app');
      expect(meta['openai/outputTemplate']).toBe(MCP_PROJECT_WIZARD_URI);
      expect(meta.ui.resourceUri).toBe(MCP_PROJECT_WIZARD_URI);
      expect(meta['openai/widgetAccessible']).toBe(true);

      const html = buildMcpProjectWizardHtml();
      expect(html).not.toContain('cdn.tailwindcss.com');
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).toContain("card('Proyek Produk Iklan'");
      expect(html).toContain("card('Cinematic Storyboard'");
      expect(html).toContain("card('Dengan model manusia'");
      expect(html).toContain("card('Tanpa model manusia'");
      expect(html).toContain("bridge.callTool('generate_viral_ideas',{})");
      expect(html).not.toContain('product_ad_list_models');
      expect(html).not.toContain('product_ad_recommend_models');
      expect(html).not.toContain('AI Model Gallery');
      expect(html).not.toContain('f_01');
      expect(html).not.toMatch(/<input\b|<select\b|<textarea\b/i);
      expect(html).toContain('OUTFIT 3 QUARTER VIEW');
      expect(html).toContain('flowstoryboard_prepare_blueprint');
      expect(html).toContain('window.openai.sendFollowUpMessage');

      const body = html.split('<script>')[0];
      const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      const script = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(script).toBeTruthy();
      expect(() => new Function(script[1])).not.toThrow();
    });

    it('enforces Hybrid 3-Click MCP v2.7.0 (Quick Studio Widget + 2-level category groups + smart style defaults + Gemini 1-click builder) in api/mcp.js & api/v1-tools.js', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const mcpSource = fs.readFileSync(path.resolve(process.cwd(), 'api/mcp.js'), 'utf-8');
      const v1ToolsSource = fs.readFileSync(path.resolve(process.cwd(), 'api/v1-tools.js'), 'utf-8');
      const openApiSource = fs.readFileSync(path.resolve(process.cwd(), 'public/fixprom-openapi.json'), 'utf-8');
      const devToolsSource = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/developer-tools-page.tsx'), 'utf-8');
      const geminiRunnerSource = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/gemini-runner-page.tsx'), 'utf-8');

      // Verify all 24 official categories are mapped with Indonesian names + grouped into 6 sections
      const groupedCatIds = new Set(MCP_CATEGORY_GROUPS.flatMap((g) => g.categoryIds));
      expect(groupedCatIds.size).toBe(24);
      expect(MCP_ALL_24_CATEGORIES.length).toBe(24);
      expect(Object.keys(MCP_CATEGORY_STYLE_MAP).length).toBe(24);

      const groupedCatalog = buildGroupedCategoriesCatalog();
      expect(groupedCatalog.length).toBe(6);
      expect(groupedCatalog.reduce((acc, g) => acc + g.categories.length, 0)).toBe(24);

      const restorationDefaults = resolveMcpCategorySmartDefaults('satisfying-restoration');
      expect(restorationDefaults.visualStyleId).toBe('23_macro_asmr_culinary');
      expect(restorationDefaults.voiceoverLanguage).toBe('NONE');
      expect(restorationDefaults.alternatives).toHaveLength(2);

      // Verify ALL 24 categories (grouped cleanly) are shown on initial load & when clicking Storytelling (NEVER auto-skipping!)
      const step1Text = buildGuidedQuickPickStepText({});
      expect(step1Text).toContain('Pilih 1 dari 24 Kategori Konten');
      expect(step1Text).toContain('Perjalanan Waktu & POV Sejarah');
      expect(step1Text).toContain('Animasi Stickman');
      expect(step1Text).toContain('howto-productivity');
      expect(step1Text).toContain('DILARANG KERAS AUTO-SKIP KATEGORI');

      const storytellingGroupText = buildGuidedQuickPickStepText({ groupId: 'storytelling' });
      expect(storytellingGroupText).toContain('Storytelling & Hiburan Viral');
      expect(storytellingGroupText).toContain('time-travel');
      expect(storytellingGroupText).toContain('howto-cooking');
      expect(storytellingGroupText).toContain('DILARANG KERAS AUTO-SKIP KATEGORI');

      const step3Text = buildGuidedQuickPickStepText({ categoryId: 'time-travel' });
      expect(step3Text).toContain('25_imax_epic_historical');
      expect(step3Text).toContain('Alternatif cocok');

      // Verify 3-Click Quick Studio MCP App Widget HTML is CSP-clean, syntax-valid, and duplicate-ID free
      const quickMeta = getMcpQuickStudioToolMeta();
      expect(MCP_QUICK_STUDIO_URI).toBe('ui://widget/flowstoryboard-quick-studio.html');
      expect(MCP_QUICK_STUDIO_MIME).toBe('text/html;profile=mcp-app');
      expect(quickMeta['openai/outputTemplate']).toBe(MCP_QUICK_STUDIO_URI);
      expect(quickMeta.ui.resourceUri).toBe(MCP_QUICK_STUDIO_URI);
      const quickHtml = buildMcpQuickStudioHtml({ styles: [{ id: '01_cinematic_realistic', name: '01 — Cinematic' }] });
      expect(quickHtml).not.toContain('cdn.tailwindcss.com');
      expect(quickHtml).not.toContain('fonts.googleapis.com');
      const quickBody = quickHtml.split('<script>')[0];
      const quickIds = [...quickBody.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(quickIds).size).toBe(quickIds.length);
      const quickScript = quickHtml.match(/<script>([\s\S]*?)<\/script>/);
      expect(quickScript).toBeTruthy();
      expect(() => new Function(quickScript[1])).not.toThrow();

      expect(mcpSource).toContain("name: 'start_flowstoryboard'");
      expect(mcpSource).toContain("name: 'start_product_ad'");
      expect(mcpSource).toContain("name: 'product_ad_list_models'");
      expect(mcpSource).toContain("name: 'product_ad_recommend_models'");
      expect(mcpSource).toContain("name: 'list_categories'");
      expect(mcpSource).toContain("name: 'get_flowstoryboard_styles'");
      expect(mcpSource).toContain("name: 'list_visual_styles'");
      expect(mcpSource).toContain("name: 'list_time_travel_locations'");
      expect(mcpSource).toContain("name: 'render_storyboard_image'");
      expect(mcpSource).toContain("version: '2.8.0'");
      expect(mcpSource).toContain('useReferenceBundle');
      expect(mcpSource).toContain('MCP_QUICK_STUDIO_URI');
      expect(mcpSource).toContain('buildMcpQuickStudioHtml');
      expect(mcpSource).toContain('buildGuidedQuickPickStepText');
      expect(mcpSource).toContain('REF_OUTFIT_3QV_01');
      expect(mcpSource).toContain("'4:5'");
      expect(mcpSource).not.toMatch(/Cursor|Windsurf/);

      expect(v1ToolsSource).toContain("action === 'list_time_travel_locations'");
      expect(v1ToolsSource).toContain("action === 'render_storyboard_image'");
      expect(v1ToolsSource).toContain('isStageDirectionNotDialogue');
      expect(v1ToolsSource).toContain('STORYBOARD_BUNDLE_CREDIT_COST');

      expect(openApiSource).toContain('"version": "2.7.0"');
      expect(openApiSource).toContain('"imax_epic_historical"');
      expect(openApiSource).toContain('"list_time_travel_locations"');

      expect(devToolsSource).not.toMatch(/Cursor|Windsurf|CursorTab/);
      expect(devToolsSource).toContain("id: 'gemini'");
      expect(devToolsSource).toContain('GeminiTab');
      expect(geminiRunnerSource).toContain('Pilih Parameter 1-Klik');
      expect(geminiRunnerSource).toContain('Alur Pilihan Singkat 3 Langkah');
    });
  });

  describe('8. Per-Panel Paired Prompts (Image + Video + VO + Negatives) & Scenic-Aesthetic Smooth Transitions', () => {
    const sampleAnchor =
      'Young Indonesian female traveler Nadia, 25 years old, warm olive skin, shoulder-length dark hair, wearing terracotta batik kebaya shawl with brass brooch across all nine frames';

    const makeSamplePair = () => {
      const img = structuredClone(spec.templates.image_json);
      img.style = 'Ultra photorealistic cinematic — natural golden hour volumetric lighting and 35mm depth';
      img.aspect_ratio = '9:16';
      img.global_consistency = {
        anchor_description: sampleAnchor,
        color_palette: '#FAF8F5, #B85D14, #2D3A2E',
        lighting: 'Warm misty sunrise golden-hour rays',
        environment: 'Misty highland wooden tea terrace overlooking volcanic valley',
      };
      img.ingredients_references = [
        {
          id: 'REF_CHARACTER_01',
          description: sampleAnchor,
          used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        },
      ];
      img.panels = Array.from({ length: 9 }, (_, i) => ({
        panel: i + 1,
        beat: `Story Beat ${i + 1}`,
        shot_type: i % 2 === 0 ? 'Wide Shot' : 'Medium Close-Up',
        camera: '35mm eye-level slow glide',
        description: `Scene moment ${i + 1} overlooking the misty terrace.`,
      }));

      const vid = structuredClone(spec.templates.video_json);
      vid.style = img.style;
      vid.aspect_ratio = '9:16';
      vid.timeline = vid.timeline.map((t, i) => ({
        ...t,
        frame_ref: `panel ${i + 1}`,
        action: `Gentle movement across beat ${i + 1}.`,
        camera_move: i === 2 ? 'fast whip pan right' : 'hard handheld shake',
        motion_intensity: 'high',
        transition_to_next: i === 8 ? 'end' : 'hard cut',
        audio: 'SFX: Gentle morning mountain wind and distant birds',
      }));
      return { img, vid };
    };

    it('generates paired per-panel Image + Video + Voiceover + Negative prompts for all 9 panels with character & story continuity', () => {
      const { img, vid } = makeSamplePair();
      const synced = canonicalizeStoryboardPair({
        image_json: img,
        video_json: vid,
        style_code: '01',
        voiceover_language: 'ID',
        include_voiceover: true,
        panel_durations: [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
      });

      const panelVos = Array.from(
        { length: 9 },
        (_, i) => `Kalimat narasi cerita panjang bagian ke-${i + 1} yang konsisten.`
      );

      const bundle = buildPerClipVideoPrompts(
        {
          imageJson: synced.image_json,
          videoJson: synced.video_json,
          panelVoiceovers: panelVos,
        },
        {
          visualStyle: synced.image_json.style,
          aspectRatio: '9:16',
          targetModel: 'google-veo-3-1',
          characterAnchor: sampleAnchor,
          voiceoverLanguage: 'ID',
        }
      );

      expect(bundle.panelPrompts).toHaveLength(9);
      expect(bundle.copyAllImagePrompts).toContain('PANEL 01');
      expect(bundle.copyAllImagePrompts).toContain('PANEL 09');
      expect(bundle.copyAllVideoPrompts).toContain('PANEL 01');
      expect(bundle.copyAllVideoPrompts).toContain('PANEL 09');

      bundle.panelPrompts.forEach((p, idx) => {
        expect(p.panelCode).toBe(`PANEL 0${idx + 1}`);
        // 1. Standalone Single-Frame Image Prompt with verbatim anchor & continuity bridge
        expect(p.imagePrompt).toContain('Single Full-Frame Still Image');
        expect(p.imagePrompt).toContain(sampleAnchor);
        expect(p.imagePrompt).toContain('REF_CHARACTER_01');
        if (idx > 0) {
          expect(p.imagePrompt).toContain(`Seamless continuation from Panel 0${idx}`);
        }
        // 2. Single-Frame Image Negative Prompt (strips grid-only rules, forbids split-screen/grids)
        expect(p.imageNegativePrompt).toContain('no multi-panel grid');
        expect(p.imageNegativePrompt).toContain('no split-screen collage');
        expect(p.imageNegativePrompt).not.toContain('no more than 9 panels');
        // 3. Paired I2V Video Prompt + Per-Panel Voiceover + Video Negative Prompt
        expect(p.videoPrompt).toContain(`Source: Generated PANEL 0${idx + 1} Image`);
        expect(p.videoPrompt).toContain(sampleAnchor);
        expect(p.voiceover).toBe(panelVos[idx]);
        expect(p.voiceoverDisplay).toContain(panelVos[idx]);
        expect(p.videoPrompt).toContain(panelVos[idx]);
        expect(p.videoNegativePrompt).toContain('no multi-panel split screen');
        expect(p.videoNegativePrompt).toContain('no morphing product shape');
      });
    });

    it('enforces smooth cross-dissolve & floating camera glide transitions strictly for scenic-aesthetic while passing validator with 0 errors & 0 warnings', () => {
      const { img, vid } = makeSamplePair();

      // 1. Category = scenic-aesthetic -> upgrades harsh cuts/whip-pans to smooth dissolves & floating glides
      const scenicSynced = canonicalizeStoryboardPair({
        image_json: img,
        video_json: vid,
        style_code: '01',
        voiceover_language: 'NONE',
        include_voiceover: false,
        panel_durations: [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
        category_id: 'scenic-aesthetic',
      });

      for (let i = 0; i < 8; i++) {
        const tr = scenicSynced.video_json.timeline[i].transition_to_next;
        expect(tr).toBe(SCENIC_SMOOTH_TRANSITIONS[i]);
        expect(tr).not.toMatch(/\b(hard cut|jump cut|whip)\b/i);
        expect(scenicSynced.video_json.timeline[i].camera_move).toContain('floating gimbal');
        expect(scenicSynced.video_json.timeline[i].motion_intensity).not.toBe('high');
      }
      expect(scenicSynced.video_json.timeline[8].transition_to_next).toBe('end');
      for (const negExtra of SCENIC_VIDEO_NEGATIVE_EXTRAS) {
        expect(scenicSynced.video_json.negative_prompt).toContain(negExtra);
      }

      const report = validateStoryboard({
        image_json: scenicSynced.image_json,
        video_json: scenicSynced.video_json,
        style_code: scenicSynced.style_code,
        voiceover_language: 'NONE',
        include_voiceover: false,
        panel_durations: scenicSynced.panel_durations,
        voiceover_windows: scenicSynced.voiceover_windows,
      });
      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
      expect(report.summary.warnings).toBe(0);

      // 2. Category != scenic-aesthetic (e.g. stickman) -> strictly isolated, keeps original cut transitions untouched
      const nonScenicSynced = canonicalizeStoryboardPair({
        image_json: img,
        video_json: vid,
        style_code: '11',
        voiceover_language: 'NONE',
        include_voiceover: false,
        panel_durations: [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
        category_id: 'stickman',
      });
      expect(nonScenicSynced.video_json.timeline[0].transition_to_next).toBe('hard cut');
      expect(nonScenicSynced.video_json.negative_prompt).not.toContain('no white gutter flashes between panels');
    });
  });
});
