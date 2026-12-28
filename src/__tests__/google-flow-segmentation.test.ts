// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  computeAutoClipSegmentationSpec,
  formatDurationPreset,
  parseDurationSeconds,
} from '../lib/flowstoryboard/video-duration.mjs';
import {
  polishNaturalIndonesianVo,
  sanitizeVoiceoverLine,
} from '../lib/flowstoryboard/category-defaults.mjs';
import { buildContinuousClipSegmentsPack } from '../lib/flowstoryboard/microdrama-series-engine.mjs';

function makeMockScenes(count = 8, isAffiliate = false) {
  return Array.from({ length: count }, (_, idx) => {
    const n = idx + 1;
    return {
      sceneNumber: n,
      beatTitle: isAffiliate ? `Affiliate Beat ${n}` : `Scene Beat ${n}`,
      englishAction: `Action beat ${n} with consistent wardrobe and lighting`,
      camera: {
        shot: n % 2 === 1 ? 'Medium Shot' : 'Close-Up',
        angle: 'Eye-level',
        movement: 'Slow smooth tracking move',
      },
      lighting: 'Soft golden studio key light',
      voiceoverLine: isAffiliate
        ? n === count
          ? 'Langsung cek keranjang kuning sekarang sebelum stoknya habis.'
          : `Lihat detail jahitan bahan adem ini di bagian lengan ${n}.`
        : `Kita baru saja sampai di lokasi bersejarah ini pada babak ${n}.`,
    };
  });
}

describe('Google Flow Auto-Tuning, <= 8s Multi-Clip Segmentation & Anti-Slop Natural VO', () => {
  it('supports native 8s Flow preset and automatically splits >= 30s into <= 8s segments', () => {
    expect(parseDurationSeconds('8s')).toBe(8);
    expect(formatDurationPreset(8)).toBe('8s');
    expect(formatDurationPreset(10)).toBe('10s');

    const flow8 = computeAutoClipSegmentationSpec(8, 'google-veo-3-1');
    expect(flow8.shouldSegment).toBe(false);
    expect(flow8.segmentCount).toBe(1);
    expect(flow8.isGoogleFlow).toBe(true);

    const flow15 = computeAutoClipSegmentationSpec(15, 'google-veo-3-1');
    expect(flow15.shouldSegment).toBe(true);
    expect(flow15.segmentCount).toBe(2);
    expect(flow15.segmentSeconds).toEqual([7.5, 7.5]);

    const seg30 = computeAutoClipSegmentationSpec(30, 'google-veo-3-1');
    expect(seg30.shouldSegment).toBe(true);
    expect(seg30.segmentCount).toBe(4);
    expect(seg30.segmentSeconds).toEqual([7.5, 7.5, 7.5, 7.5]);
    expect(seg30.slots).toEqual(['0.0s-7.5s', '7.5s-15.0s', '15.0s-22.5s', '22.5s-30.0s']);

    const seg60 = computeAutoClipSegmentationSpec(60, 'google-veo-3-1');
    expect(seg60.segmentCount).toBe(8);
    expect(seg60.segmentSeconds.every((s) => s <= 8)).toBe(true);

    const seg90 = computeAutoClipSegmentationSpec(90, 'universal-neutral');
    expect(seg90.segmentCount).toBe(12);
    expect(seg90.segmentSeconds.reduce((a, b) => a + b, 0)).toBeCloseTo(90, 1);

    const seg120 = computeAutoClipSegmentationSpec('1-3min', 'google-veo-3-1');
    expect(seg120.segmentCount).toBe(15);
    expect(seg120.segmentSeconds.every((s) => s <= 8)).toBe(true);
  });

  it('removes robotic Indonesian AI slop openers and prevents mid-sentence truncation', () => {
    const cleaned = polishNaturalIndonesianVo(
      'Dalam video kali ini kita akan, lihat bagaimana bahan gamis ini tetap rapi seharian. Jadi tunggu apa lagi?'
    );
    expect(cleaned).not.toMatch(/dalam video kali ini/i);
    expect(cleaned).not.toMatch(/jadi tunggu apa lagi/i);
    expect(cleaned).toMatch(/Lihat bagaimana bahan gamis ini tetap rapi seharian\./i);

    const trimmed = sanitizeVoiceoverLine(
      'Kain brokat lembut ini jatuh natural ketika dipakai berjalan menuju ruangan yang',
      8
    );
    expect(trimmed).not.toMatch(/\byang$/i);
  });

  it('builds Hybrid Google Flow 4-segment pack on 30s 8-panel story & 9-panel Affiliate with continuous VO script', () => {
    const storyPack30 = buildContinuousClipSegmentsPack({
      scenes: makeMockScenes(8, false),
      characters: [{ name: 'Raka', englishAnchor: 'Indonesian male creator in linen jacket' }],
      totalSeconds: 30,
      categoryId: 'time-travel',
      targetModel: 'google-veo-3-1',
      includeVoiceover: true,
      hasModelImg: true,
      panelCount: 8,
    });

    expect(storyPack30.shouldSegment).toBe(true);
    expect(storyPack30.segmentCount).toBe(4);
    expect(storyPack30.items[0].startPanelNumber).toBe(1);
    expect(storyPack30.items[0].endPanelNumber).toBe(2);
    expect(storyPack30.items[3].startPanelNumber).toBe(7);
    expect(storyPack30.items[3].endPanelNumber).toBe(8);
    expect(storyPack30.items.every((it) => it.breathingBufferSeconds >= 0.6)).toBe(true);
    expect(storyPack30.items[0].promptText).toContain('Google Flow (Veo 3.1)');
    expect(storyPack30.items[0].promptText).toContain('IMAGE_A');
    expect(storyPack30.fullContinuousVoiceoverScript.length).toBeGreaterThan(20);
    expect(storyPack30.fullContinuousVoiceoverScript).not.toContain('0.0s-7.5s');

    const affiliatePack30 = buildContinuousClipSegmentsPack({
      scenes: makeMockScenes(9, true),
      characters: [],
      totalSeconds: 30,
      categoryId: 'affiliate-marketing',
      targetModel: 'google-veo-3-1',
      includeVoiceover: true,
      hasModelImg: true,
      hasProductImg: true,
      productBrandName: 'Yumna Gamis',
      panelCount: 9,
    });

    expect(affiliatePack30.segmentCount).toBe(4);
    expect(affiliatePack30.items[3].endPanelNumber).toBe(9);
    expect(affiliatePack30.items[3].voiceoverText).toContain('keranjang kuning');
    expect(affiliatePack30.items[0].promptText).toContain('Zero background mirrors');

    const silentPack = buildContinuousClipSegmentsPack({
      scenes: makeMockScenes(8, false),
      totalSeconds: 30,
      categoryId: 'stickman',
      targetModel: 'google-veo-3-1',
      includeVoiceover: false,
      panelCount: 8,
    });
    expect(silentPack.items.every((it) => it.voiceoverText === '')).toBe(true);
    expect(silentPack.fullContinuousVoiceoverScript).toBe('');
  });
});

describe('Commercial handoff and spoken specifications', () => {
  it.each(['affiliate-marketing', 'product-story'])('retains the whole demo and carries the last state into clip two for %s', (categoryId) => {
    const actions = [
      'Show case', 'Open lid', 'Touch right earbud', 'Lift from right slot', 'Hold at ear',
      'Insert earbud', 'Tap once', 'Listen to translation', 'Set case on table',
    ];
    const scenes = actions.map((englishAction, i) => ({
      englishAction, voiceoverLine: i === 7 ? 'Daya tahan IPX7.' : i === 8 ? 'Cek keranjang sekarang.' : '',
    }));
    const pack = buildContinuousClipSegmentsPack({
      categoryId, scenes, panelCount: 9, totalSeconds: 15, targetModel: 'google-veo-3-1',
    });
    const [first, second] = pack.items;
    expect(first.coveredPanels).toEqual([1, 2, 3, 4, 5]);
    expect(second.coveredPanels).toEqual([6, 7, 8, 9]);
    for (const item of pack.items) {
      let last = -1;
      for (const n of item.coveredPanels) {
        const index = item.promptText.indexOf(actions[n - 1]);
        expect(index).toBeGreaterThan(last);
        last = index;
      }
      expect(item.promptText).toContain('both slots must be empty');
      expect(item.promptText).toContain('zero on-screen text');
    }
    expect(second.bridgeFromPrevLastFrame).toBe(true);
    expect(second.promptText).toContain('Prior action already completed: Hold at ear');
    expect(second.promptText).not.toContain('Show case');
    expect(second.flowUploadGuideId).toContain('frame terakhir');
    expect(second.voiceoverText).toContain('I P X 7');
    expect(second.voiceoverText).toContain('Cek keranjang sekarang.');
    expect(second.breathingBufferSeconds).toBeGreaterThanOrEqual(0.6);
  });

  it('does not leave half a rating or model code at the cut', () => {
    const fit = (text, cap) => sanitizeVoiceoverLine(text, cap, { commercial: true });
    expect(fit('Pakai XT80.', 5)).toBe('Pakai X T 8 0.');
    expect(fit('Baterai 40 jam, IPX7. Cek keranjang sekarang.', 7)).toBe('Cek keranjang sekarang.');
    expect(fit('Tahan air IPX7.', 5)).toBe('');
    expect(fit('IPX cek keranjang sekarang.', 4)).toBe('cek keranjang sekarang.');
  });
});

it('keeps the active Microdrama exchanges once and in order across Flow clips', () => {
  const scenes = Array.from({ length: 8 }, (_, i) => ({
    dialogue: 'Stale dialogue', videoPrompt: 'Stale dialogue',
    beats: [{ englishAction: `Action ${i}`, turns: [
      { speaker: 'Ana', line: `Mana kunci ${i}?` },
      { speaker: 'Dio', line: `Di laci ${i}.` },
    ] }],
  }));
  for (const totalSeconds of [10, 15, 30, 60, 90]) {
    const pack = buildContinuousClipSegmentsPack({
      categoryId: 'microdrama', scenes, panelCount: 8, totalSeconds, targetModel: 'google-veo-3-1',
    });
    expect(pack.items).toHaveLength(Math.ceil(totalSeconds / 8));
    expect(pack.copyAllSegmentsPromptText).not.toContain('Stale dialogue');
    expect(pack.fullContinuousVoiceoverScript).toBe(scenes.flatMap(s => s.beats[0].turns.map(t => t.line)).join(' '));
    expect(pack.copyAllSegmentsPromptText.match(/(?:Ana|Dio): [^\n]+/g)).toEqual(
      scenes.flatMap(s => s.beats[0].turns.map(t => t.speaker + ': ' + t.line))
    );
  }
});
