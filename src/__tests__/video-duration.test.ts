import { describe, it, expect } from 'vitest';
import {
  parseDurationSeconds,
  formatDurationPreset,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '@/lib/flowstoryboard/video-duration.mjs';
import {
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
  applyVisualStyleToProject,
  applyDurationToProject,
  applyVoiceoverModeToVideoJson,
} from '@/lib/prompt-compiler';
import { CONTEXT_PRESETS } from '@/context-engine';
import type {
  Project,
  Scene,
  DurationRange,
  StoryboardVideoPromptJSON,
} from '@/types';

function createMockScenes(count: number): Scene[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `scene_${idx + 1}`,
    projectId: 'proj_test',
    sceneNumber: idx + 1,
    beatTitle: `Beat ${idx + 1}`,
    purpose: 'Advance narrative momentum',
    summary: `Karakter utama melakukan aksi penting pada panel ke ${idx + 1}.`,
    location: {
      environmentType: 'urban',
      description: 'Jalanan kota sinematik sore hari',
      timeOfDay: 'Golden Hour',
      weather: 'Clear',
    },
    characterActions: `Bergerak aktif di panel ${idx + 1}`,
    dialogue: `Ini dialog singkat panel ${idx + 1} yang jelas.`,
    voiceoverLine: `Narasi singkat panel ${idx + 1} penuh energi.`,
    props: ['Kamera klasik'],
    camera: {
      shot: 'Medium Shot',
      angle: 'Eye-level',
      movement: 'Smooth dolly in',
      framing: 'Rule of thirds',
    },
    lighting: 'Warm golden hour',
    continuityAnchors: ['Jaket denim biru tua'],
    imagePrompt: '',
    videoPrompt: '',
    negativePrompt: 'blurry, distorted',
    locked: false,
  }));
}

function createMockProject(categoryId: string, sceneCount: number, duration: DurationRange): Project {
  const now = new Date().toISOString();
  return {
    id: 'proj_test',
    userId: 'user_test',
    name: 'Uji Durasi Video 30 Detik',
    categoryId,
    contextProfile: {
      ...CONTEXT_PRESETS.indonesia_natural,
      visualStyle: 'cinematic_realistic',
    },
    targetModel: 'google-veo-3-1',
    platform: 'tiktok',
    includeVoiceoverInVideo: true,
    selectedIdea: {
      id: 'idea_test',
      title: 'Eksperimen Durasi 30 Detik',
      hook: 'Detik pertama langsung memicu rasa penasaran penonton!',
      premise: 'Uji akurasi durasi CODE BLOCK 2 di semua kategori.',
      synopsis: 'Alur lengkap dari pembuka hingga penutup.',
      storyBeats: ['Hook', 'Setup', 'Escalation', 'Climax', 'Payoff'],
      conflict: 'Tantangan waktu',
      ending: 'Payoff memuaskan',
      estimatedDuration: duration,
      visualStyle: 'cinematic_realistic',
      suggestedLocation: 'Jakarta modern',
      localizationNotes: 'Natural',
      creativeRationale: 'High retention',
      categoryId,
      saved: true,
      createdAt: now,
    },
    characters: [
      {
        id: 'char_1',
        projectId: 'proj_test',
        name: 'Raka',
        role: 'protagonist',
        age: 27,
        gender: 'male',
        appearance: 'Rambut hitam rapi, wajah ekspresif ramah',
        clothing: 'Jaket denim biru tua di atas kaos putih polos',
        personality: 'Fokus dan antusias',
        consistencyAnchors: ['Jaket denim biru tua', 'Jam tangan perak'],
      },
    ],
    worldBible: {
      id: 'world_1',
      projectId: 'proj_test',
      name: 'Studio Modern',
      environmentType: 'urban',
      description: 'Ruang kreatif hangat dengan cahaya sore alami',
      weather: 'Cerah',
      timeOfDay: 'Golden Hour',
      props: ['Kamera klasik'],
      rules: ['Cahaya alami hangat'],
      colorPalette: ['warm amber', 'deep navy', 'clean ivory'],
      moodAndTone: 'Cinematic warm',
    },
    scenes: createMockScenes(sceneCount),
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };
}

describe('Universal Video Duration Engine & CODE BLOCK 2 Accuracy', () => {
  it('parses all DurationRange presets and range strings without substring collisions', () => {
    expect(parseDurationSeconds('5s')).toBe(5);
    expect(parseDurationSeconds('10s')).toBe(10);
    expect(parseDurationSeconds('15s')).toBe(15);
    expect(parseDurationSeconds('30s')).toBe(30);
    expect(parseDurationSeconds('60s')).toBe(60);
    expect(parseDurationSeconds('90s')).toBe(90);
    expect(parseDurationSeconds('1-3min')).toBe(120);
    // Range presets must never misparse '15-30s' as 15s or '15s' as 5s
    expect(parseDurationSeconds('10-15s')).toBe(15);
    expect(parseDurationSeconds('15-30s')).toBe(30);
    expect(parseDurationSeconds('30-60s')).toBe(60);

    expect(formatDurationPreset(5)).toBe('5s');
    expect(formatDurationPreset(10)).toBe('10s');
    expect(formatDurationPreset(15)).toBe('15s');
    expect(formatDurationPreset(30)).toBe('30s');
    expect(formatDurationPreset(60)).toBe('60s');
    expect(formatDurationPreset(90)).toBe('90s');
    expect(formatDurationPreset(120)).toBe('1-3min');
  });

  it('builds contiguous tenth-of-a-second timelines summing to exact total duration for 8 and 9 panels', () => {
    for (const totalSec of [5, 10, 15, 30, 60, 90, 120]) {
      for (const panelCount of [8, 9]) {
        const spec = buildPanelTimelineSpec(totalSec, panelCount);
        expect(spec.totalSeconds).toBe(totalSec);
        expect(spec.slots).toHaveLength(panelCount);
        expect(spec.slots[0].startsWith('0.0s-')).toBe(true);
        expect(spec.slots[panelCount - 1].endsWith(`-${totalSec.toFixed(1)}s`)).toBe(true);

        // Verify contiguous start/end boundaries across all panels
        for (let i = 1; i < panelCount; i++) {
          const prevEnd = spec.slots[i - 1].split('-')[1];
          const currStart = spec.slots[i].split('-')[0];
          expect(currStart).toBe(prevEnd);
        }
      }
    }
  });

  it('renders exact 30-second CODE BLOCK 2 for 8-panel non-commercial storyboards (and preserves 30s on style switch)', () => {
    const project30s = createMockProject('howto-cooking', 8, '30s');
    const imageJson = generateStoryboardImageJson(project30s);
    const videoJson = generateStoryboardVideoJson(project30s, imageJson);
    const validation = validateStoryboardPackage(imageJson, videoJson);

    expect(videoJson.duration_seconds).toBe(30);
    expect(videoJson.task).toContain('30-second');
    expect(videoJson.timeline).toHaveLength(8);
    expect(videoJson.timeline[0].time).toBe('0.0s-3.7s');
    expect(videoJson.timeline[7].time).toBe('26.2s-30.0s');
    expect(imageJson.panels[0].time_hint).toBe('3.7s');
    expect(imageJson.panels[7].time_hint).toBe('3.8s');
    expect(validation.timingTotal10s).toBe(true);
    expect(validation.voiceoverRuleCompliant).toBe(true);

    // Switching visual style (e.g. to new 2026 macro_asmr_culinary) must preserve 30s duration!
    const stylePatch = applyVisualStyleToProject(project30s, 'macro_asmr_culinary');
    const styleVideo = stylePatch.masterStoryboardVideoPrompt as StoryboardVideoPromptJSON;
    expect(styleVideo.duration_seconds).toBe(30);
    expect(styleVideo.timeline[7].time).toBe('26.2s-30.0s');
    expect(stylePatch.storyboardValidationReport?.timingTotal10s).toBe(true);
  });

  it('renders exact 30-second CODE BLOCK 2 for 9-panel commercial/affiliate storyboards instead of hardcoded 10s', () => {
    const adProject30s = createMockProject('affiliate-marketing', 9, '30s');
    const imageJson = generateStoryboardImageJson(adProject30s);
    const videoJson = generateStoryboardVideoJson(adProject30s, imageJson);
    const validation = validateStoryboardPackage(imageJson, videoJson);

    expect(imageJson.grid_layout.total_panels).toBe(9);
    expect(videoJson.duration_seconds).toBe(30);
    expect(videoJson.task).toContain('30-second');
    expect(videoJson.timeline).toHaveLength(9);
    expect(videoJson.timeline[0].time).toBe('0.0s-3.3s');
    expect(videoJson.timeline[8].time).toBe('26.6s-30.0s');
    expect(imageJson.on_screen_text.placements).toEqual([]);
    expect(videoJson.on_screen_text.placements).toEqual([]);
    expect(videoJson.source_image).toContain('clean full-screen');
    expect(validation.timingTotal10s).toBe(true);

    // Toggling VO off and back on keeps 30s timing intact
    const muted = applyVoiceoverModeToVideoJson(videoJson, adProject30s, false);
    expect(muted.duration_seconds).toBe(30);
    const reEnabled = applyVoiceoverModeToVideoJson(muted, adProject30s, true);
    expect(reEnabled.duration_seconds).toBe(30);
    expect(reEnabled.audio_design.voiceover.total_word_limit).toContain('30s');
  });

  it('self-heals stale 10-second CODE BLOCK 2 & planSummary into exact 30-second or 60-second output', () => {
    const project10s = createMockProject('product-story', 9, '10s');
    const staleImageJson = generateStoryboardImageJson(project10s);
    const staleVideoJson = generateStoryboardVideoJson(project10s, staleImageJson);
    expect(staleVideoJson.duration_seconds).toBe(10);
    expect(staleVideoJson.timeline[8].time).toBe('8.8s-10.0s');

    const healed30 = synchronizeVideoJsonDuration(staleVideoJson, '30s', 9);
    expect(healed30.duration_seconds).toBe(30);
    expect(healed30.task).toContain('30-second');
    expect(healed30.task).not.toContain('10-second');
    expect(healed30.timeline[8].time).toBe('26.6s-30.0s');

    const healedSummary = synchronizePlanSummaryDuration(
      ['Timeline & Audio: Exactly 10.0s total runtime, ~50% VO coverage'],
      30
    );
    expect(healedSummary[0]).toContain('Exactly 30.0s total runtime');

    // Instant 0-credit duration update via applyDurationToProject
    const projectWithStale = {
      ...project10s,
      masterStoryboardImagePrompt: staleImageJson,
      masterStoryboardVideoPrompt: staleVideoJson,
      storyboardPlanSummary: ['Timeline & Audio: Exactly 10.0s total runtime'],
    };
    const patch60 = applyDurationToProject(projectWithStale, '60s');
    const patchedVideo60 = patch60.masterStoryboardVideoPrompt as StoryboardVideoPromptJSON;
    expect(patch60.selectedIdea?.estimatedDuration).toBe('60s');
    expect(patchedVideo60.duration_seconds).toBe(60);
    expect(patchedVideo60.timeline[8].time.endsWith('-60.0s')).toBe(true);
    expect(patch60.storyboardPlanSummary?.[0]).toContain('60.0s total runtime');
    expect(patch60.storyboardValidationReport?.timingTotal10s).toBe(true);
  });
});
