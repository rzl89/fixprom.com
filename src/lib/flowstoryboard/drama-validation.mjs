import { getMicrodramaDialogueBudget } from './microdrama-studio-rules.mjs';
import { shotCost, spokenWords } from './drama-continuity.mjs';

export function panelRange(time) {
  return /^(\d+(?:\.\d+)?)s?\s*[-–]\s*(\d+(?:\.\d+)?)s?$/.exec(time)?.slice(1).map(Number);
}

const round = n => Math.round(n * 100) / 100;
const differs = (a,b) => !Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a-b) > 0.0001;

// Timing is an editorial estimate. Keep it out of the generator's dialogue objects.
export function validateDrama(video, scenes, characters = []) {
  const issues = [], cues = [], speakers = new Set();
  const cast = new Set(characters.map(c => c.name));
  let words = 0, cursor = 0, shots = 0, turns = 0, timelineValid = true, dialogueValid = true, speechFits = true;
  const conflict = message => { timelineValid = false; issues.push(message); };
  const dialogueIssue = message => { dialogueValid = false; issues.push(message); };
  const timeline = Array.isArray(video.timeline) ? video.timeline : [];
  if (!timeline.length || (scenes && scenes.length !== timeline.length)) conflict('Jumlah panel tidak sesuai dengan storyboard.');
  if (cast.size !== characters.length) issues.push('Nama tokoh berulang. Periksa identitas setiap tokoh.');
  for (const [i, panel] of timeline.entries()) {
    const label = 'Panel ' + (i + 1);
    if (!panel || typeof panel !== 'object') {
      conflict(label + ' — struktur panel tidak valid.');
      continue;
    }
    if (panel.frame_ref !== 'panel ' + (i+1)) issues.push(label + ' — urutan referensi berbeda.');
    const [start, end] = panelRange(panel.time) || [NaN, NaN];
    if (!(end > start) || differs(start, cursor)) conflict(label + ' — periksa batas waktu, celah atau tumpang tindih.');
    cursor = start;
    const beats = scenes?.[i]?.beats;
    if (!Array.isArray(panel.shots) || !panel.shots.length || (beats?.length && beats.length !== panel.shots.length))
      conflict(label + ' — jumlah shot tidak sesuai.');
    for (const [j, shot] of (Array.isArray(panel.shots) ? panel.shots : []).entries()) {
      const id = label + ', shot ' + (j + 1);
      if (!shot || typeof shot !== 'object') {
        conflict(id + ' — struktur shot tidak valid.');
        continue;
      }
      const beat = beats?.[j];
      const duration = shot.duration_seconds;
      shots++;
      if (!Number.isFinite(duration) || duration <= 0 || (beat && (differs(cursor, beat.start) || differs(cursor + duration, beat.end))))
        conflict(id + ' — durasi atau batas shot tidak sesuai.');
      const dialogue = Array.isArray(shot.dialogue) ? shot.dialogue.filter(t => t && typeof t === 'object') : [];
      if (dialogue.length !== shot.dialogue?.length || (beat && (beat.turns?.length !== dialogue.length ||
        dialogue.some((t,k) => ['speaker','line','gesture','delivery'].some(key => t[key] !== beat.turns[k]?.[key])))))
        dialogueIssue(id + ' — periksa dialog terhadap naskah.');
      const pause = Math.max(0, Number(beat?.pauseSeconds) || 0);
      const needed = dialogue.reduce((n,t) => n + shotCost(t), pause);
      const fits = Number.isFinite(cursor) && Number.isFinite(duration) && duration >= needed - .0001;
      if (!fits) {
        speechFits = false;
        issues.push(id + ' — perlu sekitar ' + needed.toFixed(2) + ' dtk termasuk jeda, tersedia ' + (duration ?? '?') + ' dtk.');
      }
      let next = cursor;
      for (const turn of dialogue) {
        turns++;
        words += spokenWords(turn.line);
        if (turn.speaker) speakers.add(turn.speaker);
        if (typeof turn.speaker !== 'string' || !turn.speaker.trim() || (cast.size && !cast.has(turn.speaker))) dialogueIssue(id + ' — pembicara belum teridentifikasi.');
        if (typeof turn.line !== 'string' || !turn.line.trim() || /^\s*\[/.test(turn.line)) dialogueIssue(id + ' — periksa isi ucapan.');
        const finish = next + shotCost(turn) - .2;
        cues.push({ panel:i+1, shot:j+1, speaker:turn.speaker, start:fits ? round(next) : null, end:fits ? round(finish) : null });
        next = finish + .2;
      }
      cursor += duration;
    }
    if (differs(cursor,end)) conflict(label + ' — jumlah durasi shot berbeda dari durasi panel.');
    cursor = end;
  }
  if (differs(cursor, video.duration_seconds)) conflict('Durasi akhir tidak sesuai dengan duration_seconds.');
  const budget = getMicrodramaDialogueBudget(video.duration_seconds);
  const wordStatus = words < budget.minWords ? 'below' : words > budget.ceiling ? 'overLimit'
    : words > budget.maxWords ? 'above' : 'within';
  return { words, budget, wordStatus, panels:timeline.length, shots, turns, speakers:speakers.size, timelineValid, dialogueValid, timing:timelineValid && speechFits, issues, cues };
}
