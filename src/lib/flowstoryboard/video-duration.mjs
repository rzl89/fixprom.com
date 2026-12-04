/**
 * Fixprom — Universal Video Duration & Timeline Synchronizer (Browser + Node Serverless)
 *
 * Guarantees that any user-selected video duration (`5s`, `10s`, `15s`, `30s`, `60s`, `90s`, `1-3min`,
 * or range strings like `15-30s`, `30-60s`) produces mathematically exact `duration_seconds`,
 * panel `timeline[].time` slots, `on_screen_text` timestamps, `audio_design.voiceover` windows,
 * `planSummary`, and `validationReport` across both 8-panel (2x4) and 9-panel (3x3) storyboards.
 */

const fmtTenths = (tenths) => `${(tenths / 10).toFixed(1)}s`;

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
  if (sec >= 110) return '1-3min';
  if (sec >= 80) return '90s';
  if (sec >= 50) return '60s';
  if (sec >= 24) return '30s';
  if (sec >= 13) return '15s';
  if (sec >= 8) return '10s';
  return '5s';
}

/**
 * Builds exact tenth-of-a-second panel time slots (`0.0s-...-${totalSeconds}.0s`),
 * per-panel durations, commercial VO windows, and scaled spoken word budgets.
 */
export function buildPanelTimelineSpec(totalSecondsInput = 15, panelCountInput = 8) {
  const totalSeconds = parseDurationSeconds(totalSecondsInput, 15);
  const panelCount = panelCountInput === 9 ? 9 : Math.max(4, Math.round(Number(panelCountInput) || 8));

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
    return {
      totalSeconds: 10,
      panelCount: 9,
      slots,
      panelSeconds: canonical9.map((t) => t / 10),
      commercialVoWindows: ['1.1s-3.3s', '6.6s-8.8s'],
      hookWindow: slots[0],
      midWindow: slots[4],
      endWindow: slots[8],
      perPanelWordLimit: 8,
      commercialMaxWords: 15,
      playbookWordBudgetLabel: '35-65 words total across the 10-second video',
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
    return {
      totalSeconds: 10,
      panelCount: 8,
      slots,
      panelSeconds: [1.2, 1.3, 1.2, 1.3, 1.2, 1.3, 1.2, 1.3],
      commercialVoWindows: ['1.2s-3.7s', '6.2s-8.7s'],
      hookWindow: slots[0],
      midWindow: slots[3],
      endWindow: slots[7],
      perPanelWordLimit: 8,
      commercialMaxWords: 15,
      playbookWordBudgetLabel: '35-65 words total across the 10-second video',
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
    return {
      totalSeconds: 15,
      panelCount: 8,
      slots,
      panelSeconds: [1.8, 1.9, 1.9, 1.9, 1.9, 1.9, 1.8, 1.9],
      commercialVoWindows: ['1.8s-5.6s', '9.4s-13.1s'],
      hookWindow: slots[0],
      midWindow: slots[3],
      endWindow: slots[7],
      perPanelWordLimit: 10,
      commercialMaxWords: 22,
      playbookWordBudgetLabel: '45-80 words total across the 15-second video',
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

  // Natural speaking pace ~2.2 words/sec at ~50-65% VO coverage
  const commercialMaxWords = Math.max(8, Math.round(totalSeconds * 1.5));
  const perPanelWordLimit =
    totalSeconds <= 6
      ? 5
      : totalSeconds <= 15
      ? 10
      : totalSeconds <= 30
      ? 14
      : totalSeconds <= 60
      ? 18
      : 22;
  const minPlaybookWords = Math.max(20, Math.round(totalSeconds * 1.6));
  const maxPlaybookWords = Math.max(35, Math.round(totalSeconds * 2.6));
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
    perPanelWordLimit,
    commercialMaxWords,
    playbookWordBudgetLabel: `${minPlaybookWords}-${maxPlaybookWords} words total across the ${totalSeconds}-second video`,
    sliceSummaryLabel: `${panelCount} ${panelCount === 8 ? 'Shots' : 'Slices'} • ~${avgSec}s/panel (Total ${totalSeconds}.0s)`,
  };
}

/**
 * Deterministically locks a `StoryboardVideoPromptJSON` object to `totalSeconds`
 * while preserving AI-generated camera moves, actions, and SFX/VO lines.
 */
export function synchronizeVideoJsonDuration(videoJson, totalSecondsInput, panelCountInput) {
  if (!videoJson || typeof videoJson !== 'object') return videoJson;

  const existingTimeline = Array.isArray(videoJson.timeline) ? videoJson.timeline : [];
  const resolvedPanelCount =
    panelCountInput ||
    (existingTimeline.length >= 4 ? existingTimeline.length : 8);
  const spec = buildPanelTimelineSpec(totalSecondsInput, resolvedPanelCount);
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

  // 4. Align audio_design.voiceover timestamps & coverage rule
  let nextAudioDesign = videoJson.audio_design;
  if (nextAudioDesign && nextAudioDesign.voiceover) {
    const rawLines = Array.isArray(nextAudioDesign.voiceover.lines)
      ? nextAudioDesign.voiceover.lines
      : [];
    let syncedLines = rawLines;
    if (rawLines.length === 2 && panelCount === 9) {
      syncedLines = [
        { ...rawLines[0], time: spec.commercialVoWindows[0] },
        { ...rawLines[1], time: spec.commercialVoWindows[1] },
      ];
    } else if (rawLines.length > 0) {
      syncedLines = rawLines.slice(0, panelCount).map((ln, idx) => ({
        ...ln,
        time: slots[Math.min(idx, slots.length - 1)],
      }));
    }

    const rawCoverage = String(nextAudioDesign.voiceover.coverage_rule || '');
    const updatedCoverage = rawCoverage
      ? rawCoverage
          .replace(/about \d+(?:\.\d+)? seconds of speech out of \d+/gi, `about ${Math.round(totalSeconds * 0.5)} seconds of speech out of ${totalSeconds}`)
          .replace(/\b10-second\b/gi, `${totalSeconds}-second`)
      : nextAudioDesign.voiceover.coverage_rule;

    nextAudioDesign = {
      ...nextAudioDesign,
      voiceover: {
        ...nextAudioDesign.voiceover,
        coverage_rule: updatedCoverage,
        lines: syncedLines,
        total_word_limit:
          rawLines.length === 0
            ? '0 words'
            : panelCount === 9 && rawLines.length <= 2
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
