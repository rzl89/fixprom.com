// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  resolveEffectivePanelSpec,
  resolveRecommendedPanelCount,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import {
  ALLOWED_VOICE_TAG_MAP,
  extractLeadingVoiceTag,
  formatTtsExportLine,
  normalizeSceneVoiceTag,
  sanitizeVoiceoverLine,
  voiceTagToVideoDeliveryPhrase,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  buildCategoryViralArcDirective,
  getCategoryNarrativeTaxonomy,
} from '@/lib/flowstoryboard/category-viral-presets.mjs';
import {
  allocateVoiceoverAcrossPanels,
  buildPanelTimelineSpec,
} from '@/lib/flowstoryboard/video-duration.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  buildTimeTravelLocationDirective,
  getTimeTravelLocationById,
} from '@/data/time-travel-locations.mjs';

describe('Keyframe Restriction, Bilingual Execution Lock, Natural Indonesian TTS & Time Travel AI Locations', () => {
  it('restricts 2-Keyframe strictly to satisfying-restoration (<=10s) across all 24 categories', () => {
    for (const cat of CONTENT_CATEGORIES) {
      const rec10 = resolveRecommendedPanelCount({ categoryId: cat.id, duration: '10s' });
      const effManual2 = resolveEffectivePanelSpec({
        mode: '2',
        categoryId: cat.id,
        duration: '10s',
      });
      const effExplicit2 = resolveEffectivePanelSpec({
        mode: 'auto',
        explicitPanelCount: 2,
        categoryId: cat.id,
        duration: '10s',
      });

      if (cat.id === 'satisfying-restoration') {
        expect(rec10.panelCount).toBe(2);
        expect(effManual2.panelCount).toBe(2);
        expect(effExplicit2.panelCount).toBe(2);
      } else {
        expect(rec10.panelCount).not.toBe(2);
        expect(effManual2.panelCount).not.toBe(2);
        expect(effExplicit2.panelCount).not.toBe(2);
      }
    }
  });

  it('normalizes stiff literal Indonesian translationese, peels leading [voiceTag], and preserves natural breathing punctuation', () => {
    expect(extractLeadingVoiceTag('[panicked] Raka: "Mereka menuju sini?!"').voiceTag).toBe('[panicked]');
    const cleaned1 = sanitizeVoiceoverLine('[panicked] Raka: "Ke sisi terbuka!"', 10, {
      preserveSpeakerPrefix: true,
    });
    expect(cleaned1).not.toContain('[');
    expect(cleaned1.toLowerCase()).not.toContain('ke sisi terbuka');
    expect(cleaned1.toLowerCase()).toContain('lari ke tempat lapang');

    const cleaned2 = sanitizeVoiceoverLine('[rushed] Mereka menuju sini... ayo!', 10);
    expect(cleaned2.toLowerCase()).not.toContain('mereka menuju sini');
    expect(cleaned2.toLowerCase()).toContain('mereka ke arah kita');
    expect(cleaned2).toContain('...');

    const cleaned3 = sanitizeVoiceoverLine('Eh lihat hasil swafoto kita?!', 10);
    expect(cleaned3.toLowerCase()).not.toContain('swafoto');
    expect(cleaned3.toLowerCase()).toContain('selfie');
  });

  it('keeps Indonesian dialogue locked in audio_design while English prose describes visual & vocal delivery (no raw brackets in video prompts)', () => {
    const pkg = compileCanonicalStoryboardBlueprint(
      {
        characters: [
          {
            name: 'Raka',
            englishAnchor: 'Indonesian time-travel vlogger wearing rugged denim jacket',
          },
          {
            name: 'Nara',
            englishAnchor: 'Indonesian paleontologist carrying worn field satchel',
          },
        ],
        scenes: [
          {
            sceneNumber: 1,
            englishBeat: 'Epoch Marker Hook',
            englishAction: 'Front camera selfie shot beside smoking volcanic vent while Jurassic ferns sway',
            voiceTag: '[breathless]',
            voiceoverLine: 'Raka: "Nara... kita nyasar ke zaman purba?!"',
            dialogue: 'Raka: "Nara... kita nyasar ke zaman purba?!"',
          },
          {
            sceneNumber: 2,
            englishBeat: 'Tremor Rising',
            englishAction: 'Close-up on Nara looking nervously toward trembling ridge',
            voiceTag: '[panicked]',
            voiceoverLine: 'Nara: "Jangan berisik, lihat ke sana!"',
            dialogue: 'Nara: "Jangan berisik, lihat ke sana!"',
          },
          { sceneNumber: 3, englishAction: 'Wide dash across prehistoric moss clearing', voiceoverLine: '' },
          { sceneNumber: 4, englishAction: 'Medium tracking beside fallen fern trunk', voiceTag: '[rushed]', voiceoverLine: 'Raka: "Lari ke tempat lapang!"', dialogue: 'Raka: "Lari ke tempat lapang!"' },
          { sceneNumber: 5, englishAction: 'Hiding behind basalt boulder, panting softly', voiceoverLine: '' },
          { sceneNumber: 6, englishAction: 'Quick over-shoulder glance at shaking dust', voiceoverLine: '' },
          { sceneNumber: 7, englishAction: 'Stepping slowly around misty ravine edge', voiceoverLine: '' },
          {
            sceneNumber: 8,
            englishBeat: 'Colossal Cliffhanger',
            englishAction: 'Camera pans up showing giant dinosaur silhouette emerging through mist',
            voiceTag: '[panicked]',
            voiceoverLine: 'Raka: "Mereka lari ke sini!"',
            dialogue: 'Raka: "Mereka lari ke sini!"',
          },
        ],
      },
      {
        categoryId: 'time-travel',
        totalSec: 30,
        targetAspectRatio: '9:16',
        resolvedTargetModel: 'google-veo-3-1',
        includeVoiceover: true,
        dialogueMode: 'character_dialogue',
      }
    );

    // Visual prompts & timeline action remain English while dialogue stays Indonesian
    expect(pkg.scenes[0].videoPrompt).toContain('Nara... kita nyasar ke zaman purba');
    expect(pkg.scenes[0].videoPrompt).not.toContain('[breathless]');
    expect(pkg.scenes[7].videoPrompt).not.toContain('[gasps, whispering]');
    expect(pkg.scenes[7].voiceTag).toBe('[gasps, whispering]');

    // Timeline audio entries convert voiceTag into prose without raw brackets
    const lastAudio = pkg.videoPromptJson.timeline[7].audio;
    expect(lastAudio).toContain('whisper');
    expect(lastAudio).not.toContain('[gasps, whispering]');

    // ElevenLabs TTS export line includes normalized [voiceTag]
    const lastLine = pkg.videoPromptJson.audio_design.voiceover.lines.find(
      (l) => l.time === pkg.videoPromptJson.timeline[7].time
    );
    expect(lastLine?.voice_tag).toBe('[gasps, whispering]');
    const ttsLine = formatTtsExportLine({
      index: 1,
      timeSlot: lastLine?.time,
      voiceTag: lastLine?.voice_tag,
      line: lastLine?.speaker ? String(lastLine.speaker) + ': ' + lastLine.line : lastLine?.line,
    });
    expect(ttsLine).toContain('[gasps, whispering] Raka: "');
  });

  it('scales dialogue budgets across 15s..120s and contrasts final-panel intonation on >=15s high-energy arcs while keeping <=10s final panel silent', () => {
    const spec10 = buildPanelTimelineSpec(10, 8);
    expect(spec10.finalPanelWordLimit).toBe(0);

    const spec30 = buildPanelTimelineSpec(30, 8);
    expect(spec30.maxSpokenPanels).toBe(8);
    expect(spec30.perPanelWordLimit).toBe(8);
    expect(spec30.finalPanelWordLimit).toBe(5);
    expect(spec30.endBufferSeconds).toBe(1.2);

    const spec60 = buildPanelTimelineSpec(60, 8);
    expect(spec60.maxSpokenPanels).toBe(8);
    expect(spec60.perPanelWordLimit).toBe(11);
    expect(spec60.maxTotalVoWords).toBe(80);

    const spec120 = buildPanelTimelineSpec(120, 8);
    expect(spec120.perPanelWordLimit).toBe(16);
    expect(spec120.endBufferSeconds).toBe(2);

    const highEnergyTag = normalizeSceneVoiceTag('[breathless]', { hasSpeech: true });
    expect(highEnergyTag).toBe('[breathless]');
    expect(typeof ALLOWED_VOICE_TAG_MAP[highEnergyTag]).toBe('string');
    expect(voiceTagToVideoDeliveryPhrase('[gasps, whispering]').toLowerCase()).toContain('whisper');

    const alloc30 = allocateVoiceoverAcrossPanels(
      [
        { rawVo: 'Lari cepat sekarang!', faceVisible: true, voiceTag: '[panicked]' },
        { rawVo: 'Awas batu jatuh!', faceVisible: true, voiceTag: '[rushed]' },
        { rawVo: '', faceVisible: true },
        { rawVo: 'Lewat sini aja!', faceVisible: true, voiceTag: '[breathless]' },
        { rawVo: '', faceVisible: false },
        { rawVo: '', faceVisible: false },
        { rawVo: '', faceVisible: false },
        { rawVo: 'Lihat di belakang...', faceVisible: true, voiceTag: '[panicked]' },
      ],
      spec30
    );
    expect(alloc30.panelVoiceTags[7]).toBe('[gasps, whispering]');
  });

  it('provides non-empty 0-3s Panel 1 genre-hook rules across all 24 categories', () => {
    expect(CONTENT_CATEGORIES.length).toBe(24);
    for (const cat of CONTENT_CATEGORIES) {
      const tax = getCategoryNarrativeTaxonomy(cat.id);
      expect(typeof tax.panel1GenreHookRuleEn).toBe('string');
      expect((tax.panel1GenreHookRuleEn || '').length).toBeGreaterThan(20);
      const directive = buildCategoryViralArcDirective({ categoryId: cat.id, stage: 'ideas' });
      expect(directive).toContain('Panel 1');
    }
    const ttTax = getCategoryNarrativeTaxonomy('time-travel');
    expect(ttTax.panel1GenreHookRuleEn).toMatch(/epoch|time-travel|period/i);
  });

  it('resolves custom AI-generated Time Travel locations cleanly ahead of static catalog entries', () => {
    const customLoc = {
      id: 'ai_tt_nusantara_royal_1',
      group: 'nusantara_royal',
      region: 'Indonesia',
      eraBadge: '1613 M · Keraton Mataram',
      titleId: 'Alun-Alun Kotagede Fajar Pertama',
      titleEn: 'Dawn at Kotagede Royal Square 1613',
      researchFactId: 'Pasar pagi dan gerbang bata merah Kotagede ramai pedagang rempah fajar.',
      englishSettingAnchor: 'Early 17th-century red brick Javanese courtyard gates at misty dawn',
      eraWardrobeHint: 'Woven Javanese kain lurik traveler cloak suited for cool morning mist',
    };

    const resolved = getTimeTravelLocationById(customLoc.id, [customLoc]);
    expect(resolved?.titleId).toBe(customLoc.titleId);

    const directive = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: customLoc.id,
      customLocation: customLoc,
      stage: 'storyboard',
    });
    expect(directive).toContain('Kotagede');
    expect(directive).toContain('1613 M');
  });
});
