// @ts-nocheck
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { resolveStoryboardCreditMode } from '../lib/studio-ux-guards';
import { calculateActionCredits } from '../stores/subscription-store';
import {
  buildTimeTravelDialogueDirective,
  buildTimeTravelVlogDirective,
} from '../lib/flowstoryboard/category-experience-engine.mjs';
import { buildTimeTravelLocationDirective, getTimeTravelLocationById } from '../data/time-travel-locations.mjs';
import {
  getPostEventDetail,
  isDrasticTimeTravelEvent,
} from '../lib/flowstoryboard/time-travel-events.mjs';
import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { alignTravelStory } from '../lib/flowstoryboard/time-travel-review.mjs';
import { buildPanelTimelineSpec } from '../lib/flowstoryboard/video-duration.mjs';
import { buildStaticFirstIdeasSystemPrompt, buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { executeTool } from '../../api/mcp.js';
import { developStoryFromIdea } from '../lib/ai-generator';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8');
const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

describe('Time Travel split billing', () => {
  it('always uses the 3-credit prompt-only storyboard for Time Travel, even when bundle mode is requested', () => {
    const base = { isReferenceBundleEnabled: true, isPaid: true, canAccessVisualBundle: true };
    expect(resolveStoryboardCreditMode({ ...base, categoryId: 'time-travel' })).toEqual({
      activeBundleMode: false,
      storyboardAction: 'generate_storyboard',
      creditCost: 3,
      bundleImageRender: false,
    });
    expect(resolveStoryboardCreditMode({ ...base, isReferenceBundleEnabled: false, categoryId: 'time-travel' }))
      .toMatchObject({ creditCost: 3, activeBundleMode: false, bundleImageRender: false });
    expect(resolveStoryboardCreditMode({ ...base, categoryId: 'scenic-aesthetic' })).toMatchObject({
      creditCost: 15,
      activeBundleMode: true,
      storyboardAction: 'generate_storyboard_bundle',
      bundleImageRender: true,
    });
    expect(calculateActionCredits('generate_storyboard').totalCost).toBe(3);
    expect(calculateActionCredits('storyboard_render_medium').totalCost).toBe(15);
  });

  it('keeps the storyboard stage text-only and stores the host photo only for the later render', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    expect(page).toContain('categoryId: activeCategory.id');
    expect(page).toContain('const travelSpectacleMode = isTravel && isDrasticTimeTravelEvent');
    expect(page).toContain('const storyboardCost = isTravel ? 3 :');
    expect(page).toContain('Generate gambar storyboard tersedia terpisah setelah naskah siap · 15 kredit.');
    expect(page).toContain('Buat Storyboard {hasVisualBundleAccess && `(${activeStoryboardCost} kredit)`}');
    expect(page).toContain('modelReferenceImage: storedModelRef');
    expect(page).toContain('modelImage: isTravel ? undefined : activeModelImgDataUrl');
    expect(page).toContain('productReferenceImages: isTravel ? [] :');
    expect(page).not.toContain("Wajah dikunci 100%, pakaian menyesuaikan era/latar cerita.");

    const generator = read('src/lib/ai-generator.ts');
    expect(generator).toContain("const isTimeTravelStory = idea.categoryId === 'time-travel';");
    expect(generator).toContain('const effectiveModelImage = isTimeTravelStory ? undefined : options?.modelImage');
    expect(generator).toContain('...(isTimeTravelStory ? [] : idea?.productReferenceImages || []),');
    expect(generator).toContain('idea: isTimeTravelStory ? { ...idea, productReferenceImages: undefined } : idea,');
    expect(generator).toContain('...(params.categoryId === \'time-travel\' && params.timeTravelUserBrief');
  });

  it('forces the server develop_story handler to the text-only 3-credit path for Time Travel', () => {
    const api = read('api/generate.js');
    expect(api).toContain("const isTimeTravelStory = ideaCatId === 'time-travel';");
    expect(api).toContain("const refImgs = !isTimeTravelStory && Array.isArray(payload?.productReferenceImages)");
    expect(api).toContain('const wantsBundledImageRender = !isSingleSceneOnly && !isTimeTravelStory && payload?.bundleImageRender === true;');
    expect(api).toContain('const explicitStoryModel = !isTimeTravelStory && isSafeVisionImageSource(payload?.modelImage)');
    expect(api).toContain('timeTravelUserBrief = \'\',');
  });

  it('shows a separate 15-credit Generate Gambar Storyboard action and keeps the 15-credit re-render', () => {
    const panel = read('src/components/studio/StoryboardResultPanel.tsx');
    expect(panel).toContain('const isTimeTravelProject = currentProject.categoryId === \'time-travel\';');
    expect(panel).toContain('!isTimeTravelProject &&');
    expect(panel).toContain('Generate Gambar Storyboard (');
    expect(panel).toContain('openRouterActive ? 0 : 15');
    expect(panel).toContain('`Buat Ulang Storyboard (${regenerateCost} Kredit)`');
    expect(panel).toContain('Render Ulang (');
    expect(panel).toContain("if (!pendingRender && !openRouterActive && !hasSufficientCredits(15))");
    expect(panel).not.toContain('await deductCredits('); // credit settlement occurs in API, not result UI
    expect(panel).toContain('timeTravelUserBrief: travelStoryBrief');
    expect(panel).toContain('!isTimeTravelProject ? (');
    expect(panel).toContain('Gambar Storyboard Belum Dibuat');
  });

  it('does not send a Time Travel host photo to the text-model request', async () => {
    const fetchSpy = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ success: false, error: 'TEST_ONLY' }),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    try {
      await developStoryFromIdea(
        {
          id: 'idea-titanic',
          categoryId: 'time-travel',
          title: 'Malam di Titanic',
          hook: 'Titanic mulai miring.',
          premise: 'Host melihat dek miring satu menit setelah puncak.',
          synopsis: 'Host panik saat air naik.',
          storyBeats: [],
          conflict: 'Air naik.',
          ending: 'Host bertahan.',
          estimatedDuration: '30s',
          visualStyle: 'cinematic_realistic',
          platform: 'tiktok',
          suggestedLocation: 'Atlantik',
          saved: false,
          createdAt: new Date().toISOString(),
          modelReferenceImage: SAMPLE_PNG,
          productReferenceImage: SAMPLE_PNG,
          productReferenceImages: [SAMPLE_PNG],
          referenceLockMode: 'face_and_outfit',
          timeTravelLocationId: 'world_titanic_1912',
        } as any,
        9,
        'universal-neutral',
        'indonesian',
        {
          modelImage: SAMPLE_PNG,
          productImage: SAMPLE_PNG,
          duration: '30s',
          bundleImageRender: false,
          timeTravelLocationId: 'world_titanic_1912',
          cameraMode: 'auto',
        } as any
      ).catch(() => null);
      expect(fetchSpy).toHaveBeenCalled();
      const body = JSON.parse(String(fetchSpy.mock.calls[0][1].body));
      expect(body.action).toBe('develop_story');
      expect(body.payload.modelImage).toBeUndefined();
      expect(body.payload.productImage).toBeUndefined();
      expect(body.payload.coStarImage).toBeUndefined();
      expect(body.payload.productReferenceImages).toBeUndefined();
      expect(body.payload.idea.modelReferenceImage).toBeUndefined();
      expect(body.payload.idea.productReferenceImages).toBeUndefined();
      expect(body.payload.bundleImageRender).toBe(false);
      expect(body.payload.referenceLockMode).toBe('face_only_adaptive');
      expect(JSON.stringify(body)).not.toContain('data:image/');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Time Travel drastic-event spectacle and emotion rules', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('detects drastic catalog events and drastic custom briefs, but not peaceful visits', () => {
    for (const id of [
      'world_cretaceous_66m',
      'world_titanic_1912',
      'krakatau_selat_sunda_1883',
      'world_pompeii_79ad',
      'jakarta_pliocene',
      'future_jakarta_seawall_2090',
      'future_biak_spaceport_2115',
    ]) {
      expect(isDrasticTimeTravelEvent({ locationId: id })).toBe(true);
    }
    expect(isDrasticTimeTravelEvent({ locationId: 'future_mars_dawn' })).toBe(false);
    expect(isDrasticTimeTravelEvent({
      locationId: 'future_mars_dawn',
      customLocation: getTimeTravelLocationById('future_mars_dawn'),
    })).toBe(false);
    for (const brief of [
      'Gunung meletus di dekat desa',
      'Kapal tenggelam di tengah laut',
      'Badai tropis menghantam pesisir',
      'Perubahan cuaca ekstrem datang tiba-tiba',
      'Tsunami besar menyapu kota',
      'Ledakan besar terjadi di pelabuhan',
    ]) {
      expect(isDrasticTimeTravelEvent({ userBrief: brief })).toBe(true);
    }
    expect(isDrasticTimeTravelEvent({ userBrief: 'Liburan santai di pantai saat matahari tenggelam' })).toBe(false);
    expect(isDrasticTimeTravelEvent({ userBrief: 'Mengunjungi pasar tradisional dan mencoba makanan lokal' })).toBe(false);
    expect(isDrasticTimeTravelEvent({ customLocation: { titleId: 'Letusan gunung di pulau terpencil' } })).toBe(true);
    expect(getPostEventDetail({ userBrief: 'Titanik malam itu' })).toContain('15 April 1912');
    expect(getPostEventDetail({ locationId: 'future_mars_dawn' })).toBe('');
  });

  it('shows the actual defining change for drastic events only', () => {
    const titanic = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: 'world_titanic_1912',
      stage: 'storyboard',
    });
    expect(titanic).toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(titanic).toContain('hull visibly breaking into two sections');
    expect(titanic).not.toContain('Panel 6 is onset');
    const mars = buildTimeTravelLocationDirective({ categoryId: 'time-travel', locationId: 'future_mars_dawn', stage: 'storyboard' });
    expect(mars).not.toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(mars).toContain('Panel 6 is onset');
    const custom = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      userBrief: 'Perubahan cuaca ekstrem tiba-tiba di pesisir',
      stage: 'ideas',
    });
    expect(custom).toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(custom).toContain('Show the onset, an unmistakable physical peak');
  });

  it('adds panic/fear/anxiety dialogue direction and visual acting only for drastic events', () => {
    const context = { locationId: 'krakatau_selat_sunda_1883' };
    const vlog = buildTimeTravelVlogDirective('time-travel', 'story', 'auto', 9, context);
    const dialogue = buildTimeTravelDialogueDirective('time-travel', 'story', context);
    expect(vlog).toContain('ACTUAL DEFINING EVENT');
    expect(vlog).toContain('EMOTIONAL ACTING LOCK');
    expect(vlog).toContain('real fear, panic, anxiety or shock');
    expect(vlog).toContain('soaked, windblown, dusty, ashen');
    expect(vlog).toContain('7. Defining spectacle');
    expect(dialogue).toContain('DRASTIC EVENT EMOTIONAL DIRECTIVE');
    expect(dialogue).toContain('panic, fear, anxiety, shock');
    expect(dialogue).toContain('Keep the same duration-scaled spoken panels and word limits');
    expect(dialogue).toContain('Voice tags must sound shaken and urgent');

    const peacefulVlog = buildTimeTravelVlogDirective('time-travel', 'story', 'auto', 9, { locationId: 'future_mars_dawn' });
    const peacefulDialogue = buildTimeTravelDialogueDirective('time-travel', 'story', { locationId: 'future_mars_dawn' });
    expect(peacefulVlog).not.toContain('ACTUAL DEFINING EVENT');
    expect(peacefulVlog).not.toContain('EMOTIONAL ACTING LOCK');
    expect(peacefulDialogue).not.toContain('DRASTIC EVENT EMOTIONAL DIRECTIVE');
    expect(peacefulVlog).toContain('7. Iconic instant');
  });

  it('wires the spectacle rules into web idea/story prompts, compiler, MCP, and image render prompt', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
    const location = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: 'world_titanic_1912',
      userBrief: 'Titanic',
      stage: 'storyboard',
    });
    const ideas = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'time-travel',
      timeTravelIdeasLocationDirective: location,
      cameraMode: 'auto',
    }).systemPrompt;
    const story = buildStaticFirstStorySystemPrompt({
      categoryId: 'time-travel',
      timeTravelStoryLocationDirective: location,
      cameraMode: 'auto',
    }).systemPrompt;
    expect(ideas).toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(ideas).toContain('DRASTIC EVENT EMOTIONAL DIRECTIVE');
    expect(story).toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(story).toContain('DRASTIC EVENT EMOTIONAL DIRECTIVE');
    expect(story).toContain('EMOTIONAL ACTING LOCK');

    const compiled = compileCanonicalStoryboardBlueprint(
      { scenes: Array.from({ length: 9 }, () => ({ englishAction: 'Water sweeps the tilting deck.' })) },
      {
        categoryId: 'time-travel',
        cameraMode: 'auto',
        includeVoiceover: false,
        totalSec: 30,
        timeTravelLocationId: 'world_titanic_1912',
        timeTravelUserBrief: 'Malam di Titanic',
      } as any
    );
    expect(compiled.imagePromptJson.panels[6].beat).toBe('Defining spectacle');
    expect(compiled.imagePromptJson.panels[6].emotion).toContain('Fearful, tense');

    const mcp = await executeTool(
      'flowstoryboard_prepare_blueprint',
      { categoryId: 'time-travel', cameraMode: 'auto', duration: '30s', timeTravelLocationId: 'world_titanic_1912' },
      {}
    );
    expect(mcp.structuredContent.timeTravelCreativeRules).toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(mcp.structuredContent.timeTravelCreativeRules).toContain('DRASTIC EVENT EMOTIONAL DIRECTIVE');
    expect(mcp.structuredContent.templates.image_json.panels[6].beat).toBe('Defining spectacle');
  });

  it('renders host face identity only, period/event wardrobe, and emotional acting for drastic events', () => {
    const imagePromptJson = { grid_layout: { total_panels: 9 } };
    const drastic = buildStoryboardRenderPrompt({
      categoryId: 'time-travel',
      cameraMode: 'auto',
      timeTravelLocationId: 'world_titanic_1912',
      timeTravelUserBrief: 'Malam di Titanic, dek mulai tenggelam',
      referenceLockMode: 'face_and_outfit',
      hasModelImage: true,
      imagePromptJson,
    });
    expect(drastic).toContain('HOST FACE IDENTITY LOCK (FACE ONLY, CHARACTER TURNAROUND V3 STANDARD)');
    expect(drastic).toContain('The attached host photo is the ONLY facial identity authority');
    expect(drastic).toContain('The photo supplies FACE AUTHORITY ONLY');
    expect(drastic).toContain('On POV or off-camera panels where the host is not visible');
    expect(drastic).toContain('ERA & EVENT-ADAPTIVE WARDROBE');
    expect(drastic).toContain('soot, ash, dust');
    expect(drastic).toContain('DRASTIC EVENT EMOTIONAL ACTING');
    expect(drastic).toContain('ACTUAL DEFINING EVENT');
    expect(drastic).toContain('7. Defining spectacle');
    expect(drastic).toContain('15 April 1912');
    expect(drastic).not.toContain('UPLOADED MODEL ANATOMICAL IDENTITY LOCK');

    const mars = buildStoryboardRenderPrompt({
      categoryId: 'time-travel',
      cameraMode: 'auto',
      timeTravelLocationId: 'future_mars_dawn',
      referenceLockMode: 'face_only_adaptive',
      hasModelImage: true,
      imagePromptJson,
    });
    expect(mars).not.toContain('DISASTER SPECTACLE TIMING LOCK');
    expect(mars).not.toContain('DRASTIC EVENT EMOTIONAL ACTING');
    expect(mars).toContain('7. Iconic instant');
    expect(mars).toContain('HOST FACE IDENTITY LOCK');

    const noPhoto = buildStoryboardRenderPrompt({
      categoryId: 'time-travel',
      cameraMode: 'auto',
      timeTravelLocationId: 'krakatau_selat_sunda_1883',
      hasModelImage: false,
      imagePromptJson,
    });
    expect(noPhoto).toContain('DRASTIC EVENT EMOTIONAL ACTING');
    expect(noPhoto).toContain('ERA & EVENT-ADAPTIVE WARDROBE');
    expect(noPhoto).not.toContain('HOST FACE IDENTITY LOCK');
  });

  it('accepts a clean travel storyboard locally and only spends a second LLM review when speech checks fail', async () => {
    const spec = buildPanelTimelineSpec('30s', 9, 'time-travel');
    const activePanels = new Set(spec.recommendedSpokenPanels);
    const lines = ['Titanic, tahun 1912!', 'Deknya miring!', 'Pegangan ku lepas!', 'Cepat naik sekarang!', 'Airnya sudah sampai rel!', 'Lampunya mulai padam!', 'Lihat, haluannya turun!', 'Aku berpegangan di sini!', 'Kita harus tetap waspada.'];
    const tags = ['panicked, breathless', 'fearful, trembling', 'anxious, hushed', 'urgent, cracking', 'shaken, urgent', 'terrified, breathless', 'stunned', 'straining', 'uneasy'];
    let lineIndex = 0;
    let tagIndex = 0;
    const scenes = spec.slots.map((_, i) => {
      const audible = activePanels.has(i + 1);
      const narration = audible ? lines[lineIndex++ % lines.length] : '';
      const voiceTag = audible ? tags[tagIndex++ % tags.length] : '';
      return {
        englishAction: 'Titanic deck tilts while seawater sweeps past the rail in fear.',
        englishSfx: 'Water rushing',
        narration,
        voiceTag,
      };
    });
    const request = vi.fn(async () => ({ visualsMatch: true, patches: [] }));
    expect(await alignTravelStory(scenes, spec, { brief: 'Malam di Titanic', voiced: true, dialogue: false }, request, { skipReviewWhenValid: true })).toBe(true);
    expect(request).not.toHaveBeenCalled();

    const faulty = spec.slots.map((_, i) => {
      const audible = activePanels.has(i + 1);
      return {
        englishAction: 'Titanic deck tilts while seawater sweeps past the rail in fear.',
        englishSfx: 'Water rushing',
        narration: audible ? 'Airnya naik!' : '',
        voiceTag: audible ? 'panicked, breathless' : '',
      };
    });
    expect(await alignTravelStory(faulty, spec, { brief: 'Malam di Titanic', voiced: true, dialogue: false }, request, { skipReviewWhenValid: true })).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
    expect(read('api/generate.js')).toContain('fitScenes(rawParsed,expectedPanelCount)');
    expect(read('api/generate.js')).not.toContain('alignTravelStory('); // current delivery preserves successful provider output rather than spending another LLM call
  });
});
