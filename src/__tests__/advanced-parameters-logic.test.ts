import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import { CONTEXT_PRESETS } from '@/context-engine';
import {
  compileScenePrompt,
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
} from '@/lib/prompt-compiler';
import {
  buildCanonicalStoryboardSchemaPrompt,
  compileCanonicalStoryboardBlueprint,
} from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { sanitizeVoiceoverLine } from '@/lib/flowstoryboard/category-defaults.mjs';
import { synchronizeVideoJsonDuration } from '@/lib/flowstoryboard/video-duration.mjs';
import type { Project, StoryboardVideoPromptJSON } from '@/types';

describe('Advanced Parameters End-to-End Logic (Language, Dialogue Format, Idea Count & 12 AI Video Models)', () => {
  it('preserves user-selected Target Model AI on 15s and 10s non-commercial categories (never overwrites to Seedance or Omni Flesh)', () => {
    for (const model of MODEL_CAPABILITIES) {
      const compiled15s = compileCanonicalStoryboardBlueprint(
        {
          characters: [{ name: 'Arka', englishAnchor: 'Young Indonesian traveler wearing olive jacket' }],
          scenes: [
            {
              sceneNumber: 1,
              englishBeat: 'Arrival at Majapahit Market',
              englishAction: 'Arka walks forward holding a handheld vlog camera in busy market',
              camera: { shot: 'Medium Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Center framed' },
              lighting: 'Warm morning sunlight',
              voiceoverLine: 'Guys lihat pasar Majapahit ini!',
            },
          ],
        },
        {
          idea: { title: 'Vlog Majapahit', categoryId: 'time-travel' },
          categoryId: 'time-travel',
          isAdOrAffiliate: false,
          totalSec: 15,
          resolvedTargetModel: model.modelId,
          includeVoiceover: true,
          dialogLanguage: 'indonesian',
          dialogueMode: 'auto',
        }
      ) as {
        scenes: Array<{ videoPrompt: string }>;
        videoPromptJson: StoryboardVideoPromptJSON;
      };

      expect(compiled15s.videoPromptJson.model_target).toBe(model.modelId);
      expect(compiled15s.videoPromptJson.model_target).not.toBe('Omni Flesh');
      if (model.modelId !== 'seedance-2-5') {
        expect(compiled15s.videoPromptJson.model_target).not.toBe('Seedance');
      }
    }
  });

  it('applies vendor-specific syntax into BOTH scenes[].videoPrompt and videoPromptJson.timeline[]', () => {
    const klingPkg = compileCanonicalStoryboardBlueprint(
      {},
      {
        categoryId: 'microdrama',
        isAdOrAffiliate: false,
        totalSec: 15,
        resolvedTargetModel: 'kling-3-0',
        includeVoiceover: true,
      }
    ) as {
      scenes: Array<{ videoPrompt: string }>;
      videoPromptJson: StoryboardVideoPromptJSON;
    };

    expect(klingPkg.scenes[0].videoPrompt).toContain('[Camera:');
    expect(klingPkg.videoPromptJson.timeline[0].camera_move).toContain('[Camera:');
    expect(klingPkg.videoPromptJson.timeline[0].camera_move).toContain('--cfg 0.5');

    const soraProject: Project = {
      id: 'proj_sora2',
      userId: 'u1',
      name: 'Sora 2 Test',
      categoryId: 'what-if',
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      targetModel: 'openai-sora-2',
      characters: [],
      scenes: [
        {
          id: 'sc_1',
          projectId: 'proj_sora2',
          sceneNumber: 1,
          beatTitle: 'Hook',
          purpose: 'Opening hook',
          summary: 'Pembuka',
          location: { environmentType: 'urban', description: 'Jakarta futuristic skyline', timeOfDay: 'Dusk', weather: 'Clear' },
          characterActions: 'Camera glides across neon monorail bridge',
          props: ['monorail'],
          camera: { shot: 'Wide Shot', angle: 'Eye-level', movement: 'Smooth dolly forward', framing: 'Wide' },
          lighting: 'Volumetric dusk',
          continuityAnchors: [],
          imagePrompt: '',
          videoPrompt: '',
          negativePrompt: '',
          locked: false,
        },
      ],
      status: 'completed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const compiledScene = compileScenePrompt(soraProject.scenes[0], 'openai-sora-2', [], undefined, undefined, 'cinematic_realistic', 'what-if');
    expect(compiledScene.videoPrompt).toContain('Cinematic 3D-consistent shot.');

    const imgJson = generateStoryboardImageJson(soraProject);
    const vidJson = generateStoryboardVideoJson(soraProject, imgJson);
    expect(vidJson.model_target).toBe('openai-sora-2');
    expect(vidJson.timeline[0].action).toContain('Cinematic 3D-consistent shot:');
  });

  it('supports character_dialogue mode with >=2 characters, speaker prefixes, zero narration, and duration resync', () => {
    expect(
      sanitizeVoiceoverLine('[Raka]: "Kita harus masuk sekarang!"', 8, { preserveSpeakerPrefix: true })
    ).toBe('Raka: Kita harus masuk sekarang!');

    const pkg = compileCanonicalStoryboardBlueprint(
      {
        characters: [
          { name: 'Raka', englishAnchor: 'Young man in navy shirt', clothing: 'Navy cotton shirt, dark trousers and black leather shoes.' },
          { name: 'Nadia', englishAnchor: 'Young Indonesian woman with dark shoulder-length hair', clothing: 'Cream blouse, charcoal trousers and simple black flats.' },
        ],
        scenes: [
          {
            sceneNumber: 1,
            dialogue: '[Raka]: "Kamu yakin pintu ini aman?"',
            narration: 'Narator menjelaskan suasana tegang.',
          },
          {
            sceneNumber: 2,
            dialogue: 'Nadia: "Tenang, aku sudah pegang kuncinya."',
            narration: 'Narator kembali berbicara.',
          },
        ],
      },
      {
        categoryId: 'microdrama',
        isAdOrAffiliate: false,
        totalSec: 15,
        resolvedTargetModel: 'google-veo-3-1',
        includeVoiceover: true,
        dialogLanguage: 'mixed',
        dialogueMode: 'character_dialogue',
      }
    ) as {
      characters: Array<{ name: string }>;
      scenes: Array<{ dialogue?: string; narration?: string; voiceoverLine?: string }>;
      imagePromptJson: ReturnType<typeof generateStoryboardImageJson>;
      videoPromptJson: StoryboardVideoPromptJSON;
    };

    expect(pkg.characters.length).toBeGreaterThanOrEqual(2);
    expect(pkg.scenes[0].narration).toBe('');
    expect(pkg.scenes[1].narration).toBe('');
    expect(pkg.scenes[0].dialogue).toContain('Raka:');
    expect(pkg.scenes[1].dialogue).toContain('Nadia:');
    expect(pkg.videoPromptJson.dialogue_language).toBe('mixed');
    expect(pkg.videoPromptJson.dialogue_mode).toBe('character_dialogue');
    expect(pkg.videoPromptJson.timeline[0].audio).toContain('Dialogue [Character Lip-Sync');

    const resynced30s = synchronizeVideoJsonDuration(pkg.videoPromptJson, 30, 8);
    expect(resynced30s.timeline[0].audio).toContain('Dialogue [Character Lip-Sync');
    expect(resynced30s.audio_design.voiceover.lines[0].speaker).toBe('Raka');
    expect(resynced30s.audio_design.voiceover.lines[0].line).not.toMatch(/^Raka:\s*/);

    const report = validateStoryboardPackage(pkg.imagePromptJson, resynced30s);
    expect(report.voiceoverRuleCompliant).toBe(true);
  });


  it('forces Microdrama character dialogue, removes speaker-only labels, and locks story-selected outfits', () => {
    const pkg = compileCanonicalStoryboardBlueprint(
      {
        characters: [
          {
            name: 'Raka',
            appearance: 'Pria Indonesia usia 29 tahun, rambut hitam pendek, wajah tegas.',
            clothing: 'Kemeja linen charcoal lengan digulung, celana chino cokelat tua, sepatu kulit hitam, jam tangan hitam.',
            englishAnchor: 'Raka is a 29-year-old Indonesian man with short black hair and a softly square face.',
          },
          {
            name: 'Alya',
            appearance: 'Perempuan Indonesia usia 27 tahun, rambut hitam sebahu.',
            clothing: 'Blus katun biru muda lengan panjang, celana bahan krem, sepatu flat cokelat, anting perak kecil.',
            englishAnchor: 'Alya is a 27-year-old Indonesian woman with shoulder-length black hair and expressive brown eyes.',
          },
        ],
        scenes: [
          {
            sceneNumber: 1,
            dialogue: 'Raka → Alya: "Kamu ambil surat Ibu?"',
            englishAction: 'Raka faces Alya and speaks with clearly visible lip movement while Alya listens silently with closed lips.',
          },
          {
            sceneNumber: 2,
            dialogue: 'Alya: "Tidak, aku baru datang."',
            englishAction: 'Alya faces Raka and answers with visible lip movement while Raka listens silently with closed lips.',
          },
          {
            sceneNumber: 3,
            dialogue: 'Raka → Alya',
            englishAction: 'Raka studies the envelope while Alya watches him silently.',
          },
          {
            sceneNumber: 4,
            dialogue: 'Raka → Alya: "Tapi sidik jarimu ada."',
            englishAction: 'Raka faces Alya and speaks with clearly visible lip movement while Alya listens silently.',
          },
          {
            sceneNumber: 5,
            dialogue: 'Alya: "Karena aku menemukannya."',
            englishAction: 'Alya looks directly at Raka and replies with visible lip movement while Raka keeps his lips closed.',
          },
        ],
      },
      {
        categoryId: 'microdrama',
        isAdOrAffiliate: false,
        totalSec: 30,
        resolvedTargetModel: 'kling-3-0',
        includeVoiceover: false,
        dialogLanguage: 'none',
        dialogueMode: 'auto',
      }
    ) as {
      characters: Array<{ name: string; clothing: string; consistencyAnchors: string[] }>;
      scenes: Array<{ dialogue?: string; narration?: string; voiceoverLine?: string; videoPrompt: string }>;
      videoPromptJson: StoryboardVideoPromptJSON;
      validationReport: {
        voiceoverRuleCompliant: boolean;
        microdramaDialogueRuleCompliant: boolean;
        microdramaWardrobeRuleCompliant: boolean;
        microdramaQualityRuleCompliant: boolean;
        microdramaDialogueTurns: number;
        microdramaDialogueSpeakers: number;
      };
    };

    expect(pkg.videoPromptJson.dialogue_mode).toBe('character_dialogue');
    expect(pkg.videoPromptJson.dialogue_language).toBe('indonesian');
    expect(pkg.videoPromptJson.audio_design.voiceover.lines.length).toBeGreaterThanOrEqual(3);
    expect(pkg.videoPromptJson.audio_design.voiceover.lines.every((entry) => Boolean(entry.speaker) && entry.line.split(/\s+/).filter(Boolean).length >= 2)).toBe(true);
    expect(pkg.videoPromptJson.audio_design.voiceover.lines.some((entry) => entry.line.includes('→'))).toBe(false);
    expect(pkg.videoPromptJson.audio_design.voiceover.lines.every((entry) => !entry.line.startsWith(entry.speaker + ':'))).toBe(true);
    expect(pkg.videoPromptJson.timeline[0].audio).toContain('speaker: Raka');
    expect(pkg.videoPromptJson.timeline[0].audio).not.toContain('"Raka:');
    expect(pkg.scenes.every((scene) => scene.narration === '')).toBe(true);
    expect(pkg.scenes.some((scene) => scene.videoPrompt.includes('ONLY Raka speaks'))).toBe(true);
    expect(pkg.videoPromptJson.consistency_lock).toContain('Kemeja linen charcoal');
    expect(pkg.videoPromptJson.consistency_lock).toContain('Blus katun biru muda');
    expect(pkg.characters[0].consistencyAnchors.join(' ')).toContain('WARDROBE LOCK');
    expect(pkg.characters[1].consistencyAnchors.join(' ')).toContain('WARDROBE LOCK');
    expect(pkg.validationReport.microdramaDialogueRuleCompliant).toBe(true);
    expect(pkg.validationReport.microdramaWardrobeRuleCompliant).toBe(true);
    expect(pkg.validationReport.microdramaQualityRuleCompliant).toBe(true);
    expect(pkg.validationReport.microdramaDialogueTurns).toBeGreaterThanOrEqual(3);
    expect(pkg.validationReport.microdramaDialogueSpeakers).toBe(2);
    expect(pkg.validationReport.voiceoverRuleCompliant).toBe(true);
  });

  it('produces clean non-contradictory silent mode when dialogLanguage is none', () => {
    const schema = buildCanonicalStoryboardSchemaPrompt({
      isAdOrAffiliate: false,
      totalSec: 15,
      languageInstruction: 'None (ambient SFX only)',
      includeVoiceover: false,
      dialogueMode: 'auto',
    });
    expect(schema).toContain('WAJIB string kosong ""');
    expect(schema).not.toContain('spoken dialogue in None');

    const silentPkg = compileCanonicalStoryboardBlueprint(
      {
        scenes: [{ sceneNumber: 1, voiceoverLine: 'Kalimat bocor', dialogue: 'Halo', narration: 'Narasi' }],
      },
      {
        categoryId: 'scenic-aesthetic',
        isAdOrAffiliate: false,
        totalSec: 15,
        resolvedTargetModel: 'luma-ray3-2',
        includeVoiceover: false,
        dialogLanguage: 'none',
      }
    ) as {
      scenes: Array<{ dialogue?: string; narration?: string; voiceoverLine?: string }>;
      videoPromptJson: StoryboardVideoPromptJSON;
    };

    expect(silentPkg.scenes.every((s) => !s.voiceoverLine && !s.dialogue && !s.narration)).toBe(true);
    expect(silentPkg.videoPromptJson.dialogue_language).toBe('none');
    expect(silentPkg.videoPromptJson.dialogue_mode).toBe('none');
    expect(silentPkg.videoPromptJson.audio_design.voiceover.lines).toHaveLength(0);
  });

  it('enforces 1 Idea = 1 Credit formula in both /api/generate and /api/v1-tools', () => {
    const generateSrc = readFileSync(resolve(process.cwd(), 'api/generate.js'), 'utf8');
    const v1ToolsSrc = readFileSync(resolve(process.cwd(), 'api/v1-tools.js'), 'utf8');

    expect(generateSrc).toContain('const requiredIdeaCredits = count + extraIdeaCredits;');
    expect(generateSrc).toContain("effectiveIdeaDialogLanguage === 'mixed'");
    expect(v1ToolsSrc).toContain('Number(auth.credits || 0) < safeCount');
    expect(v1ToolsSrc).toContain('grant_amount: -creditsCharged');
  });
});
