import { describe, it, expect } from 'vitest';
import {
  compileScenePrompt,
  compileProjectPrompts,
  exportProductionSheetMarkdown,
  exportProjectJSON,
  generateStoryboardNaturalPrompt,
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  getProjectAnchorDescription,
  sanitizeVoiceoverLine,
  shouldIncludeVoiceoverInVideo,
  applyVoiceoverModeToVideoJson,
  applyVisualStyleToProject,
} from '../lib/prompt-compiler';
import { developStoryFromIdea } from '../lib/ai-generator';
import { CONTENT_CATEGORIES, DEFAULT_CONTEXT_PROFILE } from '../context-engine';
import { getCategoryNegativePrompt } from '@/lib/flowstoryboard/category-defaults.mjs';
import type { Scene, Project } from '@/types';

describe('Prompt Compiler & Exporter', () => {
  const sampleScene: Scene = {
    id: 's-1',
    projectId: 'p-1',
    sceneNumber: 1,
    beatTitle: 'Discovery of the Ancient Compass',
    purpose: 'Hook viewer within 2 seconds',
    summary: 'Rian uncovers a brass instrument in the library.',
    location: {
      environmentType: 'indoor',
      description: 'Dimly lit university archive with tall oak bookshelves',
      timeOfDay: 'Evening twilight',
      weather: 'Rain outside misty windows',
    },
    characterActions: 'Rian gently picks up the brass compass and inspects the dial.',
    props: ['Brass ancient compass', 'Magnifying glass'],
    dialogue: 'Simbol ini... persis dengan yang ada di peta kakek.',
    narration: 'Beberapa rahasia memang ditakdirkan untuk ditemukan.',
    camera: {
      shot: 'Close-Up',
      angle: 'Low-angle looking up',
      movement: 'Slow push-in',
      framing: 'Centrally composed',
    },
    lighting: 'Soft warm desk lamp amber glow with deep shadows',
    continuityAnchors: ['Rian wears dark grey cotton overshirt', 'Vintage leather wristwatch'],
    imagePrompt: '',
    videoPrompt: '',
    negativePrompt: 'blurry, low quality, artifacts',
    locked: false,
  };

  const sampleProject: Project = {
    id: 'proj-test-1',
    userId: 'user-1',
    name: 'Nusantara Relic Chronicles',
    categoryId: 'time-travel',
    contextProfile: DEFAULT_CONTEXT_PROFILE,
    characters: [
      {
        id: 'c-1',
        projectId: 'p-1',
        name: 'Rian',
        role: 'Protagonist',
        appearance: '26 year old man, neat wavy hair',
        clothing: 'Dark grey cotton overshirt',
        personality: 'Curious researcher',
        consistencyAnchors: ['Dark grey overshirt'],
      },
    ],
    scenes: [sampleScene],
    status: 'draft',
    createdAt: '2025-02-15T12:00:00Z',
    updatedAt: '2025-02-15T12:00:00Z',
  };

  it('should compile standardized English visual prompts from structured scene data', () => {
    const compiled = compileScenePrompt(sampleScene, 'universal-neutral', sampleProject.characters);

    expect(compiled.sceneNumber).toBe(1);
    expect(compiled.beatTitle).toBe('Discovery of the Ancient Compass');
    expect(compiled.imagePrompt).toContain('Cinematic still shot');
    expect(compiled.imagePrompt).toContain('archive');
    expect(compiled.videoPrompt).toContain('Slow push-in');
    expect(compiled.dialogueQuote).toBe('Simbol ini... persis dengan yang ada di peta kakek.');
  });

  it('should inject model-specific verified formatting for Kling', () => {
    const compiledKling = compileScenePrompt(sampleScene, 'kling-1-5', sampleProject.characters);
    expect(compiledKling.videoPrompt).toContain('[Camera: Slow push-in]');

    const compiledKling21 = compileScenePrompt(sampleScene, 'kling-2-1', sampleProject.characters);
    expect(compiledKling21.videoPrompt).toContain('[Camera: Slow push-in]');
  });

  it('should generate a complete Markdown production sheet', () => {
    const sheet = exportProductionSheetMarkdown(sampleProject);

    expect(sheet).toContain('# FIXPROM — PRODUCTION SHEET');
    expect(sheet).toContain('Nusantara Relic Chronicles');
    expect(sheet).toContain('CHARACTER BIBLE');
    expect(sheet).toContain('Rian');
    expect(sheet).toContain('SCENE-BY-SCENE STORYBOARD');
    expect(sheet).toContain('Simbol ini... persis dengan yang ada di peta kakek.');
  });

  it('should export clean JSON without sensitive credentials or keys', () => {
    const jsonStr = exportProjectJSON(sampleProject);
    const parsed = JSON.parse(jsonStr);

    expect(parsed.name).toBe('Nusantara Relic Chronicles');
    expect(parsed.credentials).toBeUndefined();
    expect(parsed.apiKey).toBeUndefined();
  });

  it('should inject product reference image continuity tags into prompts', () => {
    const projectWithRefs = {
      ...sampleProject,
      productReferenceImages: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30'],
    };
    const compiled = compileProjectPrompts(projectWithRefs);
    expect(compiled[0].imagePrompt).toContain('--cref https://images.unsplash.com/photo-1523275335684-37898b6baf30 --cw 100');
    expect(compiled[0].videoPrompt).toContain('[I2V Mode: First frame = product reference]');

    const sheet = exportProductionSheetMarkdown(projectWithRefs);
    expect(sheet).toContain('PRODUCT REFERENCE (IMAGE-TO-VIDEO & MIDJOURNEY CREF)');
  });

  it('should generate an 8-panel balanced 2x4 grid layout with completeness enforcement', () => {
    const playbookProject = {
      ...sampleProject,
      categoryId: 'howto-diy',
      scenes: Array(8).fill(null).map((_, idx) => ({
        ...sampleScene,
        sceneNumber: idx + 1,
        beatTitle: `Step ${idx + 1}`,
        summary: `Action step number ${idx + 1}`,
      })),
    };

    const imageJson = generateStoryboardImageJson(playbookProject);
    expect(imageJson.grid_layout.total_panels).toBe(8);
    expect(imageJson.grid_layout.rows).toBe(4);
    expect(imageJson.grid_layout.columns).toBe(2);
    expect(imageJson.negative_prompt).toContain('missing panels');
    expect(imageJson.negative_prompt).toContain('dropped panels 5 6 7 8');

    const naturalPrompt = generateStoryboardNaturalPrompt(playbookProject);
    expect(naturalPrompt).toContain('balanced 2x4 grid layout');
    expect(naturalPrompt).toContain('Row 1:');
    expect(naturalPrompt).toContain('Row 2:');
    expect(naturalPrompt).toContain('Row 3:');
    expect(naturalPrompt).toContain('Row 4:');
    expect(naturalPrompt).toContain('STRICT COMPLETENESS: All 8 panels must be fully rendered');
    expect(naturalPrompt).toContain('--ar 9:16');
  });

  it('enforces Pixar 3D CGI render keywords, 8-panel grid, and animal-only anchor for kids-animation stylized projects', () => {
    const kidsProject: Project = {
      ...sampleProject,
      categoryId: 'kids-animation',
      characters: [],
      contextProfile: {
        ...sampleProject.contextProfile,
        visualStyle: 'stylized',
      },
      selectedIdea: {
        id: 'idea_kids',
        categoryId: 'kids-animation',
        title: 'Gajah Kecil & Bebek Kecil Bermain Bulu',
        hook: 'Bebek kecil bersin saat bulu mendarat di paruhnya',
        premise: 'Persahabatan imut di padang rumput',
        synopsis: 'Kisah ceria',
        storyBeats: ['Beat 1'],
        conflict: 'Bulu terbang terbawa angin',
        ending: 'Tertawa bersama',
        estimatedDuration: '30-60s',
        visualStyle: 'stylized',
        platform: 'tiktok',
        suggestedLocation: 'Padang rumput cerah',
        localizationNotes: 'Bahasa Indonesia ceria',
        creativeRationale: 'Cute 3D animal ASMR',
        saved: false,
        createdAt: new Date().toISOString(),
      },
      scenes: [],
    };

    const imgJson = generateStoryboardImageJson(kidsProject);
    expect(imgJson.grid_layout.total_panels).toBe(8);
    expect(imgJson.panels.length).toBe(8);
    expect(imgJson.style).toContain('Pixar-inspired 3D CGI animated feature film render');
    expect(imgJson.global_consistency.anchor_description).toContain('Baby Elephant');
    expect(imgJson.global_consistency.anchor_description).not.toContain('overshirt');
    expect(imgJson.negative_prompt).toContain('12 panels');
    expect(imgJson.negative_prompt).toContain('heavy black ink outlines');
  });

  it('preserves multi-character anchors and uses storytelling beats instead of how-to beats for narrative categories', () => {
    const multiCharProject: Project = {
      ...sampleProject,
      categoryId: 'kids-animation',
      characters: [
        {
          id: 'c-siput',
          projectId: 'p-1',
          name: 'Siput',
          role: 'Protagonis Utama 1',
          appearance: 'Siput ungu bulat bersyal merah yang ceria',
          clothing: 'Syal merah kecil',
          personality: 'Ceria dan jujur',
          consistencyAnchors: ['Cangkang ungu bulat', 'Syal merah'],
        },
        {
          id: 'c-kumbang',
          projectId: 'p-1',
          name: 'Kumbang',
          role: 'Protagonis Utama 2',
          appearance: 'Kumbang kuning berkacamata bulat',
          clothing: 'Kacamata bulat',
          personality: 'Teliti dan ramah',
          consistencyAnchors: ['Sayap kuning', 'Kacamata bulat'],
        },
      ],
      scenes: [],
    };

    const anchor = getProjectAnchorDescription(multiCharProject);
    expect(anchor).toContain('Siput');
    expect(anchor).toContain('Kumbang');

    const imgJson = generateStoryboardImageJson(multiCharProject);
    expect(imgJson.panels.length).toBe(8);
    expect(imgJson.panels[0].beat).toBe('Hook & World Establishing');
    expect(imgJson.panels[1].beat).toBe('Character & Situation');
    expect(imgJson.panels[0].voiceover).not.toBe('Learn the smart method.');
    expect(imgJson.global_consistency.anchor_description).toContain('Siput');
    expect(imgJson.global_consistency.anchor_description).toContain('Kumbang');
  });

  it('derives fallback characters and beats from the idea instead of hardcoding Baby Elephant/Rian when API fails', async () => {
    const result = await developStoryFromIdea(
      {
        id: 'idea-siput-kumbang',
        categoryId: 'kids-animation',
        title: 'Jejak di Barisan Warna',
        hook: 'Detik 0-3: Siput ungu bulat bersyal merah bergoyang di taman bermain lalu menggeser keping warna milik Kumbang.',
        premise: 'Siput ingin tetap bermain bersama Kumbang dan belajar mengakui kesalahannya.',
        synopsis: 'Di taman cerah, Siput tak sengaja mengacak keping warna milik Kumbang. Siput akhirnya meminta maaf kepada Kumbang dan mereka merapikan bersama.',
        storyBeats: [
          'Siput melambai di taman lalu menggeser keping warna milik Kumbang.',
          'Siput mencoba menutupi keping dengan daun namun tetap kacau.',
          'Siput menatap Kumbang dan berkata maaf.',
          'Siput dan Kumbang merapikan keping warna bersama dengan riang.',
        ],
        conflict: 'Siput malu mengakui kesalahannya kepada Kumbang.',
        ending: 'Keduanya merapikan susunan warna bersama.',
        estimatedDuration: '10s',
        visualStyle: 'stylized',
        platform: 'youtube_shorts',
        suggestedLocation: 'Sudut taman bermain fabel dengan daun besar dan keping warna',
        localizationNotes: 'Bahasa Indonesia santai',
        creativeRationale: 'Fabel persahabatan dan kejujuran',
        saved: false,
        createdAt: new Date().toISOString(),
      },
      8,
      'universal-neutral',
      'indonesian'
    );

    const charNames = result.characters.map((c) => c.name);
    expect(charNames).toContain('Siput');
    expect(charNames).toContain('Kumbang');
    expect(charNames.join(' ')).not.toContain('Gajah Kecil');
    expect(charNames.join(' ')).not.toContain('Rian Adiputra');
    expect(result.imagePromptJson?.global_consistency.anchor_description).toContain('Siput');
    expect(result.imagePromptJson?.global_consistency.anchor_description).toContain('Kumbang');
    expect(result.imagePromptJson?.negative_prompt).toContain('scary monsters');
    expect(result.imagePromptJson?.negative_prompt).not.toContain('adult human man');
    expect(result.imagePromptJson?.negative_prompt).not.toContain('overshirt');
    expect(result.imagePromptJson?.negative_prompt).not.toContain('human bystander');
  });

  it('keeps theme labels out of character names and syncs fallback VO with each scene visual', async () => {
    const themeBrief =
      'Tema Pilihan: Keadilan Sosial & Karma Instan — Orang sombong yang mempermalukan pelayan ternyata bos investornya';
    const result = await developStoryFromIdea(
      {
        id: 'idea-theme-brief',
        categoryId: 'microdrama',
        title: themeBrief,
        hook: themeBrief,
        premise: themeBrief,
        synopsis: themeBrief,
        storyBeats: [],
        conflict: '',
        ending: '',
        estimatedDuration: '15s',
        visualStyle: 'cinematic_realistic',
        platform: 'tiktok',
        suggestedLocation: 'Restoran modern di Jakarta',
        localizationNotes: 'Bahasa Indonesia santai',
        creativeRationale: 'Karma instan',
        saved: false,
        createdAt: new Date().toISOString(),
      },
      8,
      'universal-neutral',
      'indonesian'
    );

    const names = result.characters.map((character) => character.name);
    expect(names).not.toContain('Tema');
    expect(names).not.toContain('Pilihan');
    expect(names).toContain('Pelayan');
    expect(names).toContain('Bos');

    for (const scene of result.scenes) {
      if (!scene.dialogue) continue;
      expect(scene.dialogueSpeaker).toBeTruthy();
      expect(scene.dialogueRespondsTo).toBeTruthy();
      expect(scene.dialogue).not.toMatch(/\([^)]*$/);
      const spokenWords = new Set(scene.dialogue.toLowerCase().match(/\p{L}{4,}/gu) || []);
      const visualText = `${scene.action || ''} ${scene.summary} ${scene.imagePrompt}`.toLowerCase();
      expect([...spokenWords].some((word) => visualText.includes(word))).toBe(true);
    }
    expect(new Set(result.scenes.map((scene) => scene.dialogueSpeaker).filter(Boolean)).size)
      .toBeGreaterThanOrEqual(2);
  });

  it('provides category-specific negativePrompt for all 24 categories and injects them into storyboard outputs without kids-animation human hardcode', () => {
    expect(CONTENT_CATEGORIES.length).toBe(24);
    for (const cat of CONTENT_CATEGORIES) {
      const catNeg = getCategoryNegativePrompt(cat.id);
      expect(catNeg.length).toBeGreaterThan(10);
    }

    const timeTravelImg = generateStoryboardImageJson(sampleProject);
    const timeTravelVid = generateStoryboardVideoJson(sampleProject, timeTravelImg);
    const timeTravelNat = generateStoryboardNaturalPrompt(sampleProject);
    expect(timeTravelImg.negative_prompt).toContain('anachronistic modern objects');
    expect(timeTravelVid.negative_prompt).toContain('anachronistic modern objects');
    expect(timeTravelNat).toContain('anachronistic modern objects');

    const kidsProject: Project = {
      ...sampleProject,
      categoryId: 'kids-animation',
      scenes: [],
    };
    const kidsImg = generateStoryboardImageJson(kidsProject);
    const kidsVid = generateStoryboardVideoJson(kidsProject, kidsImg);
    const kidsNat = generateStoryboardNaturalPrompt(kidsProject);
    expect(kidsImg.negative_prompt).toContain('scary monsters');
    expect(kidsVid.negative_prompt).toContain('scary monsters');
    expect(kidsNat).toContain('scary monsters');
    expect(kidsImg.negative_prompt).not.toContain('adult human man');
    expect(kidsImg.negative_prompt).not.toContain('human bystander');
    expect(kidsImg.negative_prompt).not.toContain('overshirt');
  });

  it('defaults ASMR restoration & stickman to silent, allows narration/explicit VO override, strips panel/detik prefixes, and supports live VO toggle', () => {
    const cleaned = sanitizeVoiceoverLine(
      'Panel 1–2, detik 0–2 — Hook: Di ruang penyimpanan, pekerja berdasi melompat menahan kardus yang hampir jatuh menimpa rekannya.',
      10
    );
    expect(cleaned).not.toMatch(/panel|detik|hook/i);
    expect(cleaned.split(/\s+/).length).toBeLessThanOrEqual(10);
    // Dangling relative clause ("yang hampir") is stripped cleanly so VO ends on a complete grammatical noun ("kardus")
    expect(cleaned).toBe('Di ruang penyimpanan, pekerja berdasi melompat menahan kardus');

    const restorationProject: Project = {
      ...sampleProject,
      categoryId: 'satisfying-restoration',
      scenes: Array(8)
        .fill(null)
        .map((_, idx) => ({
          ...sampleScene,
          sceneNumber: idx + 1,
          beatTitle: `Beat ${idx + 1}`,
          dialogue: `Panel ${idx + 1}, detik ${idx}-${idx + 1}: Pekerja berdasi menahan kardus di gudang.`,
        })),
    };
    expect(shouldIncludeVoiceoverInVideo(restorationProject)).toBe(false);

    const stickmanProject: Project = {
      ...sampleProject,
      categoryId: 'stickman',
      includeVoiceoverInVideo: false,
      scenes: Array(8)
        .fill(null)
        .map((_, idx) => ({
          ...sampleScene,
          sceneNumber: idx + 1,
          beatTitle: `Beat ${idx + 1}`,
          dialogue: `Panel ${idx + 1}, detik ${idx}-${idx + 1}: Pekerja berdasi menahan kardus di gudang.`,
        })),
    };

    expect(shouldIncludeVoiceoverInVideo({ ...stickmanProject, includeVoiceoverInVideo: undefined })).toBe(false);
    expect(shouldIncludeVoiceoverInVideo({ ...stickmanProject, categoryId: 'comedy-meme', dialogueMode: 'none', includeVoiceoverInVideo: undefined })).toBe(false);
    expect(shouldIncludeVoiceoverInVideo({ ...stickmanProject, includeVoiceoverInVideo: true })).toBe(true);
    expect(shouldIncludeVoiceoverInVideo(stickmanProject)).toBe(false);

    const imgSilent = generateStoryboardImageJson(stickmanProject);
    const vidSilent = generateStoryboardVideoJson(stickmanProject, imgSilent);
    expect(vidSilent.on_screen_text.placements).toEqual([]);
    expect(JSON.stringify(vidSilent.on_screen_text)).not.toContain('Witness the moment');
    expect(vidSilent.audio_design.voiceover.lines).toEqual([]);
    expect(vidSilent.negative_prompt).toContain('no voiceover');
    vidSilent.timeline.forEach((t) => {
      expect(t.audio).not.toContain('VO:');
    });

    const vidVoEnabled = applyVoiceoverModeToVideoJson(vidSilent, stickmanProject, true);
    // On a 15-second 8-panel video, natural speech pacing caps total VO at <= 28 words (5 spoken beats + 3 SFX breathing pauses)
    expect(vidVoEnabled.audio_design.voiceover.lines.length).toBe(5);
    expect(vidVoEnabled.audio_design.voiceover.lines[0].line).toBe(
      'Pekerja berdasi menahan kardus di gudang.'
    );
    expect(vidVoEnabled.audio_design.voiceover.lines[0].line).not.toMatch(/panel|detik/i);
    expect(vidVoEnabled.negative_prompt).not.toContain('no voiceover');
  });

  it('forces connected Microdrama dialogue and keeps speaker identity separate from spoken text in Codeblock 2', () => {
    const dialogue = [
      'Raka: "Kamu bilang suratnya hilang?"',
      'Alya: "Aku menemukannya di laci Ibu."',
      'Raka: "Kenapa namamu tertulis?"',
      'Alya: "Ibu menitipkannya padaku."',
      'Raka: "Segelnya sudah terbuka?"',
      'Alya: "Ibu menyuruhku membukanya."',
      'Raka: "Kenapa baru sekarang?"',
      'Alya: "Kamu harus tahu malam ini."',
    ];
    const microdramaProject: Project = {
      ...sampleProject,
      categoryId: 'microdrama',
      dialogueMode: 'auto',
      includeVoiceoverInVideo: false,
      contextProfile: { ...DEFAULT_CONTEXT_PROFILE, dialogLanguage: 'none' },
      characters: [
        {
          ...sampleProject.characters[0],
          id: 'raka',
          name: 'Raka',
          role: 'Kakak',
          clothing: 'Kemeja linen charcoal, celana chino cokelat tua, sepatu kulit hitam.',
          personality: 'Tertutup dan curiga',
          consistencyAnchors: ['WARDROBE LOCK: kemeja linen charcoal'],
        },
        {
          ...sampleProject.characters[0],
          id: 'alya',
          name: 'Alya',
          role: 'Adik',
          clothing: 'Blus katun biru muda, celana bahan krem, sepatu flat cokelat.',
          personality: 'Tenang tetapi menyimpan rahasia',
          consistencyAnchors: ['WARDROBE LOCK: blus katun biru muda'],
        },
      ],
      scenes: Array.from({ length: 8 }, (_, idx) => ({
        ...sampleScene,
        id: 'micro-' + (idx + 1),
        sceneNumber: idx + 1,
        dialogue: dialogue[idx],
        narration: '',
        characterActions: idx % 2 === 0
          ? 'Raka speaks directly to Alya while she listens silently with closed lips.'
          : 'Alya replies directly to Raka while he listens silently with closed lips.',
      })),
    };

    expect(shouldIncludeVoiceoverInVideo(microdramaProject)).toBe(true);

    const imageJson = generateStoryboardImageJson(microdramaProject);
    imageJson.panels = imageJson.panels.map((panel, idx) => ({
      ...panel,
      voiceover: dialogue[idx],
      action: idx % 2 === 0
        ? 'Raka speaks to Alya; Alya listens with closed lips.'
        : 'Alya answers Raka; Raka listens with closed lips.',
    }));

    const videoJson = generateStoryboardVideoJson(microdramaProject, imageJson);
    expect(videoJson.dialogue_mode).toBe('character_dialogue');
    expect(videoJson.dialogue_language).toBe('indonesian');
    expect(videoJson.audio_design.voiceover.lines.length).toBeGreaterThanOrEqual(3);
    expect(videoJson.audio_design.voiceover.lines.every((entry) => Boolean(entry.speaker))).toBe(true);
    expect(videoJson.audio_design.voiceover.lines.every((entry) => !entry.line.startsWith(entry.speaker + ':'))).toBe(true);
    expect(videoJson.timeline.some((entry) => entry.audio.includes('speaker: Raka'))).toBe(true);
    expect(videoJson.timeline.some((entry) => entry.audio.includes('speaker: Alya'))).toBe(true);
    expect(videoJson.timeline.every((entry) => !entry.audio.includes('"Raka:') && !entry.audio.includes('"Alya:'))).toBe(true);
    expect(videoJson.audio_design.voiceover.voice_match_rule).toContain('distinct stable voiceStyle');

    // A stale image-panel VO must not override the current scene's dialogue.
    const stalePanelJson = {
      ...imageJson,
      panels: imageJson.panels.map((panel) => ({
        ...panel,
        voiceover: 'Penjelajah: "Tempat ini terasa nyata banget."',
      })),
    };
    const rebuiltFromScenes = generateStoryboardVideoJson(microdramaProject, stalePanelJson);
    expect(JSON.stringify(rebuiltFromScenes.audio_design.voiceover.lines))
      .not.toContain('Tempat ini terasa nyata banget');
    expect(rebuiltFromScenes.audio_design.voiceover.lines.some((entry) =>
      entry.line === 'Kamu bilang suratnya hilang?' || entry.line === 'Aku menemukannya di laci Ibu.'
    )).toBe(true);

    // A saved Codeblock 2 with matching timestamps but unrelated lines must also lose to active scenes.
    const staleSavedVideo = {
      ...videoJson,
      audio_design: {
        ...videoJson.audio_design,
        voiceover: {
          ...videoJson.audio_design.voiceover,
          lines: videoJson.audio_design.voiceover.lines.map((entry) => ({
            ...entry,
            speaker: 'Penjelajah',
            line: 'Tempat ini terasa nyata banget.',
          })),
        },
      },
    };
    const rebuiltSavedVideo = applyVoiceoverModeToVideoJson(staleSavedVideo, microdramaProject, true);
    expect(JSON.stringify(rebuiltSavedVideo.audio_design.voiceover.lines))
      .not.toContain('Tempat ini terasa nyata banget');
    expect(rebuiltSavedVideo.audio_design.voiceover.lines.some((entry) =>
      entry.line === 'Kamu bilang suratnya hilang?' || entry.line === 'Aku menemukannya di laci Ibu.'
    )).toBe(true);

    const forcedOn = applyVoiceoverModeToVideoJson(videoJson, microdramaProject, false);
    expect(forcedOn.dialogue_mode).toBe('character_dialogue');
    expect(forcedOn.audio_design.voiceover.lines.length).toBeGreaterThanOrEqual(3);
    expect(forcedOn.audio_design.voiceover.lines.every((entry) => Boolean(entry.speaker))).toBe(true);
  });

  it('applyVisualStyleToProject updates scenes, master image JSON, master video JSON, and validation report together', () => {
    const patch = applyVisualStyleToProject(sampleProject, 'anime_ghibli', 'universal-neutral');

    expect(patch.contextProfile?.visualStyle).toBe('anime_ghibli');

    const imgJson = patch.masterStoryboardImagePrompt as any;
    const vidJson = patch.masterStoryboardVideoPrompt as any;
    expect(imgJson.style).toContain('Studio Ghibli');
    expect(vidJson.style).toContain('Studio Ghibli');
    expect(patch.scenes?.[0].imagePrompt).toContain('Studio Ghibli');
    expect(patch.storyboardValidationReport?.styleAspectIdentical).toBe(true);
  });
});
