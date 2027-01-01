import { dramaTextNegative } from '../lib/flowstoryboard/drama-text.mjs';
import { describe, expect, it } from 'vitest';
import {
  classifyPanelVoiceoverDelivery,
  extractQuotedDialogueOrNull,
  isStageDirectionNotDialogue,
  sanitizeVoiceoverLine,
  getCategoryNegativePrompt,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  allocateVoiceoverAcrossPanels,
  buildPanelTimelineSpec,
} from '@/lib/flowstoryboard/video-duration.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  applyDurationToProject,
  applyVoiceoverModeToVideoJson,
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
} from '@/lib/prompt-compiler';
import { CONTENT_CATEGORIES, CONTEXT_PRESETS } from '@/context-engine';
import type { Project, StoryboardVideoPromptJSON } from '@/types';

describe('Voiceover Forensic Quality Guardrails (5 Root-Cause Fixes)', () => {
  it('applies exact-script pronunciation negatives across categories without removing category-specific rules', () => {
    const categoryIds = [
      'affiliate-marketing',
      'product-story',
      'stickman',
      'scenic-aesthetic',
      'howto-cooking',
      'time-travel',
      'microdrama',
      'comedy-meme',
    ];

    for (const categoryId of categoryIds) {
      const project: Project = {
        id: `voice_neg_${categoryId}`,
        userId: 'u1',
        name: 'Voiceover Negative Prompt Regression',
        categoryId,
        includeVoiceoverInVideo: true,
        contextProfile: CONTEXT_PRESETS.indonesia_natural,
        characters: [],
        scenes: [],
        status: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const image = generateStoryboardImageJson(project);
      const video = generateStoryboardVideoJson(project, image, { includeVoiceover: true });
      const negatives = video.negative_prompt.toLowerCase();

      expect(negatives).toContain('mispronounced words syllables or phonemes');
      expect(negatives).toContain('mispronounced brand product character place or technical names');
      expect(negatives).toContain('omitted substituted reordered or paraphrased words');
      expect(negatives).toContain('added filler words ad-libs or unrequested voiceover lines');

      const categoryNegative = getCategoryNegativePrompt(categoryId);
      if (categoryNegative) {
        for (const clause of dramaTextNegative(categoryId,categoryNegative).split(',').map(c=>c.trim()).filter(Boolean)) {
          expect(video.negative_prompt.toLowerCase()).toContain(clause.toLowerCase());
        }
      }
    }

    const silentProject: Project = {
      id: 'voice_neg_silent',
      userId: 'u1',
      name: 'Silent Voiceover Regression',
      categoryId: 'stickman',
      includeVoiceoverInVideo: false,
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      characters: [],
      scenes: [],
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const silentImage = generateStoryboardImageJson(silentProject);
    const silentVideo = generateStoryboardVideoJson(silentProject, silentImage, { includeVoiceover: false });
    expect(silentVideo.negative_prompt).toContain('no voiceover');
    expect(silentVideo.negative_prompt).not.toContain('mispronounced words syllables or phonemes');
  });

  it('Fix #1 & #4: blocks camera/stage directions from VO, rescues embedded quotes, normalizes "swafoto", and never leaves dangling prepositions', () => {
    // Exact stage-direction leaks observed in gemini_generated_video_1d366795.mp4
    expect(isStageDirectionNotDialogue('Kamera swafoto di tangan vlogger, ia menunjuk.')).toBe(true);
    expect(isStageDirectionNotDialogue('Kamera bergeser ke jalur sempit di antara pepohonan.')).toBe(true);
    expect(
      isStageDirectionNotDialogue('Kamera swafoto melebar, vlogger menyapa Triceratops dari balik batang pohon.')
    ).toBe(true);
    expect(isStageDirectionNotDialogue('Kamera merekam kawannya yang berlari.')).toBe(true);

    expect(sanitizeVoiceoverLine('Kamera swafoto di tangan vlogger, ia menunjuk.', 8)).toBe('');
    expect(sanitizeVoiceoverLine('Kamera bergeser ke jalur sempit di antara pepohonan.', 8)).toBe('');
    expect(
      sanitizeVoiceoverLine(
        'Panel 5 [Twist]: Kamera swafoto melebar, vlogger menyapa Triceratops dari balik batang pohon.',
        10
      )
    ).toBe('');

    // Rescues genuine spoken quote inside a mixed storyBeat string
    const mixedBeat =
      'Panel 1 [0-3d · Hook Kejadian]: Kamera swafoto di tangan vlogger, ia menunjuk lembah: "Guys, lihat Triceratops asli!"';
    expect(extractQuotedDialogueOrNull(mixedBeat)).toBe('Guys, lihat Triceratops asli!');
    expect(sanitizeVoiceoverLine(mixedBeat, 8)).toBe('Guys, lihat Triceratops asli!');

    // Normalizes stiff unpronounceable translationese ("swafoto" -> "selfie") in genuine spoken lines
    expect(sanitizeVoiceoverLine('Ayo kita ambil swafoto bareng dulu!', 8)).toBe(
      'Ayo kita ambil selfie bareng dulu!'
    );

    // Never slices mid-preposition ("di antara", "dari balik")
    const longSpoken = 'Guys lihat dinosaurus raksasa sedang berjalan pelan di antara pepohonan paku purba';
    const trimmed = sanitizeVoiceoverLine(longSpoken, 9);
    expect(trimmed).toBe('Guys lihat dinosaurus raksasa sedang berjalan pelan');
    expect(trimmed).not.toMatch(/\b(di|antara|dari|balik)$/i);
  });

  it('Fix #1: never leaks scene.summary into CODE BLOCK 1 or CODE BLOCK 2 when voiceoverLine and dialogue are empty', () => {
    const now = new Date().toISOString();
    const projectWithSummariesOnly: Project = {
      id: 'proj_no_summary_leak',
      userId: 'u1',
      name: 'Vlog Lembah Dinosaurus',
      categoryId: 'time-travel',
      includeVoiceoverInVideo: true,
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      selectedIdea: {
        id: 'idea_dino',
        title: 'Vlog Lembah Dinosaurus',
        cameraMode: 'vlog_host',
        hook: 'Detik pertama bertemu Triceratops!',
        premise: 'Penjelajah waktu vlog di zaman Kapur.',
        synopsis: 'Menyusuri lembah purba.',
        storyBeats: ['Hook', 'Jalan', 'Sembunyi', 'Penutup'],
        conflict: 'Triceratops mendekat',
        ending: 'Berhasil selamat',
        estimatedDuration: '10s',
        visualStyle: 'cinematic_realistic',
        suggestedLocation: 'Lembah Kapur Purba',
        localizationNotes: 'Santai',
        creativeRationale: 'Viral vlog',
        categoryId: 'time-travel',
        saved: false,
        createdAt: now,
      },
      characters: [
        {
          id: 'c1',
          projectId: 'proj_no_summary_leak',
          name: 'Alya',
          role: 'Vlogger',
          appearance: 'Wanita muda 23 tahun berjaket krem',
          clothing: 'Jaket lapangan krem',
          personality: 'Berani',
          consistencyAnchors: ['Jaket lapangan krem'],
        },
      ],
      scenes: Array.from({ length: 8 }, (_, idx) => ({
        id: `s_${idx + 1}`,
        projectId: 'proj_no_summary_leak',
        sceneNumber: idx + 1,
        beatTitle: `Panel ${idx + 1}`,
        purpose: 'Progresi cerita',
        summary: `Kamera swafoto merekam Alya di panel ${idx + 1} menyusuri hutan purba.`,
        location: {
          environmentType: 'natural',
          description: 'Hutan pakis zaman purba',
          timeOfDay: 'Pagi berkabut',
          weather: 'Lembap',
        },
        characterActions: 'Alya melangkah hati-hati di tanah berlumpur.',
        props: ['Kamera vlog'],
        dialogue: idx === 0 ? 'Guys, kita beneran di zaman dinosaurus!' : '',
        voiceoverLine: '',
        camera: {
          shot: 'Medium Shot',
          angle: 'Eye-level',
          movement: 'Handheld selfie track',
          framing: 'Center framed',
        },
        lighting: 'Diffused misty jungle sunlight',
        continuityAnchors: ['Jaket lapangan krem'],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: 'blurry',
        locked: false,
      })),
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    const imgJson = generateStoryboardImageJson(projectWithSummariesOnly);
    const vidJson = generateStoryboardVideoJson(projectWithSummariesOnly, imgJson);

    expect(vidJson.audio_design.voiceover.lines).toHaveLength(1);
    expect(vidJson.audio_design.voiceover.lines[0].line).toBe('Guys, kita beneran di zaman dinosaurus!');
    expect(vidJson.timeline[0].audio).toContain('Guys, kita beneran di zaman dinosaurus!');
    expect(JSON.stringify(vidJson.audio_design.voiceover.lines)).not.toContain('Kamera swafoto');
    expect(JSON.stringify(vidJson.timeline)).not.toContain('menyusuri hutan purba');
    expect(imgJson.panels[1].voiceover).toBe('');

    // Muting and re-enabling VO via applyVoiceoverModeToVideoJson must also NEVER leak scene.summary
    const muted = applyVoiceoverModeToVideoJson(vidJson, projectWithSummariesOnly, false);
    expect(muted.audio_design.voiceover.lines).toEqual([]);
    const reEnabled = applyVoiceoverModeToVideoJson(muted, projectWithSummariesOnly, true);
    expect(reEnabled.audio_design.voiceover.lines).toHaveLength(1);
    expect(JSON.stringify(reEnabled.audio_design.voiceover.lines)).not.toContain('Kamera swafoto');
  });

  it('Fix #2, #3 & #5: calibrates 10s Dinosaur Vlog to <= 4 spoken beats / <= 18 words, turns back-turned hiding panel into SFX pause, reserves Panel 8 landing buffer, and enforces -14 LUFS / -8 dB ducking', () => {
    const spec10 = buildPanelTimelineSpec(10, 8);
    expect(spec10.maxSpokenPanels).toBe(4);
    expect(spec10.maxTotalVoWords).toBe(18);
    expect(spec10.finalPanelWordLimit).toBe(0);
    expect(spec10.endBufferSeconds).toBeGreaterThanOrEqual(1.0);

    const blueprint = {
      characters: [
        {
          name: 'Alya',
          role: 'Vlogger Lintas Zaman',
          englishAnchor:
            '23-year-old Indonesian woman with long dark wavy hair, wearing mud-splattered olive explorer jacket and backpack.',
        },
      ],
      worldBible: {
        name: 'Lembah Kapur Triceratops',
        environmentType: 'historical',
        englishEnvironment: 'Misty Cretaceous valley with giant tree ferns, muddy trail, and volcanic peaks',
      },
      scenes: [
        {
          sceneNumber: 1,
          englishBeat: 'Selfie Hook',
          englishAction: 'Alya faces handheld selfie camera with wide amazed eyes and parted lips speaking mid-sentence',
          englishSfx: 'Distant dinosaur bellow and jungle wind',
          camera: { shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Handheld selfie walk' },
          voiceoverLine: 'Guys, itu Triceratops asli di belakang!',
        },
        {
          sceneNumber: 2,
          englishBeat: 'Narrow Mud Trail',
          englishAction: 'Boots splashing through wet prehistoric mud along narrow fern path',
          englishSfx: 'Wet mud squelch and heavy rustling ferns',
          camera: { shot: 'Low Angle Shot', angle: 'Low angle', movement: 'Tracking forward' },
          voiceoverLine: 'Kamera bergeser ke jalur sempit di antara pepohonan.', // Stage leak -> must be blocked!
        },
        {
          sceneNumber: 3,
          englishBeat: 'Spotting Giant Horn',
          englishAction: 'Alya whispers urgently toward selfie lens while glancing over her shoulder at Triceratops',
          englishSfx: 'Deep low-frequency dinosaur rumble and snapping twigs',
          camera: { shot: 'Close-Up', angle: 'Eye-level', movement: 'Subtle handheld push in' },
          voiceoverLine: 'Suaranya dekat banget, jangan berisik!',
        },
        {
          sceneNumber: 4,
          englishBeat: 'Herd Crossing',
          englishAction: 'Massive Triceratops steps across misty clearing shaking puddles',
          englishSfx: 'Booming heavy footsteps vibrating water ripples',
          camera: { shot: 'Wide Shot', angle: 'Low angle', movement: 'Slow pan right' },
          voiceoverLine: 'Ukuran tanduknya benar benar luar biasa besar sekali',
        },
        {
          sceneNumber: 5,
          englishBeat: 'Hiding Behind Trunk',
          englishAction: 'Alya crouching and hiding behind giant tree trunk with back turned to camera watching Triceratops pass',
          englishSfx: 'Heavy dinosaur breathing and bark creaking inches away',
          camera: { shot: 'Medium Shot', angle: 'Over-the-shoulder', movement: 'Handheld tense hold' },
          voiceoverLine: 'Kita sembunyi dulu di sini ya teman teman',
        },
        {
          sceneNumber: 6,
          englishBeat: 'Face-to-Face Relief',
          englishAction: 'Alya turns back toward selfie camera exhaling in disbelief with parted lips',
          englishSfx: 'Soft exhale and distant pterosaur cry',
          camera: { shot: 'Close-Up', angle: 'Eye-level', movement: 'Gentle push in' },
          voiceoverLine: 'Astaga barusan lewat tepat sebelah kita!',
        },
        {
          sceneNumber: 7,
          englishBeat: 'Golden Valley Reveal',
          englishAction: 'Alya smiles in awe speaking directly to camera as herd grazes behind her',
          englishSfx: 'Warm prehistoric breeze and gentle herd calls',
          camera: { shot: 'Medium Wide Shot', angle: 'Eye-level', movement: 'Slow pull out' },
          voiceoverLine: 'Gila, pengalaman paling nekat hidupku!',
        },
        {
          sceneNumber: 8,
          englishBeat: 'Final Payoff Hold',
          englishAction: 'Alya lowers selfie angle holding steady awestruck gaze over misty prehistoric valley',
          englishSfx: 'Majestic ambient valley wind and echoing dinosaur call',
          camera: { shot: 'Wide Cinematic Shot', angle: 'Eye-level', movement: 'Smooth final hold' },
          voiceoverLine: 'Jangan lupa ikuti perjalanan waktu berikutnya ya!',
        },
      ],
    };

    const compiled: any = compileCanonicalStoryboardBlueprint(blueprint, {
      idea: { title: 'Vlog Lembah Triceratops', categoryId: 'time-travel', cameraMode: 'vlog_host' },
      categoryId: 'time-travel',
      isAdOrAffiliate: false,
      totalSec: 10,
      includeVoiceover: true,
      hasModelImg: true,
      referenceLockMode: 'face_only_adaptive',
      cameraMode: 'vlog_host',
    });

    const videoJson: StoryboardVideoPromptJSON = compiled.videoPromptJson;
    const voLines = videoJson.audio_design.voiceover.lines;

    // 1. Max 4 spoken beats and <= 18 total words across 10s
    expect(voLines.length).toBeLessThanOrEqual(4);
    const totalWords = voLines
      .map((l) => l.line)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;
    expect(totalWords).toBeLessThanOrEqual(18);

    // 2. Panel 2 stage leak ("Kamera bergeser...") was completely blocked
    expect(JSON.stringify(voLines)).not.toContain('Kamera bergeser');

    // 3. Panel 5 (back turned / hiding behind trunk) was deprioritized into a pure SFX breathing pause!
    expect(videoJson.timeline[4].audio).toContain('breathing pause, no spoken VO');
    expect(videoJson.timeline[4].audio).not.toContain('VO [On-Camera Lip-Sync');

    // 4. Panel 8 (8.7s-10.0s) has ZERO spoken VO so audio never cuts off at 10.00s!
    expect(voLines.some((l) => l.time === '8.7s-10.0s')).toBe(false);
    expect(videoJson.timeline[7].audio).toContain('breathing pause, no spoken VO');

    // 5. Front-facing speaking panels explicitly specify On-Camera Lip-Sync & -8 dB SFX ducking, plus -14 LUFS mix & anti-clipping negatives
    expect(videoJson.timeline[0].audio).toContain('(-8 dB ducked under speech)');
    expect(videoJson.timeline[0].audio).toContain('VO [On-Camera Lip-Sync');
    expect(videoJson.audio_design.voiceover.coverage_rule).toContain('-14 LUFS');
    expect(videoJson.audio_design.sfx_layers).toContain('-8 dB');
    expect(videoJson.negative_prompt).toContain('cut-off speech at end of video');
    expect(videoJson.negative_prompt).toContain('loud 0dBFS clipping vocals');

    const report = validateStoryboardPackage(compiled.imagePromptJson, videoJson);
    expect(report.voiceoverRuleCompliant).toBe(true);
    expect(compiled.validationReport.voiceoverRuleCompliant).toBe(true);
  });

  it('Fix #2 & #3: rescues Panel 8 closing line into Panel 7 when Panel 7 is empty on 10s, and tags Off-Camera / First-Person POV accurately', () => {
    const spec10 = buildPanelTimelineSpec(10, 8);
    const rescued = allocateVoiceoverAcrossPanels(
      [
        { rawVo: 'Guys, lihat candi megah ini!', faceVisible: true },
        { rawVo: '', faceVisible: true },
        { rawVo: 'Ukiran batunya masih utuh banget!', faceVisible: true },
        { rawVo: '', faceVisible: true },
        { rawVo: '', faceVisible: false },
        { rawVo: '', faceVisible: true },
        { rawVo: '', faceVisible: true }, // Panel 7 empty
        { rawVo: 'Kita balik sebelum portal tertutup!', faceVisible: true }, // Panel 8 closing line -> rescued to Panel 7!
      ],
      spec10
    );

    expect(rescued.panelLines[6]).toBe('Kita balik sebelum portal tertutup!');
    expect(rescued.panelLines[7]).toBe('');

    // Orientation classification checks
    const backTurned = classifyPanelVoiceoverDelivery({
      shot: 'Medium Shot',
      angle: 'Over-the-shoulder',
      actionText: 'Protagonist walking away from behind toward temple gate',
      cameraMode: 'cinematic_third_person',
    });
    expect(backTurned.mode).toBe('off_camera_vo');
    expect(backTurned.faceVisible).toBe(false);
    expect(backTurned.audioVoLabel).toContain('NO lip-sync');

    const povMode = classifyPanelVoiceoverDelivery({
      shot: 'Wide POV',
      angle: 'First-person POV',
      actionText: 'Hands reach out to touch ancient stone relief',
      cameraMode: 'first_person_pov',
    });
    expect(povMode.mode).toBe('first_person_pov_vo');
    expect(povMode.faceVisible).toBe(false);
    expect(povMode.audioVoLabel).toContain('First-Person POV Vlogger');
  });

  it('Fix #2: switching a 30s storyboard down to 10s via applyDurationToProject automatically re-paces VO to <= 4 beats / <= 18 words with clean Panel 8 buffer', () => {
    const now = new Date().toISOString();
    const project30: Project = {
      id: 'proj_switch_30_to_10',
      userId: 'u1',
      name: 'Eksplorasi Majapahit',
      categoryId: 'time-travel',
      includeVoiceoverInVideo: true,
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      selectedIdea: {
        id: 'idea_30',
        title: 'Eksplorasi Majapahit',
        hook: 'Pagi di Trowulan!',
        premise: 'Vlog pasar Majapahit.',
        synopsis: '8 panel perjalanan.',
        storyBeats: ['1', '2', '3', '4', '5', '6', '7', '8'],
        conflict: 'Koin kuno',
        ending: 'Pulang',
        estimatedDuration: '30s',
        visualStyle: 'cinematic_realistic',
        suggestedLocation: 'Trowulan',
        localizationNotes: 'ID',
        creativeRationale: 'Viral',
        categoryId: 'time-travel',
        saved: false,
        createdAt: now,
      },
      characters: [
        {
          id: 'c1',
          projectId: 'proj_switch_30_to_10',
          name: 'Raka',
          role: 'Vlogger',
          appearance: 'Pria muda 25 tahun',
          clothing: 'Kemeja tenun',
          personality: 'Ramah',
          consistencyAnchors: ['Kemeja tenun'],
        },
      ],
      scenes: Array.from({ length: 8 }, (_, idx) => ({
        id: `sc_${idx + 1}`,
        projectId: 'proj_switch_30_to_10',
        sceneNumber: idx + 1,
        beatTitle: `Beat ${idx + 1}`,
        purpose: 'Cerita',
        summary: `Ringkasan panel ${idx + 1}`,
        location: { environmentType: 'historical', description: 'Pasar Trowulan', timeOfDay: 'Pagi', weather: 'Cerah' },
        characterActions: 'Berbicara di pasar',
        props: ['Koin kepeng'],
        voiceoverLine: `Kalimat vlogger santai nomor ${idx + 1} di pasar kuno.`,
        dialogue: `Kalimat vlogger santai nomor ${idx + 1} di pasar kuno.`,
        camera: { shot: 'Medium Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Rule of thirds' },
        lighting: 'Warm morning sun',
        continuityAnchors: ['Kemeja tenun'],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: 'blurry',
        locked: false,
      })),
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    const img30 = generateStoryboardImageJson(project30);
    const vid30 = generateStoryboardVideoJson(project30, img30);
    expect(vid30.audio_design.voiceover.lines.length).toBeGreaterThanOrEqual(7);

    const patch10 = applyDurationToProject(
      { ...project30, masterStoryboardImagePrompt: img30, masterStoryboardVideoPrompt: vid30 },
      '10s'
    );
    const vid10 = patch10.masterStoryboardVideoPrompt as StoryboardVideoPromptJSON;
    expect(vid10.duration_seconds).toBe(10);
    expect(vid10.audio_design.voiceover.lines.length).toBeLessThanOrEqual(4);
    expect(vid10.audio_design.voiceover.lines.some((l) => l.time === '8.7s-10.0s')).toBe(false);
    expect(patch10.storyboardValidationReport?.voiceoverRuleCompliant).toBe(true);
  });

  it('Enforces all 5 voiceover guardrails across all 24 categories tailored per archetype without cross-category mixing', () => {
    expect(CONTENT_CATEGORIES).toHaveLength(24);

    // Category-specific stage notes in How-To, Commercial, and Thought Experiment must also be blocked
    expect(sanitizeVoiceoverLine('Overhead flat-lay alat dan bahan di atas meja.', 8)).toBe('');
    expect(sanitizeVoiceoverLine('Tangan kreator memotong bawang di talenan kayu.', 8)).toBe('');
    expect(sanitizeVoiceoverLine('Model memperlihatkan produk ke arah kamera.', 8)).toBe('');
    expect(sanitizeVoiceoverLine('Layar menampilkan teks diskon besar.', 8)).toBe('');

    // Overhead hands-only (How-To), Macro Packshot (Commercial), and 3D Cutaway (What-If) disable lip-sync
    expect(
      classifyPanelVoiceoverDelivery({
        shot: 'Overhead flat-lay',
        actionText: 'Hands slicing fresh garlic cleanly',
      }).faceVisible
    ).toBe(false);
    expect(
      classifyPanelVoiceoverDelivery({
        shot: 'Macro Extreme Close-Up',
        actionText: 'Product packshot with water droplets',
      }).faceVisible
    ).toBe(false);
    expect(
      classifyPanelVoiceoverDelivery({
        shot: '3D cross-section',
        actionText: 'Cutaway diagram of tectonic plates shifting',
      }).faceVisible
    ).toBe(false);

    const silentCategoryIds = new Set([
      'stickman',
      'satisfying-restoration',
      'scenic-aesthetic',
      'ai-transformation',
      'miniature-giant',
    ]);
    const commercialCategoryIds = new Set(['product-story', 'affiliate-marketing']);

    const now = new Date().toISOString();
    for (const cat of CONTENT_CATEGORIES) {
      const isCommercial = commercialCategoryIds.has(cat.id);
      const isSilentDefault = silentCategoryIds.has(cat.id);
      const sceneCount = isCommercial ? 9 : 8;

      const proj: Project = {
        id: `proj_${cat.id}`,
        userId: 'u1',
        name: `Test ${cat.name}`,
        categoryId: cat.id,
        contextProfile: CONTEXT_PRESETS.indonesia_natural,
        selectedIdea: {
          id: `idea_${cat.id}`,
          title: `Uji ${cat.name}`,
          hook: 'Pembuka tajam!',
          premise: 'Uji lintas 24 kategori.',
          synopsis: 'Alur utuh.',
          storyBeats: ['1', '2', '3', '4'],
          conflict: 'Tantangan',
          ending: 'Selesai',
          estimatedDuration: '10s',
          visualStyle: 'cinematic_realistic',
          suggestedLocation: 'Studio',
          localizationNotes: 'ID',
          creativeRationale: 'Test',
          categoryId: cat.id,
          saved: false,
          createdAt: now,
        },
        characters: [
          {
            id: 'c1',
            projectId: `proj_${cat.id}`,
            name: 'Subjek Uji',
            role: 'Utama',
            appearance: 'Konsisten',
            clothing: 'Pakaian rapi',
            personality: 'Natural',
            consistencyAnchors: ['Pakaian rapi'],
          },
        ],
        scenes: Array.from({ length: sceneCount }, (_, idx) => ({
          id: `s_${idx + 1}`,
          projectId: `proj_${cat.id}`,
          sceneNumber: idx + 1,
          beatTitle: `Beat ${idx + 1}`,
          purpose: 'Uji',
          summary: `Kamera merekam adegan ${idx + 1}`,
          location: { environmentType: 'indoor', description: 'Ruang', timeOfDay: 'Pagi', weather: 'Cerah' },
          characterActions: idx === 4 ? 'Subjek membelakangi kamera berjalan pelan' : 'Berbicara dengan jelas',
          props: ['Objek'],
          voiceoverLine: idx === 1 ? 'Kamera swafoto merekam meja kerja.' : `Kalimat jernih ke ${idx + 1} yang mudah diucapkan.`,
          dialogue: idx === 1 ? 'Kamera swafoto merekam meja kerja.' : `Kalimat jernih ke ${idx + 1} yang mudah diucapkan.`,
          camera: { shot: 'Medium Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Rule of thirds' },
          lighting: 'Natural key light',
          continuityAnchors: ['Pakaian rapi'],
          imagePrompt: '',
          videoPrompt: '',
          negativePrompt: 'blurry',
          locked: false,
        })),
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      };

      const img = generateStoryboardImageJson(proj);
      const vid = generateStoryboardVideoJson(proj, img);
      const report = validateStoryboardPackage(img, vid);

      expect(report.voiceoverRuleCompliant).toBe(true);
      expect(JSON.stringify(vid.audio_design.voiceover.lines)).not.toContain('Kamera swafoto');

      if (isSilentDefault) {
        expect(vid.audio_design.voiceover.lines).toEqual([]);
        expect(vid.negative_prompt).toContain('no voiceover');
      } else if (isCommercial) {
        // Commercial 9-panel keeps its own 2-window ~50% coverage schema with -14 LUFS & -8 dB ducking
        expect(vid.timeline).toHaveLength(9);
        expect(vid.audio_design.voiceover.lines.length).toBeLessThanOrEqual(2);
        expect(vid.audio_design.voiceover.coverage_rule).toContain('-14 LUFS');
        expect(vid.timeline[8].audio).not.toContain('VO [');
      } else {
        // Non-commercial 8-panel enforces <= 4 spoken beats on 10s & clean Panel 8 landing buffer
        expect(vid.timeline).toHaveLength(8);
        expect(vid.audio_design.voiceover.lines.length).toBeLessThanOrEqual(4);
        expect(vid.audio_design.voiceover.lines.some((l) => l.time === '8.7s-10.0s')).toBe(false);
        expect(vid.audio_design.voiceover.coverage_rule).toContain('-14 LUFS');
      }
    }
  });
});
