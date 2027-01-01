import { isCommercialCategory, speechCost } from './commercial-continuity.mjs';
import { commercialSpeechProfile } from './commercial-copy.mjs';
/**
 * Fixprom — Universal Video Duration & Timeline Synchronizer (Browser + Node Serverless)
 *
 * Guarantees that any user-selected video duration (`5s`, `10s`, `15s`, `30s`, `60s`, `90s`, `1-3min`,
 * or range strings like `15-30s`, `30-60s`) produces mathematically exact `duration_seconds`,
 * panel `timeline[].time` slots, `on_screen_text` timestamps, `audio_design.voiceover` windows,
 * `planSummary`, and `validationReport` across both 8-panel (2x4) and 9-panel (3x3) storyboards.
 */

import {
  classifyPanelVoiceoverDelivery,
  extractLeadingVoiceTag,
  normalizeSceneVoiceTag,
  sanitizeVoiceoverLine,
  stripSpeakerPrefix,
  voiceTagToVideoDeliveryPhrase,
} from './category-defaults.mjs';
import { getMicrodramaDialogueBudget } from './microdrama-studio-rules.mjs';

function splitCharacterDialogueLine(rawLine = '', fallbackSpeaker = '') {
  const line = String(rawLine || '').trim();
  const cleanSpeech = (value) => String(value || '').replace(/^[\s"'“”‘’]+|[\s"'“”‘’]+$/g, '').trim();
  const directed = /^([^:]{1,64})\s*(?:→|->)\s*([^:]{1,64}):\s*(.+)$/i.exec(line);
  if (directed) return { speaker: directed[1].trim(), spokenText: cleanSpeech(directed[3]) };
  if (/^[^:]{1,64}\s*(?:→|->)\s*[^:]{1,64}$/i.test(line)) return { speaker: '', spokenText: '' };
  const match = /^([^:]{1,64}):\s*(.+)$/.exec(line);
  if (match) return { speaker: match[1].trim(), spokenText: cleanSpeech(match[2]) };
  if (/^[^:]{1,64}:\s*["'“”‘’]?$/i.test(line)) return { speaker: '', spokenText: '' };
  return {
    speaker: String(fallbackSpeaker || '').trim(),
    spokenText: cleanSpeech(line),
  };
}

function toSpeakerPrefixedLine(entry = {}) {
  const parsed = splitCharacterDialogueLine(entry.line || '', entry.speaker || '');
  return parsed.speaker && parsed.spokenText
    ? parsed.speaker + ': ' + parsed.spokenText
    : parsed.spokenText;
}

function getDialogueSpeakerFromAudio(audio = '') {
  const match = /\bDialogue\s*\[[^\]]*\bspeaker\s*:\s*([^,\]]+)/i.exec(String(audio || ''));
  return match?.[1]?.trim() || '';
}

const fmtTenths = (tenths) => `${(tenths / 10).toFixed(1)}s`;

/**
 * Computes natural human speech pacing (~2.0 words/sec in Bahasa Indonesia),
 * spoken-vs-SFX breathing panel ratios, and a mandatory >= 0.8s-1.3s end-of-video
 * landing buffer so voiceover NEVER sounds rushed or gets chopped off at the final frame.
 */
function computeSpeechPacingBudget(totalSeconds, panelCount) {
  if (panelCount === 1) {
    const maxWords1 = Math.max(6, Math.min(140, Math.round(totalSeconds * 1.7)));
    return {
      perPanelWordLimit: maxWords1,
      finalPanelWordLimit: maxWords1,
      maxSpokenPanels: 1,
      recommendedSpokenPanels: [1],
      maxTotalVoWords: maxWords1,
      endBufferSeconds: totalSeconds <= 10 ? 1.0 : 1.2,
      commercialMaxWords: Math.max(6, Math.round(totalSeconds * 1.4)),
      playbookWordBudgetLabel: `${Math.max(4, Math.round(maxWords1 * 0.65))}-${maxWords1} words total across the single continuous ${totalSeconds}-second shot (~1.7 words/sec with >= 1.0s final landing buffer)`,
    };
  }

  if (panelCount === 2) {
    const maxWords2 = Math.max(8, Math.min(150, Math.round(totalSeconds * 1.75)));
    const maxSpoken2 = totalSeconds <= 6 ? 1 : 2;
    const perPanel2 = Math.max(4, Math.ceil(maxWords2 / maxSpoken2));
    return {
      perPanelWordLimit: perPanel2,
      finalPanelWordLimit: totalSeconds <= 6 ? 0 : Math.max(4, perPanel2 - 2),
      maxSpokenPanels: maxSpoken2,
      recommendedSpokenPanels: maxSpoken2 === 1 ? [1] : [1, 2],
      maxTotalVoWords: maxWords2,
      endBufferSeconds: 1.0,
      commercialMaxWords: Math.max(7, Math.round(totalSeconds * 1.4)),
      playbookWordBudgetLabel: `${Math.max(5, Math.round(maxWords2 * 0.65))}-${maxWords2} words total across the 2-keyframe ${totalSeconds}-second video (~1.75 words/sec with >= 1.0s final landing buffer)`,
    };
  }

  if (panelCount === 4 || panelCount === 6) {
    const maxWordsCompact = Math.max(8, Math.min(155, Math.round(totalSeconds * 1.85)));
    const maxSpokenCompact =
      totalSeconds <= 6
        ? Math.min(2, panelCount)
        : totalSeconds <= 11
        ? Math.min(panelCount - 1, 3)
        : panelCount;
    const recCompact =
      panelCount === 4
        ? maxSpokenCompact <= 2
          ? [1, 3]
          : maxSpokenCompact === 3
          ? [1, 2, 3]
          : [1, 2, 3, 4]
        : maxSpokenCompact <= 3
        ? [1, 3, 5]
        : maxSpokenCompact <= 5
        ? [1, 2, 3, 4, 5]
        : [1, 2, 3, 4, 5, 6];
    const perPanelCompact = Math.max(4, Math.min(22, Math.ceil(maxWordsCompact / maxSpokenCompact)));
    const finalLimitCompact =
      totalSeconds <= 11 ? 0 : Math.max(4, Math.min(perPanelCompact, 10));
    return {
      perPanelWordLimit: perPanelCompact,
      finalPanelWordLimit: finalLimitCompact,
      maxSpokenPanels: maxSpokenCompact,
      recommendedSpokenPanels: recCompact,
      maxTotalVoWords: maxWordsCompact,
      endBufferSeconds: totalSeconds <= 11 ? 1.0 : 0.8,
      commercialMaxWords: Math.max(8, Math.round(totalSeconds * 1.6)),
      playbookWordBudgetLabel: `${Math.max(6, Math.round(maxWordsCompact * 0.7))}-${maxWordsCompact} words total across the ${panelCount}-panel ${totalSeconds}-second video (~1.8 words/sec with >= ${totalSeconds <= 11 ? '1.0' : '0.8'}s final landing buffer)`,
    };
  }

  if (panelCount === 9) {
    const commercialMaxWords =
      totalSeconds <= 6
        ? 7
        : totalSeconds <= 11
        ? 12
        : totalSeconds <= 16
        ? 18
        : Math.max(24, Math.round(totalSeconds * 1.35));
    const maxSpokenPanels9 =
      totalSeconds >= 50 ? 6 : totalSeconds >= 25 ? 4 : 2;
    const recommendedSpoken9 =
      totalSeconds >= 50
        ? [1, 2, 4, 5, 7, 8]
        : totalSeconds >= 25
        ? [1, 2, 5, 7]
        : [2, 7];
    const perPanelWordLimit = Math.max(
      4,
      Math.min(12, Math.ceil(commercialMaxWords / maxSpokenPanels9))
    );
    return {
      perPanelWordLimit,
      finalPanelWordLimit: 0,
      maxSpokenPanels: maxSpokenPanels9,
      recommendedSpokenPanels: recommendedSpoken9,
      maxTotalVoWords: commercialMaxWords,
      endBufferSeconds: totalSeconds <= 10 ? 1.2 : 1.0,
      commercialMaxWords,
      playbookWordBudgetLabel: `${Math.max(6, commercialMaxWords - 4)}-${commercialMaxWords} words total across the ${totalSeconds}-second video`,
    };
  }

  // 8-panel playbook / story / vlog / POV pacing
  if (totalSeconds <= 6) {
    return {
      perPanelWordLimit: 4,
      finalPanelWordLimit: 0,
      maxSpokenPanels: 2,
      recommendedSpokenPanels: [1, 5],
      maxTotalVoWords: 8,
      endBufferSeconds: 1.0,
      commercialMaxWords: 7,
      playbookWordBudgetLabel:
        `6-8 words total across the ${totalSeconds}-second video (~2.0 words/sec across max 2 spoken beats; final 1.0s reserved as SFX landing buffer — zero cutoff)`,
    };
  }

  if (totalSeconds <= 11) {
    return {
      perPanelWordLimit: 5,
      finalPanelWordLimit: 0,
      maxSpokenPanels: 4,
      recommendedSpokenPanels: [1, 3, 5, 7],
      maxTotalVoWords: 18,
      endBufferSeconds: 1.2,
      commercialMaxWords: 12,
      playbookWordBudgetLabel:
        `12-18 words total across the ${totalSeconds}-second video (~2.0 words/sec across max 4 spoken beats [Panels 1, 3, 5, 7]; Panels 2, 4, 6 breathe with environmental SFX and Panel 8 is reserved as a 1.3s visual/SFX landing buffer so VO never cuts off)`,
    };
  }

  if (totalSeconds <= 18) {
    return {
      perPanelWordLimit: 6,
      finalPanelWordLimit: 4,
      maxSpokenPanels: 6,
      recommendedSpokenPanels: [1, 2, 4, 5, 7, 8],
      maxTotalVoWords: 28,
      endBufferSeconds: 1.0,
      commercialMaxWords: 18,
      playbookWordBudgetLabel:
        `18-28 words total across the ${totalSeconds}-second video (~2.0 words/sec across max 6 spoken beats with 2 SFX breathing pauses and >= 1.0s final landing buffer before ${totalSeconds}.0s)`,
    };
  }

  if (totalSeconds <= 35) {
    return {
      perPanelWordLimit: 8,
      finalPanelWordLimit: 5,
      maxSpokenPanels: panelCount,
      recommendedSpokenPanels: Array.from({ length: panelCount }, (_, i) => i + 1),
      maxTotalVoWords: 54,
      endBufferSeconds: 1.2,
      commercialMaxWords: 40,
      playbookWordBudgetLabel:
        `40-54 words total across the ${totalSeconds}-second video (~1.8-2.0 words/sec, 4-8 words/panel, natural pauses & >= 1.2s final landing buffer so zero phrases cut off)`,
    };
  }

  // Scaled proportionally for longer durations (60s, 90s, 120s) with generous landing buffer
  const maxTotalVoWords =
    totalSeconds <= 65
      ? 80
      : totalSeconds <= 95
      ? 105
      : 120;
  const minWords = Math.round(maxTotalVoWords * 0.72);
  const perPanelWordLimit =
    totalSeconds <= 65 ? 11 : totalSeconds <= 95 ? 14 : 16;
  const finalPanelWordLimit = totalSeconds <= 65 ? 5 : 6;
  const endBufferSeconds = totalSeconds <= 65 ? 1.5 : totalSeconds <= 95 ? 1.8 : 2.0;

  return {
    perPanelWordLimit,
    finalPanelWordLimit,
    maxSpokenPanels: panelCount,
    recommendedSpokenPanels: Array.from({ length: panelCount }, (_, i) => i + 1),
    maxTotalVoWords,
    endBufferSeconds,
    commercialMaxWords: Math.round(totalSeconds * 1.35),
    playbookWordBudgetLabel:
      `${minWords}-${maxTotalVoWords} words total across the ${totalSeconds}-second video (~1.8-2.0 words/sec scaled to duration with natural pauses and >= ${endBufferSeconds.toFixed(1)}s final landing buffer)`,
  };
}

/**
 * Parses any DurationRange string or number into exact integer seconds (clamped 5..180).
 * Eliminates legacy substring bugs (e.g. '15s' matching '5s', '15-30s' matching '15s', or '30s' falling back to 10s).
 */
export function parseDurationSeconds(rawInput, fallbackSeconds = 15) {
  if (typeof rawInput === 'number' && Number.isFinite(rawInput) && rawInput > 0) {
    return Math.min(180, Math.max(5, Math.round(rawInput)));
  }

  const raw = String(rawInput || '').trim().toLowerCase();
  if (!raw) return fallbackSeconds;

  // Explicit minute ranges / presets (e.g. '1-3min', '2min', '1–3 menit')
  if (/^1\s*[-–]\s*3\s*(?:min|menit|m)\b/.test(raw)) {
    return 120;
  }
  const minMatch = /^(\d+(?:\.\d+)?)\s*(?:min|menit)\b/.exec(raw);
  if (minMatch) {
    return Math.min(180, Math.max(5, Math.round(Number(minMatch[1]) * 60)));
  }

  // Second ranges like '10-15s', '15-30s', '30-60s' -> resolve to upper preset
  const rangeMatch = /^(\d+)\s*[-–]\s*(\d+)\s*(?:s|sec|detik)?\b/.exec(raw);
  if (rangeMatch) {
    return Math.min(180, Math.max(5, Math.round(Number(rangeMatch[2]))));
  }

  // Single numeric duration like '5s', '10s', '15s', '30s', '60s', '90s', '30 detik'
  const secMatch = /(\d+(?:\.\d+)?)/.exec(raw);
  if (secMatch) {
    return Math.min(180, Math.max(5, Math.round(Number(secMatch[1]))));
  }

  return fallbackSeconds;
}

/**
 * Formats integer seconds back into a canonical Fixprom DurationRange string (`'5s'`, `'10s'`, `'15s'`, `'30s'`, `'60s'`, `'90s'`, `'1-3min'`).
 */
export function formatDurationPreset(seconds) {
  const sec = parseDurationSeconds(seconds, 15);
  if (sec === 180) return '180s';
  if (sec === 45) return '45s';
  if (sec >= 110) return '1-3min';
  if (sec >= 80) return '90s';
  if (sec >= 50) return '60s';
  if (sec >= 24) return '30s';
  if (sec >= 13) return '15s';
  if (sec >= 10) return '10s';
  if (sec >= 7) return '8s';
  return '5s';
}

/**
 * Computes automatic <= 8s continuous clip segmentation whenever total duration is >= 25s
 * (e.g. 30s -> 4 segments x 7.5s, 60s -> 8 segments x 7.5s, 90s -> 12 segments x 7.5s, 120s -> 15 segments x 8.0s)
 * or when Google Flow (Veo 3.1) targets durations > 8s. Zero manual segment configuration needed.
 */
export function computeAutoClipSegmentationSpec(
  totalSecondsInput = 30,
  targetModel = 'universal-neutral'
) {
  const totalSeconds = parseDurationSeconds(totalSecondsInput, 30);
  const modelId = String(targetModel || 'universal-neutral').toLowerCase();
  const isGoogleFlow = modelId.startsWith('google-veo');
  const maxClipSeconds = 8;
  const shouldSegment = totalSeconds >= 25 || (isGoogleFlow && totalSeconds > maxClipSeconds);

  const segmentCount = shouldSegment ? Math.max(2, Math.ceil(totalSeconds / maxClipSeconds)) : 1;
  const totalTenths = totalSeconds * 10;
  const baseTenths = Math.floor(totalTenths / segmentCount);
  const remainder = totalTenths - baseTenths * segmentCount;

  const lengthsTenths = Array.from({ length: segmentCount }, (_, idx) =>
    baseTenths + (idx >= segmentCount - remainder ? 1 : 0)
  );
  const startsTenths = [];
  let acc = 0;
  for (const len of lengthsTenths) {
    startsTenths.push(acc);
    acc += len;
  }

  const slots = lengthsTenths.map(
    (len, idx) => `${fmtTenths(startsTenths[idx])}-${fmtTenths(startsTenths[idx] + len)}`
  );
  const segmentSeconds = lengthsTenths.map((t) => Number((t / 10).toFixed(1)));
  const avgClipSeconds = Number((totalSeconds / segmentCount).toFixed(1));

  return {
    totalSeconds,
    segmentCount,
    maxClipSeconds,
    avgClipSeconds,
    shouldSegment,
    isGoogleFlow,
    slots,
    segmentSeconds,
  };
}

/**
 * Builds exact tenth-of-a-second panel time slots, durations and spoken-word budgets.
 * For `microdrama` the spoken-word budget comes ONLY from the Short Drama Studio rules:
 * 60s = 70–90 words (ceiling 100), 90s = 110–135 (ceiling 150), 120s = 145–180 (ceiling 200),
 * with one line up to 15 words at the key moment. Other categories keep the legacy pacing.
 */
/**
 * Returns the duration-scaled spoken panel numbers (1-based) for 9-panel Time Travel solo-host stories.
 */
export function getTimeTravelSpokenPanels(totalSecondsInput = 30) {
  const sec = parseDurationSeconds(totalSecondsInput, 30);
  if (sec <= 16) return [1, 2, 5, 7];
  return Array.from({ length: 9 }, (_, i) => i + 1);
}

// All longer travel-vlog shots are available for connected narration; short clips keep
// natural silence and urgent moments may pause for physical sound.
export function timeTravelSpeechProfile(panelSeconds = []) {
  if (!Array.isArray(panelSeconds) || !panelSeconds.length || panelSeconds.some(sec => !Number.isFinite(sec) || sec <= 0)) return null;
  const seconds = panelSeconds.reduce((sum, sec) => sum + sec, 0);
  const count = panelSeconds.length;
  const activePanels = count === 9 ? getTimeTravelSpokenPanels(seconds) : Array.from({length:count},(_,i)=>i+1);
  const endBufferSeconds = seconds > 16 ? 0.5 : 0;
  const rate = seconds > 16 ? 2.05 : 1.8;
  const panelWordCaps = panelSeconds.map((sec, i) => activePanels.includes(i+1)
    ? Math.max(0, Math.floor((sec - (i === count - 1 ? endBufferSeconds : 0)) * rate)) : 0);
  const maxWords = panelWordCaps.reduce((sum, n) => sum + n, 0);
  const targetMin = Math.floor(maxWords * .8);
  const coverage = 'Connected natural Bahasa Indonesia travel-vlog narration, not merely peak reactions. Open with the era/year and place if it fits; later lines explain new visible discoveries and activities in order. Leave brief natural pauses only as appropriate to the event. Off-camera host voice on POV shots; no forced lip-sync.';
  const label = `Aim for ${targetMin}–${maxWords} words across ${Math.round(seconds)}s when the visit supports that depth. Available spoken panels: ${activePanels.join(', ')}; per-shot word caps: ${panelWordCaps.join(', ')}. Compose a short complete sentence for each spoken slot. Check word counts before returning. Never pad or invent facts; leave genuinely silent shots empty.`;
  return {activePanels, panelWordCaps, maxWords, targetMin, endBufferSeconds, coverage, label};
}

export function buildPanelTimelineSpec(totalSecondsInput = 15, panelCountInput = 8, categoryId = '') {
  const spec = buildStandardPanelTimelineSpec(totalSecondsInput, panelCountInput);
  if (categoryId === 'time-travel' && (spec.panelCount === 9 || spec.totalSeconds > 16)) {
    const travelSpeechProfile = timeTravelSpeechProfile(spec.panelSeconds);
    return {
      ...spec,
      travelSpeechProfile,
      ...(spec.panelCount === 9 ? { peakPanel: 7 } : {}),
      recommendedSpokenPanels: travelSpeechProfile.activePanels,
      maxSpokenPanels: travelSpeechProfile.activePanels.length,
      finalPanelWordLimit: travelSpeechProfile.panelWordCaps.at(-1),
      perPanelWordLimit: Math.max(...travelSpeechProfile.panelWordCaps),
      maxTotalVoWords: travelSpeechProfile.maxWords,
      commercialMaxWords: travelSpeechProfile.maxWords,
      endBufferSeconds: travelSpeechProfile.endBufferSeconds,
      playbookWordBudgetLabel: travelSpeechProfile.label,
    };
  }
  const cat = String(categoryId || '').trim().toLowerCase();
  const commercialCopyProfile = commercialSpeechProfile(cat, spec.panelSeconds);
  if (commercialCopyProfile) {
    return {
      ...spec,
      commercialCopyProfile,
      recommendedSpokenPanels: commercialCopyProfile.activePanels,
      maxSpokenPanels: commercialCopyProfile.activePanels.length,
      perPanelWordLimit: Math.max(...commercialCopyProfile.panelWordCaps),
      finalPanelWordLimit: commercialCopyProfile.panelWordCaps.at(-1),
      maxTotalVoWords: commercialCopyProfile.maxWords,
      commercialMaxWords: commercialCopyProfile.maxWords,
      endBufferSeconds: commercialCopyProfile.endBufferSeconds,
      playbookWordBudgetLabel: commercialCopyProfile.label,
    };
  }
  if (['educational-facts', 'what-if', 'mystery-horror'].includes(cat) && spec.panelCount >= 4 && spec.totalSeconds >= 15) {
    return {
      ...spec,
      finalPanelWordLimit: Math.max(spec.finalPanelWordLimit, 10),
      perPanelWordLimit: Math.max(spec.perPanelWordLimit, 10),
    };
  }
  if (cat !== 'microdrama') return spec;
  const budget = getMicrodramaDialogueBudget(spec.totalSeconds);
  return {
    ...spec,
    perPanelWordLimit: 15,
    finalPanelWordLimit: 15,
    maxSpokenPanels: spec.panelCount,
    recommendedSpokenPanels: Array.from({ length: spec.panelCount }, (_, idx) => idx + 1),
    maxTotalVoWords: budget.ceiling,
    commercialMaxWords: budget.ceiling,
    playbookWordBudgetLabel: `${budget.minWords}–${budget.maxWords} spoken words across the ${spec.totalSeconds}-second episode (Short Drama Studio; ceiling ${budget.ceiling}; lines 3–8 words, one long line up to 15 words at the key moment)`,
    microdramaDialogueBudget: budget,
  };
}

/**
 * Builds exact tenth-of-a-second panel time slots (`0.0s-...-${totalSeconds}.0s`),
 * per-panel durations, commercial VO windows, and scaled spoken word budgets.
 */
function buildStandardPanelTimelineSpec(totalSecondsInput = 15, panelCountInput = 8) {
  const totalSeconds = parseDurationSeconds(totalSecondsInput, 15);
  const panelCount =
    panelCountInput === 9
      ? 9
      : Math.max(1, Math.min(9, Math.round(Number(panelCountInput) || 8)));

  // Preserve exact canonical presets expected by FlowStoryboard-Pro spec
  if (panelCount === 9 && totalSeconds === 10) {
    const slots9_10 = [
      '0.0s-1.1s',
      '1.1s-2.2s',
      '2.2s-3.3s',
      '3.3s-4.4s',
      '4.4s-5.5s',
      '4.4s-5.5s',
    ];
    void slots9_10; // use exact tenths array below
    const canonical9 = [11, 11, 11, 11, 11, 11, 11, 11, 12];
    let acc = 0;
    const slots = canonical9.map((len) => {
      const start = acc;
      acc += len;
      return `${fmtTenths(start)}-${fmtTenths(acc)}`;
    });
    const pacing = computeSpeechPacingBudget(10, 9);
    return {
      totalSeconds: 10,
      panelCount: 9,
      slots,
      panelSeconds: canonical9.map((t) => t / 10),
      commercialVoWindows: ['1.1s-3.3s', '6.6s-8.8s'],
      hookWindow: slots[0],
      midWindow: slots[4],
      endWindow: slots[8],
      ...pacing,
      sliceSummaryLabel: '9 Slices • Panels 1-8 (1.1s) + Panel 9 (1.2s)',
    };
  }

  if (panelCount === 8 && totalSeconds === 10) {
    const slots = [
      '0.0s-1.2s',
      '1.2s-2.5s',
      '2.5s-3.7s',
      '3.7s-5.0s',
      '5.0s-6.2s',
      '6.2s-7.5s',
      '7.5s-8.7s',
      '8.7s-10.0s',
    ];
    const pacing = computeSpeechPacingBudget(10, 8);
    return {
      totalSeconds: 10,
      panelCount: 8,
      slots,
      panelSeconds: [1.2, 1.3, 1.2, 1.3, 1.2, 1.3, 1.2, 1.3],
      commercialVoWindows: ['1.2s-3.7s', '6.2s-8.7s'],
      hookWindow: slots[0],
      midWindow: slots[3],
      endWindow: slots[7],
      ...pacing,
      sliceSummaryLabel: '8 Shots • ~1.25s/panel (Total 10.0s)',
    };
  }

  if (panelCount === 8 && totalSeconds === 15) {
    const slots = [
      '0.0s-1.8s',
      '1.8s-3.7s',
      '3.7s-5.6s',
      '5.6s-7.5s',
      '7.5s-9.4s',
      '9.4s-11.3s',
      '11.3s-13.1s',
      '13.1s-15.0s',
    ];
    const pacing = computeSpeechPacingBudget(15, 8);
    return {
      totalSeconds: 15,
      panelCount: 8,
      slots,
      panelSeconds: [1.8, 1.9, 1.9, 1.9, 1.9, 1.9, 1.8, 1.9],
      commercialVoWindows: ['1.8s-5.6s', '9.4s-13.1s'],
      hookWindow: slots[0],
      midWindow: slots[3],
      endWindow: slots[7],
      ...pacing,
      sliceSummaryLabel: '8 Shots • ~1.9s/panel (Total 15.0s)',
    };
  }

  // General exact tenth-of-a-second distribution for ANY duration (5s, 15s/9p, 30s, 60s, 90s, 120s)
  const totalTenths = totalSeconds * 10;
  const baseTenths = Math.floor(totalTenths / panelCount);
  const remainder = totalTenths - baseTenths * panelCount;

  // Distribute +0.1s remainder evenly across middle/closing panels so sum === totalTenths
  const lengths = Array.from({ length: panelCount }, (_, idx) => {
    const addOne = idx >= panelCount - remainder ? 1 : 0;
    return baseTenths + addOne;
  });

  const starts = [];
  let acc = 0;
  for (const len of lengths) {
    starts.push(acc);
    acc += len;
  }

  const slots = lengths.map((len, idx) => `${fmtTenths(starts[idx])}-${fmtTenths(starts[idx] + len)}`);
  const win1EndIdx = Math.min(panelCount - 1, 2);
  const win2StartIdx = Math.max(0, panelCount - 3);
  const win2EndIdx = Math.max(win2StartIdx, panelCount - 2);

  const commercialVoWindows = [
    `${fmtTenths(starts[Math.min(1, panelCount - 1)])}-${fmtTenths(starts[win1EndIdx] + lengths[win1EndIdx])}`,
    `${fmtTenths(starts[win2StartIdx])}-${fmtTenths(starts[win2EndIdx] + lengths[win2EndIdx])}`,
  ];

  const pacing = computeSpeechPacingBudget(totalSeconds, panelCount);
  const avgSec = (totalSeconds / panelCount).toFixed(1);

  return {
    totalSeconds,
    panelCount,
    slots,
    panelSeconds: lengths.map((t) => t / 10),
    commercialVoWindows,
    hookWindow: slots[0],
    midWindow: slots[Math.floor(panelCount / 2)],
    endWindow: slots[panelCount - 1],
    ...pacing,
    sliceSummaryLabel: `${panelCount} ${panelCount === 8 ? 'Shots' : 'Slices'} • ~${avgSec}s/panel (Total ${totalSeconds}.0s)`,
  };
}

/**
 * Deterministically paces, sanitizes, and distributes voiceover lines across panels:
 *  1. Rejects camera/stage directions and strips hanging prepositions via `sanitizeVoiceoverLine`.
 *  2. Reserves the final panel on <= 10s videos (`finalPanelWordLimit === 0`) as a pure visual/SFX
 *     landing buffer (rescuing a closing punchline into Panel 7 if Panel 7 was empty) so speech NEVER cuts off!
 *  3. Prioritizes front-facing (`faceVisible: true`) & recommended rhythmic beats when `maxSpokenPanels < panelCount`,
 *     automatically turning back-turned / hiding / overflow panels into crisp SFX breathing pauses.
 *  4. Caps total spoken words strictly at `spec.maxTotalVoWords`.
 */
export function allocateVoiceoverAcrossPanels(panelCandidates = [], specInput = null, options = {}) {
  const preserveSpeakerPrefix = Boolean(options?.preserveSpeakerPrefix);
  const preserveFullLine = Boolean(options?.preserveFullLine);
  const commercial = Boolean(options?.commercial);
  const panelCount = panelCandidates.length || 8;
  const spec = specInput || buildPanelTimelineSpec(15, panelCount);
  const {
    perPanelWordLimit = 6,
    finalPanelWordLimit = 3,
    maxSpokenPanels = panelCount,
    recommendedSpokenPanels = [],
    maxTotalVoWords = 28,
    slots = [],
  } = spec;

  const cleaned = panelCandidates.map((item, idx) => {
    const raw = typeof item === 'string' ? item : item?.rawVo || '';
    const extracted = extractLeadingVoiceTag(raw);
    const explicitTag = typeof item === 'object' && item !== null ? String(item.voiceTag || '').trim() : '';
    const faceVisible = typeof item === 'object' && item !== null && typeof item.faceVisible === 'boolean'
      ? item.faceVisible
      : true;
    const isFinal = idx === panelCount - 1;
    let effectiveCap = spec.peakPanel === idx + 1
      ? Math.max(2, Math.floor((spec.panelSeconds?.[idx] || 1.5) * 1.8))
      : perPanelWordLimit;
    if (spec.commercialCopyProfile || spec.travelSpeechProfile) effectiveCap = (spec.commercialCopyProfile || spec.travelSpeechProfile).panelWordCaps[idx] || 0;
    else if (isFinal && finalPanelWordLimit > 0) {
      const strippedRaw = extracted.cleanedText.replace(/^[^:]{1,64}:\s*/, '').replace(/^["“”]+|["“”]+$/g, '').trim();
      const rawSpokenWords = strippedRaw ? strippedRaw.split(/\s+/).filter(Boolean).length : 0;
      const finalSlotSec = Array.isArray(spec.panelSeconds) && spec.panelSeconds[idx] ? spec.panelSeconds[idx] : 3.5;
      const safeCapByTime =
        rawSpokenWords > 0 &&
        rawSpokenWords <= finalPanelWordLimit + 2 &&
        finalSlotSec >= rawSpokenWords / 2.0 + (spec.endBufferSeconds ?? 1.0)
          ? rawSpokenWords
          : finalPanelWordLimit;
      effectiveCap = safeCapByTime;
    }
    return {
      // Never silently clip Microdrama dialogue; validate the complete utterance instead.
      // Keep the complete utterance, but still run the normal stage-direction and pronunciation cleanup.
      // A generous cap prevents truncation while preserving the safety filters.
      line: spec.commercialCopyProfile
        ? (() => {
            if (!effectiveCap) return '';
            const exact = sanitizeVoiceoverLine(raw, 100000, { preserveSpeakerPrefix, commercial });
            const spoken = stripSpeakerPrefix(exact);
            if (speechCost(spoken) <= effectiveCap) return exact;
            // Keep only a whole sentence if one fits, rather than truncating at a word or specification.
            const sentences = spoken.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
            const cta = isFinal && sentences.findLast(part => /\b(?:cek|lihat|beli|pesan|checkout|discover|shop|learn more)\b/i.test(part));
            const best = [cta, ...sentences].filter(Boolean).find(part => speechCost(part.trim()) <= effectiveCap);
            if (!best) return '';
            const prefix = preserveSpeakerPrefix ? /^([^:]{1,64}):\s*/.exec(exact)?.[0] || '' : '';
            return prefix + best.trim();
          })()
        : preserveFullLine || (spec.travelSpeechProfile && effectiveCap>0)
        ? sanitizeVoiceoverLine(raw, 100000, { preserveSpeakerPrefix })
        : sanitizeVoiceoverLine(raw, effectiveCap, { preserveSpeakerPrefix, commercial }),
      original: !commercial && !preserveFullLine && effectiveCap>0 && !spec.travelSpeechProfile
        ? sanitizeVoiceoverLine(raw,100000,{preserveSpeakerPrefix}) : '',
      rawVoiceTag: explicitTag || extracted.voiceTag || '',
      faceVisible,
      effectiveCap,
    };
  });

  const lastIdx = cleaned.length - 1;
  if (!spec.travelSpeechProfile && lastIdx >= 1 && finalPanelWordLimit === 0 && cleaned[lastIdx].line) {
    // The final slot is a mandatory silent landing hold. Rescue the complete final
    // utterance only when the preceding panel is empty; never splice two speakers together.
    if (!cleaned[lastIdx - 1].line) {
      cleaned[lastIdx - 1].line = cleaned[lastIdx].line;
      cleaned[lastIdx - 1].original = cleaned[lastIdx].original;
      cleaned[lastIdx - 1].rawVoiceTag = cleaned[lastIdx].rawVoiceTag;
    }
    cleaned[lastIdx].line = '';
  }

  const nonEmptyIndices = cleaned
    .map((c, idx) => (c.line ? idx : -1))
    .filter((idx) => idx >= 0);

  const recommendedZeroBased = new Set(
    (recommendedSpokenPanels || []).map((n) => Number(n) - 1)
  );

  let chosenSet;
  if (preserveFullLine) {
    // Preserve each chosen utterance verbatim while limiting legacy projects to the
    // available spoken slots. New Microdrama requests are separately pre-validated
    // and already meet these constraints before they are compiled/charged.
    const selected = [];
    let selectedWords = 0;
    for (const idx of nonEmptyIndices) {
      if (selected.length >= maxSpokenPanels) break;
      const spoken = stripSpeakerPrefix(cleaned[idx].line);
      const words = spoken ? spoken.split(/\s+/).filter(Boolean).length : 0;
      if (words < 2) continue;
      if (selectedWords + words > maxTotalVoWords) break;
      selected.push(idx);
      selectedWords += words;
    }
    chosenSet = new Set(selected);
  } else if (nonEmptyIndices.length <= maxSpokenPanels) {
    chosenSet = new Set(nonEmptyIndices);
  } else {
    const ranked = [...nonEmptyIndices].sort((a, b) => {
      if (spec.peakPanel === a + 1) return -1;
      if (spec.peakPanel === b + 1) return 1;
      const scoreA =
        (cleaned[a].faceVisible ? 4 : 0) +
        (recommendedZeroBased.has(a) ? 3 : 0) +
        (a === 0 ? 1 : 0);
      const scoreB =
        (cleaned[b].faceVisible ? 4 : 0) +
        (recommendedZeroBased.has(b) ? 3 : 0) +
        (b === 0 ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a - b;
    });
    chosenSet = new Set(ranked.slice(0, maxSpokenPanels));
  }

  const selectedWords = cleaned.reduce((sum,entry,i)=>sum+(chosenSet.has(i)
    ? stripSpeakerPrefix(entry.original || entry.line).split(/\s+/).filter(Boolean).length : 0),0);
  let runningWords = 0;
  const allocatedLines = cleaned.map((entry, idx) => {
    if (!chosenSet.has(idx) || !entry.line) return '';
    const reserve = spec.peakPanel && idx < spec.peakPanel - 1 && chosenSet.has(spec.peakPanel - 1)
      ? cleaned[spec.peakPanel - 1].effectiveCap : 0;
    const remainingBudget = maxTotalVoWords - runningWords - reserve;
    if (entry.original && selectedWords <= maxTotalVoWords) {
      runningWords += stripSpeakerPrefix(entry.original).split(/\s+/).filter(Boolean).length;
      return entry.original;
    }
    if (spec.travelSpeechProfile && entry.effectiveCap>0) {
      const spoken = stripSpeakerPrefix(entry.line);
      runningWords += spoken.split(/\s+/).filter(Boolean).length;
      return entry.line;
    }
    if (preserveFullLine || spec.commercialCopyProfile) {
      const spokenOnly = stripSpeakerPrefix(entry.line);
      const wordCount = spec.commercialCopyProfile ? speechCost(spokenOnly) : spokenOnly ? spokenOnly.split(/\s+/).filter(Boolean).length : 0;
      if (wordCount < 2 || runningWords + wordCount > maxTotalVoWords) return '';
      runningWords += wordCount;
      return entry.line;
    }
    if (remainingBudget < 2) return '';

    const panelCap = Math.min(entry.effectiveCap, remainingBudget);
    const fitted = sanitizeVoiceoverLine(entry.line, panelCap, { preserveSpeakerPrefix, commercial });
    const spokenOnly = stripSpeakerPrefix(fitted);
    const wordCount = spokenOnly ? spokenOnly.split(/\s+/).filter(Boolean).length : 0;
    const origWords = stripSpeakerPrefix(entry.line).split(/\s+/).filter(Boolean).length;
    if (wordCount < 2 && origWords >= 2) {
      return '';
    }
    runningWords += wordCount;
    return fitted;
  });

  // Detect high-energy / urgent pacing across earlier panels (1..N-1) so final panel delivers vocal contrast
  const priorHighEnergy = allocatedLines.slice(0, Math.max(0, lastIdx)).some((ln, idx) => {
    if (!ln) return false;
    const t = String(cleaned[idx]?.rawVoiceTag || '').toLowerCase();
    return /breathless|panicked|rushed|urgent/.test(t);
  });

  const panelVoiceTags = allocatedLines.map((ln, idx) =>
    normalizeSceneVoiceTag(cleaned[idx]?.rawVoiceTag || '', {
      hasSpeech: Boolean(ln),
      isFinalPanel: idx === lastIdx && finalPanelWordLimit > 0,
      priorHighEnergy: priorHighEnergy && /panicked|rushed|urgent|breathless/i.test(cleaned[idx]?.rawVoiceTag || ""),
    })
  );

  const voTimelineLines = [];
  allocatedLines.forEach((line, idx) => {
    if (line) {
      const vt = panelVoiceTags[idx];
      voTimelineLines.push({
        time: slots[idx] || `${idx}.0s-${idx + 1}.0s`,
        line,
        ...(vt ? { voice_tag: vt } : {}),
      });
    }
  });

  return {
    panelLines: allocatedLines,
    panelVoiceTags,
    voTimelineLines,
    totalWords: runningWords,
  };
}

/**
 * Deterministically locks a `StoryboardVideoPromptJSON` object to `totalSeconds`
 * while preserving AI-generated camera moves, actions, and SFX/VO lines.
 */
export function synchronizeVideoJsonDuration(videoJson, totalSecondsInput, panelCountInput) {
  if (!videoJson || typeof videoJson !== 'object') return videoJson;

  // Scripted shots carry absolute edit points. Expose a changed target for validation without redistributing them.
  if (videoJson.category_id === 'microdrama' && videoJson.timeline?.[0]?.shots) {
    const target = parseDurationSeconds(totalSecondsInput, videoJson.duration_seconds);
    return target === videoJson.duration_seconds ? videoJson : { ...videoJson, duration_seconds: target };
  }
  const existingTimeline = Array.isArray(videoJson.timeline) ? videoJson.timeline : [];
  const resolvedPanelCount =
    panelCountInput ||
    (existingTimeline.length >= 1 ? existingTimeline.length : 8);
  const spec = buildPanelTimelineSpec(
    totalSecondsInput,
    resolvedPanelCount,
    String(videoJson.category_id || '').toLowerCase()
  );
  const { totalSeconds, panelCount, slots } = spec;

  // 1. Rewrite task string to reflect exact durationSeconds
  const rawTask = String(videoJson.task || '');
  const updatedTask = rawTask
    ? rawTask.replace(/\b\d+(?:\.\d+)?-second\b/gi, `${totalSeconds}-second`)
    : `image-to-video, single continuous ${totalSeconds}-second video built from the ${panelCount}-panel storyboard grid`;

  // 2. Align timeline entries 1..panelCount to exact slots summing to totalSeconds.0s
  const nextTimeline = Array.from({ length: panelCount }, (_, idx) => {
    const existing = existingTimeline[idx] || existingTimeline[existingTimeline.length - 1] || {};
    return {
      ...existing,
      frame_ref: existing.frame_ref || `panel ${idx + 1}`,
      time: slots[idx],
      action: existing.action || `Panel ${idx + 1} visual action sequence with smooth physical continuity.`,
      camera_move: existing.camera_move || 'Smooth cinematic camera motion',
      motion_intensity: existing.motion_intensity || (idx === panelCount - 2 ? 'high' : 'medium'),
      transition_to_next:
        existing.transition_to_next || (idx === panelCount - 1 ? 'smooth final hold' : 'natural motion cut'),
      audio: existing.audio || 'SFX: Crisp environmental Foley & atmospheric score',
    };
  });

  // 3. Align on_screen_text.placements timestamps if present
  let nextOnScreenText = videoJson.on_screen_text;
  if (nextOnScreenText && Array.isArray(nextOnScreenText.placements) && nextOnScreenText.placements.length > 0) {
    const plLen = nextOnScreenText.placements.length;
    const syncedPlacements = nextOnScreenText.placements.map((pl, idx) => {
      if (idx === 0) return { ...pl, appears_at: spec.hookWindow };
      if (idx === plLen - 1) return { ...pl, appears_at: spec.endWindow };
      return { ...pl, appears_at: spec.midWindow };
    });
    nextOnScreenText = {
      ...nextOnScreenText,
      placements: syncedPlacements,
    };
  }

  // 4. Align audio_design.voiceover timestamps, sparse pacing, end-buffer & timeline[].audio sync
  let nextAudioDesign = videoJson.audio_design;
  if (nextAudioDesign && nextAudioDesign.voiceover) {
    const isCharDialogue = videoJson.dialogue_mode === 'character_dialogue';
    const commercial = isCommercialCategory(videoJson.category_id);
    const isMicrodrama = String(videoJson.category_id || '').toLowerCase() === 'microdrama';
    const rawLines = Array.isArray(nextAudioDesign.voiceover.lines)
      ? nextAudioDesign.voiceover.lines
      : [];
    let syncedLines = rawLines;

    if (videoJson.verbatim_narration && !isCharDialogue && !commercial) {
      syncedLines = rawLines.map((entry,i) => {
        const slot = existingTimeline.findIndex(panel => panel.time === entry.time);
        return { ...entry, time: spec.slots[slot < 0 ? i : slot] || entry.time };
      });
    } else if (!spec.travelSpeechProfile && !spec.commercialCopyProfile && rawLines.length > 0 && panelCount === 9 && rawLines.length <= 2 && !isCharDialogue) {
      const cap = Math.max(4, Math.floor(spec.commercialMaxWords / 2));
      syncedLines = [
        {
          ...rawLines[0],
          time: commercial && rawLines.length === 1 && rawLines[0].time === spec.commercialVoWindows[1]
            ? spec.commercialVoWindows[1] : spec.commercialVoWindows[0],
          line: sanitizeVoiceoverLine(rawLines[0]?.line || '', cap, { preserveSpeakerPrefix: isCharDialogue, commercial }),
        },
        ...(rawLines[1]
          ? [
              {
                ...rawLines[1],
                time: spec.commercialVoWindows[1],
                line: sanitizeVoiceoverLine(rawLines[1]?.line || '', cap, { preserveSpeakerPrefix: isCharDialogue, commercial }),
              },
            ]
          : []),
      ].filter((item) => Boolean(item.line));
    } else if (rawLines.length > 0) {
      // Reconstruct per-panel VO/Dialogue candidates accurately from existing timeline slots / audio cues
      const oldSlotToIdx = new Map();
      existingTimeline.forEach((entry, i) => {
        if (entry?.time) oldSlotToIdx.set(String(entry.time).trim(), i);
      });

      const perPanelRaw = Array.from({ length: panelCount }, (_, idx) => {
        const audioStr = String(existingTimeline[idx]?.audio || '');
        const audioQuoteMatch = /\b(?:VO|Dialogue)(?:\s*\[[^\]]*\])?\s*:\s*["“]([^"”]+)["”]/i.exec(audioStr);
        if (audioQuoteMatch && !spec.commercialCopyProfile && !spec.travelSpeechProfile) {
          if (!isCharDialogue) return audioQuoteMatch[1];
          const parsed = splitCharacterDialogueLine(
            audioQuoteMatch[1],
            getDialogueSpeakerFromAudio(audioStr)
          );
          return parsed.speaker ? parsed.speaker + ': ' + parsed.spokenText : parsed.spokenText;
        }
        if (!spec.commercialCopyProfile && !spec.travelSpeechProfile && rawLines.length === panelCount) {
          return isCharDialogue ? toSpeakerPrefixedLine(rawLines[idx] || {}) : rawLines[idx]?.line || '';
        }
        return '';
      });

      rawLines.forEach((ln) => {
        if (!ln?.line) return;
        const lineTime = String(ln.time || '').trim();
        const exactIdx = oldSlotToIdx.get(lineTime) ?? slots.indexOf(lineTime);
        // Older short templates store one line over two adjacent shots. Retiming
        // into a detailed profile keeps the utterance on the window's actual start.
        const legacyStart = lineTime.split('-')[0];
        const matchedIdx = exactIdx >= 0 ? exactIdx : (spec.commercialCopyProfile || spec.travelSpeechProfile)
          ? existingTimeline.findIndex(item => String(item?.time || '').split('-')[0] === legacyStart)
          : -1;
        if (typeof matchedIdx === 'number' && matchedIdx >= 0 && matchedIdx < panelCount && !perPanelRaw[matchedIdx]) {
          perPanelRaw[matchedIdx] = isCharDialogue ? toSpeakerPrefixedLine(ln) : ln.line;
        }
      });

      // Fallback if timestamps came from a custom external format with no slot match
      if (!spec.commercialCopyProfile && !spec.travelSpeechProfile && perPanelRaw.every((v) => !v)) {
        rawLines.slice(0, panelCount).forEach((ln, idx) => {
          perPanelRaw[idx] = isCharDialogue ? toSpeakerPrefixedLine(ln || {}) : ln?.line || '';
        });
      }

      const panelDeliveries = nextTimeline.map((entry) =>
        classifyPanelVoiceoverDelivery({
          shot: entry.camera_move || '',
          actionText: entry.action || '',
        })
      );

      const allocated = allocateVoiceoverAcrossPanels(
        perPanelRaw.map((rawVo, idx) => ({
          rawVo,
          voiceTag:
            rawLines.find((ln) => ln?.time === existingTimeline[idx]?.time)?.voice_tag || '',
          faceVisible: panelDeliveries[idx].faceVisible,
        })),
        spec,
        { preserveSpeakerPrefix: isCharDialogue, preserveFullLine: isMicrodrama, commercial }
      );

      syncedLines = allocated.voTimelineLines;

      // Sync nextTimeline[].audio so SFX breathing beats and VO/Dialogue delivery labels match 100%
      for (let idx = 0; idx < panelCount; idx++) {
        const currentAudio = String(nextTimeline[idx].audio || '');
        const baseSfx = currentAudio
          .replace(/\s*\|\s*(?:VO|Dialogue)(?:\s*\[[^\]]*\])?(?:\s*\([^)]*\))?\s*:.*$/i, '')
          .replace(/(?:\s*\(-8 dB ducked under speech\))+$/i, '')
          .replace(/\s*—\s*breathing pause, no spoken (?:VO|dialogue)$/i, '')
          .replace(/\s*\(no spoken voiceover\)$/i, '')
          .trim() || 'SFX: Crisp environmental Foley & natural ambience';
        const voLine = allocated.panelLines[idx];
        const voiceTag = allocated.panelVoiceTags?.[idx] || '';
        const deliveryPhrase = voiceTagToVideoDeliveryPhrase(voiceTag);
        const delivery = panelDeliveries[idx];
        const dialogueParts = isCharDialogue ? splitCharacterDialogueLine(voLine || '') : null;
        const baseLabel = isCharDialogue
          ? dialogueParts?.speaker
            ? 'Dialogue [Character Lip-Sync, speaker: ' + dialogueParts.speaker + ', natural ~130 WPM]'
            : 'Dialogue [unresolved speaker — do not synthesize speech]'
          : delivery.audioVoLabel;
        const audioSpeechLabel = deliveryPhrase ? `${baseLabel} (${deliveryPhrase})` : baseLabel;
        const hasValidDialogueSpeaker = !isCharDialogue || Boolean(dialogueParts?.speaker && dialogueParts?.spokenText);
        if (voLine && hasValidDialogueSpeaker) {
          nextTimeline[idx] = {
            ...nextTimeline[idx],
            audio: `${baseSfx} (-8 dB ducked under speech) | ${audioSpeechLabel}: "${isCharDialogue ? dialogueParts.spokenText : voLine}"`,
          };
        } else {
          nextTimeline[idx] = {
            ...nextTimeline[idx],
            audio: `${baseSfx} — breathing pause, no spoken ${isCharDialogue ? 'dialogue' : 'VO'}`,
          };
        }
      }
    }

    const rawCoverage = String(nextAudioDesign.voiceover.coverage_rule || '');
    const updatedCoverage =
      rawLines.length === 0
        ? 'No voiceover — pure visual motion, music, and SFX only'
        : spec.commercialCopyProfile
        ? spec.commercialCopyProfile.coverage + ' ' + spec.commercialCopyProfile.label
        : spec.travelSpeechProfile
        ? spec.travelSpeechProfile.coverage + ' ' + spec.travelSpeechProfile.label
        : panelCount === 9 && syncedLines.length <= 2
        ? `LIGHT background narration (~50% runtime coverage, about ${Math.round(totalSeconds * 0.5)} seconds of speech out of ${totalSeconds}s; -14 LUFS vocal mix, -8 dB SFX ducking, >= ${spec.endBufferSeconds.toFixed(1)}s landing buffer before end).`
        : rawCoverage
        ? `Natural conversational pacing (~2.0 words/sec, max ${spec.maxSpokenPanels} spoken beats across ${totalSeconds}s; -14 LUFS vocal mix with -3 dBTP headroom, ambient SFX foregrounded during pauses & ducked -8 dB under speech; all VO finishes >= ${spec.endBufferSeconds.toFixed(1)}s before ${totalSeconds}.0s so final word never cuts off).`
        : nextAudioDesign.voiceover.coverage_rule;

    const baseVoiceMatchRule = String(nextAudioDesign.voiceover.voice_match_rule || '');
    const speakerMetadataRule =
      isCharDialogue && !baseVoiceMatchRule.includes('Speaker metadata rule:')
        ? ' Speaker metadata rule: each lines[].speaker identifies the character whose voice is heard; lines[].line contains ONLY the spoken sentence. Never read the speaker name, colon, labels, or arrows aloud. Give each named character a distinct, stable voice matching their Character Bible voiceStyle. Only the named active speaker lip-syncs; all other visible characters remain silent listeners.'
        : '';

    nextAudioDesign = {
      ...nextAudioDesign,
      voiceover: {
        ...nextAudioDesign.voiceover,
        coverage_rule: videoJson.verbatim_narration && syncedLines.length
          ? 'Read the supplied narration in order, preserving every word and all silent slots.'
          : updatedCoverage,
        voice_match_rule: baseVoiceMatchRule + speakerMetadataRule,
        lines: isCharDialogue
          ? syncedLines.flatMap((entry) => {
              const dialogueParts = splitCharacterDialogueLine(entry?.line || '', entry?.speaker || '');
              return dialogueParts.speaker && dialogueParts.spokenText
                ? [{ ...entry, speaker: dialogueParts.speaker, line: dialogueParts.spokenText }]
                : [];
            })
          : syncedLines,
        total_word_limit:
          syncedLines.length === 0
            ? '0 words'
            : !spec.travelSpeechProfile && !spec.commercialCopyProfile && panelCount === 9 && syncedLines.length <= 2
            ? `maximum ${spec.commercialMaxWords} spoken words across the ${totalSeconds}s video`
            : spec.playbookWordBudgetLabel,
      },
    };
  }

  return {
    ...videoJson,
    task: updatedTask,
    duration_seconds: totalSeconds,
    ...(nextOnScreenText ? { on_screen_text: nextOnScreenText } : {}),
    timeline: nextTimeline,
    ...(nextAudioDesign ? { audio_design: nextAudioDesign } : {}),
  };
}

/**
 * Updates any stale `10.0s` / `10s` references inside `planSummary` strings to match `totalSeconds`.
 */
export function synchronizePlanSummaryDuration(planSummary, totalSecondsInput) {
  if (!Array.isArray(planSummary)) return planSummary;
  const totalSeconds = parseDurationSeconds(totalSecondsInput, 15);
  return planSummary.map((line) =>
    String(line || '')
      .replace(/Exactly\s+\d+(?:\.\d+)?s\s+total\s+runtime/gi, `Exactly ${totalSeconds}.0s total runtime`)
      .replace(/\b\d+(?:\.\d+)?s\s+total\s+runtime/gi, `${totalSeconds}.0s total runtime`)
  );
}
