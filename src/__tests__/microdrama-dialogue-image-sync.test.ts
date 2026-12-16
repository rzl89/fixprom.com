// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { allocateVoiceoverAcrossPanels, buildPanelTimelineSpec, synchronizeVideoJsonDuration } from '../lib/flowstoryboard/video-duration.mjs';

const characters = [
  {
    name: 'Raka',
    role: 'Pria berjas hitam, pelaku konflik',
    appearance: 'Indonesian man, 29, neat swept-back black hair, defined jawline',
    clothing: 'Tailored black two-piece suit, black shirt, metallic gold tie and gold pocket square',
    voiceStyle: 'Low-mid Indonesian male voice, controlled and arrogant before becoming startled',
  },
  {
    name: 'Sari',
    role: 'Pelayan restoran',
    appearance: 'Indonesian woman, 24, dark hair tied back, expressive eyes',
    clothing: 'Black service dress with white Peter Pan collar, white cuffs, clean white apron and black shoes',
    voiceStyle: 'Soft but clear contemporary Indonesian female voice, initially nervous',
  },
  {
    name: 'Maya',
    role: 'Manajer restoran',
    appearance: 'Indonesian woman, 34, long dark wavy hair, composed expression',
    clothing: 'Structured cream blazer over a black blouse, tailored black trousers and understated gold earrings',
    voiceStyle: 'Confident mature Indonesian female voice, calm and authoritative',
  },
];

const dialogueRows = [
  ['Raka', 'Saya minta manajer datang.', 'Raka membuka konflik dengan merendahkan pelayanan.', 'Opening visual hook', ['Raka', 'Sari']],
  ['Sari', 'Maaf, Pak. Saya jelaskan.', 'Sari menjawab teguran dan mencoba menjelaskan.', 'Panel 1: keluhan Raka', ['Raka', 'Sari']],
  ['', '', '', '', ['Sari']],
  ['Raka', 'Saya tidak mau alasan!', 'Raka memotong penjelasan Sari dan menunjuknya.', 'Panel 2: Sari mencoba menjelaskan', ['Raka', 'Sari']],
  ['Sari', 'Saya sudah minta maaf.', 'Sari menahan takut dan membela diri dengan sopan.', 'Panel 4: Raka membentak', ['Raka', 'Sari']],
  ['Maya', 'Saya manajer di sini.', 'Maya masuk dan menyatakan otoritasnya.', 'Panel 5: Sari dipermalukan', ['Maya', 'Raka', 'Sari']],
  ['Raka', 'Bu Maya?!', 'Raka mengenali Maya dan terkejut.', 'Panel 6: Maya datang', ['Raka', 'Maya']],
  ['', '', '', '', ['Raka', 'Maya']],
];

function makeScenes() {
  return dialogueRows.map((row, index) => {
    const [speaker, dialogue, intent, respondsTo, visibleCharacters] = row;
    const englishAction = [
      'Raka stands in a polished modern restaurant wearing the same black suit and gold tie',
      'Sari faces Raka with a nervous expression while holding her serving tray',
      'Sari pauses in shock and looks toward Raka without speaking',
      'Raka leans forward and points at Sari while scolding her in front of the staff',
      'Sari looks distressed and tries to remain composed as Raka continues the confrontation',
      'Maya enters the restaurant confidently in her cream blazer as the staff watch',
      'Raka turns toward Maya with widened eyes and a shocked open-mouthed expression',
      'Maya calmly faces Raka while Sari and the restaurant staff watch the confrontation',
    ][index];
    return {
      sceneNumber: index + 1,
      beatTitle: 'Panel ' + (index + 1),
      purpose: 'Advance the visible confrontation',
      summary: englishAction,
      englishAction,
      action: englishAction,
      reaction: 'Natural expression and posture matching the immediate conflict',
      englishReaction: 'Natural facial reaction matching the active speaker and silent listener',
      dialogue: speaker ? `${speaker}: "${dialogue}"` : '',
      dialogueSpeaker: speaker,
      dialogueIntent: intent,
      dialogueRespondsTo: respondsTo,
      visibleCharacters,
      silentBeatReason: speaker ? '' : 'A deliberate reaction pause while the audience reads the expression.',
      voiceTag: '',
      camera: { shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Slow push in', framing: 'Vertical 9:16 composition' },
      lighting: 'Warm cinematic restaurant practical lighting',
      location: { environmentType: 'indoor', description: 'Modern upscale restaurant', timeOfDay: 'Evening', weather: 'Clear' },
      props: ['Serving tray'],
      imagePrompt: '',
      videoPrompt: '',
    };
  });
}

function compileMicrodrama(overrides = {}) {
  return compileCanonicalStoryboardBlueprint({
    characters,
    scenes: makeScenes(),
    ...overrides,
  }, {
    categoryId: 'microdrama',
    isAdOrAffiliate: false,
    styleSpec: { id: 'cinematic_realistic', label: 'Cinematic Realistic', promptKeywords: '35mm anamorphic, natural film grain', negativePrompt: 'cartoon, anime' },
    targetAspectRatio: '9:16',
    totalSec: 15,
    resolvedTargetModel: 'kling-3-0',
    includeVoiceover: true,
    dialogueMode: 'character_dialogue',
    dialogLanguage: 'indonesian',
    targetPanelCount: 8,
    hasModelImg: false,
    hasCoStarImg: false,
    referenceLockMode: 'face_only_adaptive',
  });
}

describe('Microdrama Codeblock 2 — visual/dialogue alignment', () => {
  it('keeps named speakers separate from spoken text and locks the storyboard grid as reference-only', () => {
    const result = compileMicrodrama();
    expect(result.videoPromptJson.category_id).toBe('microdrama');
    expect(result.videoPromptJson.storyboard_reference_rule).toContain('shot-list reference only');
    expect(result.videoPromptJson.negative_prompt).toContain('visible storyboard grid');
    expect(result.videoPromptJson.timeline[0].audio).toContain('speaker: Raka');
    expect(result.videoPromptJson.timeline[0].audio).toContain('"Saya minta manajer datang."');
    expect(result.videoPromptJson.timeline[0].audio).not.toContain('"Raka:');
    expect(result.videoPromptJson.audio_design.voiceover.lines[0].speaker).toBe('Raka');
    expect(result.videoPromptJson.audio_design.voiceover.lines[0].line).toBe('Saya minta manajer datang.');
    expect(result.validationReport.microdramaPanelAlignmentRuleCompliant).toBe(true);
  });

  it('does not assign a generic or unknown speaker by rotation', () => {
    const scenes = makeScenes();
    scenes[0].dialogue = 'named character: "Saya minta manajer datang."';
    scenes[0].dialogueSpeaker = 'named character';
    const result = compileMicrodrama({ scenes });
    expect(result.scenes[0].dialogue).toBe('');
    expect(result.validationReport.microdramaQualityRuleCompliant).toBe(false);
  });

  it('does not truncate a Microdrama sentence when allocating a panel voice line', () => {
    const spec = buildPanelTimelineSpec(15, 8);
    const allocated = allocateVoiceoverAcrossPanels(
      [{ rawVo: 'Raka: Gak bakal ada yang percaya ini.' }],
      spec,
      { preserveSpeakerPrefix: true, preserveFullLine: true }
    );
    expect(allocated.panelLines[0]).toContain('Gak bakal ada yang percaya ini.');
  });

  it('preserves full Microdrama dialogue when video duration is changed', () => {
    const result = compileMicrodrama();
    const edited = synchronizeVideoJsonDuration(result.videoPromptJson, 30, 8);
    const finalLine = edited.audio_design.voiceover.lines.find((line) => line.speaker === 'Sari' && line.line.includes('Saya sudah minta maaf'));
    expect(finalLine?.line).toBe('Saya sudah minta maaf.');
  });

  it('keeps complete Microdrama utterances within short-runtime speech slots and reserves the final panel as silence', () => {
    const spec = buildPanelTimelineSpec(10, 8);
    const candidates = [
      'Raka: Kita harus bicara sekarang.',
      'Sari: Aku sudah menunggu dari tadi.',
      'Raka: Surat itu ada di meja.',
      'Sari: Aku tidak pernah menyentuhnya.',
      'Raka: Lalu siapa yang membukanya?',
      'Sari: Aku belum tahu jawabannya.',
      'Raka: Kita cari bersama sekarang.',
      'Sari: Baik, aku ikut denganmu.',
    ];
    const allocated = allocateVoiceoverAcrossPanels(
      candidates.map((rawVo, index) => ({ rawVo, faceVisible: true, voiceTag: '' })),
      spec,
      { preserveSpeakerPrefix: true, preserveFullLine: true }
    );
    const selected = allocated.panelLines.filter(Boolean);
    const totalWords = selected.map(line => line.replace(/^[^:]+:\s*/, '').split(/\s+/).length).reduce((sum, n) => sum + n, 0);
    expect(selected.length).toBeLessThanOrEqual(spec.maxSpokenPanels);
    expect(totalWords).toBeLessThanOrEqual(spec.maxTotalVoWords);
    expect(allocated.panelLines[7]).toBe('');
    for (const line of selected) expect(candidates).toContain(line);
  });

  it('keeps valid Character Bible names longer than 24 characters through duration synchronization', () => {
    const longSpeaker = 'Arianna Maharani Kusumawardhani';
    const spec = buildPanelTimelineSpec(15, 8);
    const videoJson = {
      task: 'image-to-video',
      category_id: 'microdrama',
      dialogue_mode: 'character_dialogue',
      duration_seconds: 15,
      timeline: spec.slots.map((time, index) => ({
        frame_ref: 'panel ' + (index + 1),
        time,
        action: 'Two characters speak in the restaurant',
        camera_move: 'Medium Close-Up',
        motion_intensity: 'medium',
        transition_to_next: 'natural motion cut',
        audio: index === 0
          ? 'SFX: Restaurant ambience | Dialogue [Character Lip-Sync, speaker: ' + longSpeaker + ']: "Saya minta manajer datang."'
          : 'SFX: Restaurant ambience — breathing pause, no spoken dialogue',
      })),
      audio_design: {
        music_mood: 'Cinematic tension',
        sfx_layers: 'Restaurant ambience',
        voiceover: {
          coverage_rule: 'Natural dialogue',
          voice_match_rule: 'Speaker metadata is separate from speech',
          lines: [{ time: spec.slots[0], line: 'Saya minta manajer datang.', speaker: longSpeaker }],
          total_word_limit: '15 seconds',
        },
      },
    };
    const edited = synchronizeVideoJsonDuration(videoJson, 30, 8);
    expect(edited.audio_design.voiceover.lines[0].speaker).toBe(longSpeaker);
    expect(edited.audio_design.voiceover.lines[0].line).toBe('Saya minta manajer datang.');
    expect(edited.timeline[0].audio).toContain('speaker: ' + longSpeaker);
  });
});
