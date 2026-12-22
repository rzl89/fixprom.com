// Durasi panel yang dapat diatur pengguna. Standar SKILL.md: 8 x 1.1s + 1.2s = 10.0s.
// Jendela voiceover diturunkan dari batas panel: baris 1 = panel 2-3, baris 2 = panel 7-8
// (pada durasi standar tepat 1.1s-3.3s dan 6.6s-8.8s).
import { spec } from './spec.mjs';

const T = (n) => Math.round(n * 10);               // detik -> persepuluh
const S = (t) => `${(t / 10).toFixed(1)}s`;         // persepuluh -> "1.1s"
export const DEFAULT_PANEL_DURATIONS = [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2];
export const LIMITS = { minPanel: 0.5, maxPanel: 14, minTotal: 5, maxTotal: 120 };

export function parseSlot(slot) {
  const m = /^(\d+(?:\.\d)?)s-(\d+(?:\.\d)?)s$/.exec(String(slot || ''));
  return m ? [T(parseFloat(m[1])), T(parseFloat(m[2]))] : null;
}

/** @returns {{ok:true, ...}|{ok:false, error:string}} */
export function buildTimeline(panelDurations, voiceoverWindows, options = {}) {
  const allowVariableWindows = Boolean(options?.allowVariableWindows);
  const d = panelDurations ?? DEFAULT_PANEL_DURATIONS;
  if (!Array.isArray(d) || d.length !== 9) return { ok: false, error: 'panel_durations harus array 9 angka (detik per panel).' };
  const tenths = [];
  for (const [i, x] of d.entries()) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return { ok: false, error: `panel_durations[${i}] bukan angka.` };
    if (Math.abs(x * 10 - Math.round(x * 10)) > 1e-6) return { ok: false, error: `panel_durations[${i}]=${x}: gunakan maksimal 1 angka desimal (mis. 1.1).` };
    if (x < LIMITS.minPanel || x > LIMITS.maxPanel) return { ok: false, error: `panel_durations[${i}]=${x}: tiap panel harus ${LIMITS.minPanel}-${LIMITS.maxPanel} detik.` };
    tenths.push(T(x));
  }
  const total = tenths.reduce((a, b) => a + b, 0);
  if (total < T(LIMITS.minTotal) || total > T(LIMITS.maxTotal)) return { ok: false, error: `Total ${total / 10}s di luar rentang ${LIMITS.minTotal}-${LIMITS.maxTotal} detik.` };

  const starts = []; let acc = 0;
  for (const t of tenths) { starts.push(acc); acc += t; }
  const slots = tenths.map((t, i) => `${S(starts[i])}-${S(starts[i] + t)}`);
  const derived = [
    `${S(starts[1])}-${S(starts[2] + tenths[2])}`,                 // panel 2-3
    `${S(starts[6])}-${S(starts[7] + tenths[7])}`,                 // panel 7-8
  ];

  let windows = derived; let customWindows = false; const warnings = [];
  if (voiceoverWindows !== undefined) {
    const validLength = allowVariableWindows
      ? Array.isArray(voiceoverWindows) && voiceoverWindows.length >= 2 && voiceoverWindows.length <= 9
      : Array.isArray(voiceoverWindows) && voiceoverWindows.length === 2;
    if (!validLength) {
      return {
        ok: false,
        error: allowVariableWindows
          ? 'voiceover_windows harus array 2-9 string slot berurutan.'
          : 'voiceover_windows harus array 2 string, mis. ["1.1s-3.3s","6.6s-8.8s"].',
      };
    }
    const parsed = voiceoverWindows.map(parseSlot);
    if (parsed.some(p => !p)) return { ok: false, error: 'Format voiceover_windows harus "A.Bs-C.Ds" dengan 1 desimal.' };
    for (let i = 0; i < parsed.length; i++) {
      const [a, b] = parsed[i];
      if (!(a < b && b <= total)) {
        return { ok: false, error: 'voiceover_windows harus berurutan, tidak tumpang tindih, dan berada dalam durasi total.' };
      }
      if (i > 0 && parsed[i - 1][1] > a) {
        return { ok: false, error: 'voiceover_windows harus berurutan, tidak tumpang tindih, dan berada dalam durasi total.' };
      }
    }
    const bounds = new Set([0, ...starts.map((s, i) => s + tenths[i])]);
    for (const [i, [a, b]] of parsed.entries()) if (!bounds.has(a) || !bounds.has(b)) warnings.push(`Jendela voiceover ${i + 1} tidak selaras dengan batas panel (tetap diterima).`);
    windows = voiceoverWindows; customWindows = true;
  }

  return {
    ok: true,
    panel_durations: tenths.map(t => t / 10),
    total_seconds: total / 10,
    slots,
    voiceover_windows: windows,
    window_seconds: windows.map(w => { const [a, b] = parseSlot(w); return (b - a) / 10; }),
    is_standard: tenths.every((t, i) => t === T(DEFAULT_PANEL_DURATIONS[i])),
    custom_windows: customWindows,
    warnings,
  };
}

export const STANDARD_TIMELINE = buildTimeline();
if (!STANDARD_TIMELINE.ok || STANDARD_TIMELINE.slots.join() !== spec.timeSlots.join() || STANDARD_TIMELINE.voiceover_windows.join() !== spec.voiceoverWindows.join()) {
  throw new Error('timing.mjs tidak sinkron dengan SKILL.md (slot atau jendela voiceover standar berbeda).');
}
