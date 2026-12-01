// Validator deterministik untuk pasangan Image JSON (9 panel) + Video JSON (10 detik).
// Mengikuti SKILL.md FlowStoryboard-Pro. Tanpa LLM. Hanya memeriksa struktur dan konsistensi internal.
import { spec } from './spec.mjs';
import { buildTimeline, parseSlot } from './timing.mjs';
import { checkLineLanguage, checkVoiceMatch } from './voice.mjs';

const BASE_IMG = spec.baseNegatives.image;
const BASE_VID = spec.baseNegatives.video;
export const DISCLAIMER = 'Laporan ini memvalidasi struktur prompt dan konsistensi internal; tidak dapat memverifikasi hasil visual dari generator gambar atau video eksternal.';

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const str = (x) => typeof x === 'string' ? x : '';
const nonEmpty = (x) => typeof x === 'string' && x.trim().length > 0;
const words = (s) => str(s).trim().split(/\s+/).filter(Boolean).length;
const norm = (s) => str(s).replace(/\s+/g, ' ').trim();
const hasAll = (text, phrases) => { const t = str(text).toLowerCase(); return phrases.filter(p => !t.includes(p.toLowerCase())); };

function parseInput(x, label, add) {
  if (isObj(x)) return x;
  if (typeof x === 'string') {
    const cleaned = x.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
    try { const v = JSON.parse(cleaned); if (isObj(v)) return v; } catch (e) { add('fail', `${label}.json_valid`, `${label} bukan JSON valid: ${e.message}`); return null; }
  }
  add('fail', `${label}.json_valid`, `${label} harus berupa objek JSON (atau string JSON).`);
  return null;
}

const PLACEHOLDER_RE = /\.{3}|…|\betc\.?(?=\W|$)|\bTBD\b|\bTODO\b|\blorem ipsum\b|\bplaceholder\b/i;
function scanPlaceholders(node, path, hits) {
  if (typeof node === 'string') { if (PLACEHOLDER_RE.test(node)) hits.push(path); }
  else if (Array.isArray(node)) node.forEach((v, i) => scanPlaceholders(v, `${path}[${i}]`, hits));
  else if (isObj(node)) for (const [k, v] of Object.entries(node)) scanPlaceholders(v, `${path}.${k}`, hits);
}

function placementsOf(obj) {
  const arr = obj?.on_screen_text?.placements;
  return Array.isArray(arr) ? arr : null;
}
const placementText = (p) => norm(isObj(p) ? (p.text ?? p.content ?? p.copy ?? '') : '');
function placementPanel(p) {
  if (!isObj(p)) return null;
  const v = p.panel ?? p.panel_ref ?? p.frame;
  const n = typeof v === 'number' ? v : parseInt(String(v ?? '').replace(/\D/g, ''), 10);
  return n >= 1 && n <= 9 ? n : null;
}
const placementTime = (p) => isObj(p) ? (p.time ?? p.appears_at ?? p.slot ?? null) : null;

export function validateStoryboard({ image_json, video_json, style_code, voiceover_language, project_type, user_dialogue_supplied, panel_durations, voiceover_windows, voice_profile, strict_word_limit = false, allowed_terms = [], include_voiceover } = {}) {
  const checks = [];
  const add = (status, id, message, path) => checks.push({ status, id, message, ...(path ? { path } : {}) });
  const pass = (id, message) => add('pass', id, message);

  const img = parseInput(image_json, 'image_json', add);
  const vid = parseInput(video_json, 'video_json', add);

  let T = buildTimeline(panel_durations, voiceover_windows);
  if (!T.ok) { add('fail', 'timing.config', T.error); T = buildTimeline(); }
  else {
    T.warnings.forEach(w => add('warn', 'timing.config', w));
    pass('timing.config', T.is_standard && !T.custom_windows ? 'Durasi standar: 8 x 1.1s + 1.2s = 10.0s.' : `Durasi kustom dari pengguna: ${T.panel_durations.join('+')} = ${T.total_seconds}s; jendela voiceover ${T.voiceover_windows.join(' dan ')}.`);
  }

  if (T.total_seconds > 15) add('warn', 'timing.long_duration', `Durasi total ${T.total_seconds}s: banyak generator video membatasi panjang klip; pastikan generator Anda mendukungnya.`);

  if (img) validateImage(img, { style_code }, add, pass);
  if (vid) validateVideo(vid, { style_code, voiceover_language, project_type, user_dialogue_supplied, voice_profile, strict_word_limit, allowed_terms, anchor: img?.global_consistency?.anchor_description ?? vid.consistency_lock, include_voiceover }, T, add, pass);
  if (img && vid) validateCross(img, vid, T, add, pass);

  const errors = checks.filter(c => c.status === 'fail').length;
  const warnings = checks.filter(c => c.status === 'warn').length;
  return {
    valid: errors === 0,
    summary: { errors, warnings, passed: checks.filter(c => c.status === 'pass').length, total_checks: checks.length },
    checks,
    not_checked: [
      'Hasil visual dari generator gambar/video eksternal.',
      'Bahasa nilai JSON selain voiceover/teks layar (aturan "semua nilai English") dan ejaan nama merek buatan pengguna.',
      'Kecocokan ide dengan permintaan pengguna dan kelayakan kreatif tiap panel.',
      'Kesesuaian gender/usia suara voiceover dengan karakter di layar.',
    ],
    disclaimer: DISCLAIMER,
  };
}

function validateImage(img, { style_code }, add, pass) {
  const required = ['task', 'style', 'aspect_ratio', 'grid_layout', 'global_consistency', 'on_screen_text', 'ingredients_references', 'panels', 'negative_prompt'];
  const missing = required.filter(k => !(k in img));
  missing.length ? add('fail', 'image.structure', `Field wajib hilang: ${missing.join(', ')}.`) : pass('image.structure', 'Semua field tingkat atas ada.');

  if (!spec.aspectRatios.includes(img.aspect_ratio)) add('fail', 'image.aspect_ratio', 'aspect_ratio harus tepat 16:9, 9:16, 4:5, atau 1:1.', 'aspect_ratio');
  else pass('image.aspect_ratio', `aspect_ratio ${img.aspect_ratio}.`);

  if (!nonEmpty(img.style)) add('fail', 'image.style', 'style kosong.', 'style');
  else {
    const label = spec.styles[style_code]?.label;
    if (label && norm(img.style).toLowerCase() === label.toLowerCase()) add('fail', 'image.style', 'style hanya mengulang label menu; harus mendeskripsikan gaya secara spesifik.', 'style');
    else if (words(img.style) < 4) add('warn', 'image.style', 'style sangat singkat; deskripsikan gaya lebih spesifik.', 'style');
    else pass('image.style', 'style terisi dan deskriptif.');
  }

  const g = img.grid_layout;
  const gridOk = isObj(g) && g.total_panels === 9 && g.rows === 3 && g.columns === 3
    && /left to right.*top to bottom/i.test(str(g.reading_order)) && /white gutter/i.test(str(g.panel_borders)) && nonEmpty(g.panel_numbers);
  gridOk ? pass('image.grid_layout', 'grid 9 panel, 3x3, gutter putih, nomor panel.') : add('fail', 'image.grid_layout', 'grid_layout harus 9 panel, 3 baris, 3 kolom, dibaca kiri-ke-kanan atas-ke-bawah, gutter putih, nomor panel.', 'grid_layout');

  const gc = img.global_consistency;
  const anchor = isObj(gc) ? gc.anchor_description : '';
  if (!nonEmpty(anchor)) add('fail', 'image.anchor', 'global_consistency.anchor_description kosong.', 'global_consistency.anchor_description');
  else {
    words(anchor) < 12 ? add('warn', 'image.anchor', 'anchor_description terlalu singkat untuk mengunci identitas (warna, siluet, bahan, penanda khas).', 'global_consistency.anchor_description') : pass('image.anchor', 'anchor_description terisi.');
  }
  const gcMissing = ['color_palette', 'lighting', 'environment'].filter(k => !nonEmpty(gc?.[k]));
  gcMissing.length ? add('fail', 'image.global_consistency', `global_consistency kosong: ${gcMissing.join(', ')}.`, 'global_consistency') : pass('image.global_consistency', 'palet, pencahayaan, dan lingkungan terisi.');

  // panels
  const panels = img.panels;
  if (!Array.isArray(panels) || panels.length !== 9) add('fail', 'image.panels.count', `panels harus tepat 9 (ditemukan ${Array.isArray(panels) ? panels.length : 'bukan array'}).`, 'panels');
  else {
    const numbering = panels.every((p, i) => p?.panel === i + 1);
    numbering ? pass('image.panels.count', '9 panel bernomor 1-9 berurutan.') : add('fail', 'image.panels.numbering', 'Nomor panel harus 1..9 berurutan tanpa loncat.', 'panels');
    const bad = [];
    panels.forEach((p, i) => ['beat', 'shot_type', 'camera', 'description'].forEach(k => { if (!nonEmpty(p?.[k])) bad.push(`panels[${i}].${k}`); }));
    bad.length ? add('fail', 'image.panels.fields', `Field panel kosong: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ', …' : ''}.`) : pass('image.panels.fields', 'Setiap panel punya beat, shot_type, camera, description.');
    const beats = panels.map(p => norm(p?.beat).toLowerCase());
    new Set(beats).size < 9 ? add('warn', 'image.panels.beats_distinct', 'Ada beat panel yang sama; tiap panel harus punya beat berbeda.') : pass('image.panels.beats_distinct', 'Beat tiap panel berbeda.');
    if (nonEmpty(anchor)) {
      const noAnchor = panels.map((p, i) => str(p?.description).includes(anchor) ? null : i + 1).filter(Boolean);
      noAnchor.length ? add('fail', 'image.anchor_in_panels', `Anchor tidak muncul verbatim di deskripsi panel: ${noAnchor.join(', ')}.`, 'panels[].description') : pass('image.anchor_in_panels', 'Anchor muncul verbatim di semua 9 deskripsi panel.');
    }
  }

  // on-screen text
  const pl = placementsOf(img);
  if (!pl) add('fail', 'image.on_screen_text', 'on_screen_text.placements harus berupa array.', 'on_screen_text.placements');
  else {
    if (pl.length > 3) add('fail', 'image.on_screen_text.max3', `Maksimal 3 penempatan teks (ditemukan ${pl.length}).`, 'on_screen_text.placements');
    else pass('image.on_screen_text.max3', `${pl.length} penempatan teks (maks 3).`);
    const empties = pl.map((p, i) => placementText(p) ? null : i).filter(x => x !== null);
    empties.length ? add('fail', 'image.on_screen_text.text', 'Ada penempatan teks tanpa field text.', 'on_screen_text.placements') : null;
    const off = pl.filter(p => { const w = words(placementText(p)); return w && (w < 3 || w > 6); });
    off.length ? add('warn', 'image.on_screen_text.length', 'Teks layar idealnya 3-6 kata (abaikan bila merek/tagline dari pengguna lebih panjang).') : pl.length && pass('image.on_screen_text.length', 'Panjang teks layar 3-6 kata.');
  }

  // references
  const refs = img.ingredients_references;
  if (!Array.isArray(refs)) add('fail', 'image.references', 'ingredients_references harus array.', 'ingredients_references');
  else {
    const problems = [];
    const ids = new Set();
    refs.forEach((r, i) => {
      if (!isObj(r) || !/^REF_[A-Z]+_\d{2}$/.test(str(r.id))) problems.push(`[${i}].id harus berbentuk REF_PRODUCT_01 dst.`);
      else { if (ids.has(r.id)) problems.push(`[${i}].id duplikat`); ids.add(r.id); }
      if (!nonEmpty(r?.description)) problems.push(`[${i}].description kosong`);
      if (!Array.isArray(r?.used_in_panels) || !r.used_in_panels.length || !r.used_in_panels.every(n => Number.isInteger(n) && n >= 1 && n <= 9)) problems.push(`[${i}].used_in_panels harus daftar angka 1-9`);
    });
    problems.length ? add('fail', 'image.references', problems.join('; '), 'ingredients_references') : pass('image.references', refs.length ? `${refs.length} referensi valid.` : 'Tidak ada referensi unggahan (desain visual ditentukan lewat anchor).');
  }

  // negatives
  if (!nonEmpty(img.negative_prompt)) add('fail', 'image.negative_prompt', 'negative_prompt kosong.', 'negative_prompt');
  else {
    const need = [BASE_IMG, ...(spec.styles[style_code]?.negatives || [])];
    const miss = hasAll(img.negative_prompt, need);
    miss.length ? add('fail', 'image.negative_prompt', `negative_prompt tidak memuat: ${miss.map(m => `"${m.slice(0, 60)}${m.length > 60 ? '…' : ''}"`).join(' | ')}.`, 'negative_prompt')
      : pass('image.negative_prompt', style_code ? 'Base string + negatif gaya lengkap.' : 'Base string lengkap (style_code tidak diberikan, negatif gaya tidak diperiksa).');
  }

  const hits = []; scanPlaceholders(img, 'image_json', hits);
  hits.length ? add('fail', 'image.placeholders', `Placeholder/elipsis ditemukan di: ${hits.slice(0, 5).join(', ')}.`) : pass('image.placeholders', 'Tidak ada placeholder atau elipsis.');
}

function validateVideo(vid, { style_code, voiceover_language, project_type, user_dialogue_supplied, voice_profile, strict_word_limit, allowed_terms, anchor, include_voiceover }, T, add, pass) {
  const required = ['task', 'source_image', 'style', 'aspect_ratio', 'duration_seconds', 'ingredients_references', 'on_screen_text', 'timeline', 'audio_design', 'consistency_lock', 'negative_prompt'];
  const missing = required.filter(k => !(k in vid));
  missing.length ? add('fail', 'video.structure', `Field wajib hilang: ${missing.join(', ')}.`) : pass('video.structure', 'Semua field tingkat atas ada.');

  vid.duration_seconds === T.total_seconds ? pass('video.duration', `duration_seconds = ${T.total_seconds}.`) : add('fail', 'video.duration', `duration_seconds harus tepat ${T.total_seconds} (jumlah durasi panel).`, 'duration_seconds');
  /image-to-video/i.test(str(vid.task)) ? pass('video.task', 'task berupa image-to-video.') : add('warn', 'video.task', 'task sebaiknya memuat "image-to-video ... 9-panel storyboard grid".', 'task');
  if (!T.is_standard && !new RegExp(`\\b${T.total_seconds}-second\\b`).test(str(vid.task))) add('warn', 'video.task_duration', `task sebaiknya menyebut "${T.total_seconds}-second" sesuai durasi total kustom.`, 'task');
  if (!spec.aspectRatios.includes(vid.aspect_ratio)) add('fail', 'video.aspect_ratio', 'aspect_ratio harus tepat 16:9, 9:16, 4:5, atau 1:1.', 'aspect_ratio');

  // timeline
  const tl = vid.timeline;
  if (!Array.isArray(tl) || tl.length !== 9) add('fail', 'video.timeline.count', `timeline harus tepat 9 entri (ditemukan ${Array.isArray(tl) ? tl.length : 'bukan array'}).`, 'timeline');
  else {
    const order = tl.every((t, i) => t?.frame_ref === `panel ${i + 1}`);
    order ? pass('video.timeline.order', 'frame_ref panel 1-9 berurutan.') : add('fail', 'video.timeline.order', 'frame_ref harus "panel 1" sampai "panel 9" berurutan.', 'timeline');
    const badSlots = tl.map((t, i) => t?.time === T.slots[i] ? null : `${i + 1} (${t?.time ?? 'kosong'} ≠ ${T.slots[i]})`).filter(Boolean);
    if (badSlots.length) add('fail', 'video.timeline.slots', `Slot waktu salah di panel: ${badSlots.join('; ')}.`, 'timeline[].time');
    else {
      const total = tl.reduce((s, t) => { const r = parseSlot(t.time); return s + (r ? r[1] - r[0] : 0); }, 0) / 10;
      Math.abs(total - T.total_seconds) < 0.001 ? pass('video.timeline.slots', `Slot waktu sesuai (${T.panel_durations.join('+')}); total = ${T.total_seconds.toFixed(1)} detik.`) : add('fail', 'video.timeline.total', `Total durasi ${total.toFixed(2)}s, harus ${T.total_seconds.toFixed(1)}s.`);
    }
    const emp = [];
    tl.forEach((t, i) => ['action', 'camera_move', 'transition_to_next', 'audio'].forEach(k => { if (!nonEmpty(t?.[k])) emp.push(`timeline[${i}].${k}`); }));
    emp.length ? add('fail', 'video.timeline.fields', `Field timeline kosong: ${emp.slice(0, 8).join(', ')}${emp.length > 8 ? ', …' : ''}.`) : pass('video.timeline.fields', 'action, camera_move, transition, audio terisi di semua entri.');
    const badMi = tl.map((t, i) => ['low', 'medium', 'high'].includes(t?.motion_intensity) ? null : i + 1).filter(Boolean);
    badMi.length ? add('fail', 'video.timeline.motion_intensity', `motion_intensity harus low/medium/high (panel ${badMi.join(', ')}).`) : pass('video.timeline.motion_intensity', 'motion_intensity valid di semua entri.');
    if (str(tl[8]?.transition_to_next).trim().toLowerCase() !== 'end') add('warn', 'video.timeline.last_transition', 'Entri panel 9 biasanya memakai transition_to_next "end".', 'timeline[8].transition_to_next');
  }

  // consistency lock
  if (!nonEmpty(vid.consistency_lock)) add('fail', 'video.consistency_lock', 'consistency_lock kosong.', 'consistency_lock');
  else pass('video.consistency_lock.present', 'consistency_lock terisi.');

  // audio
  const ad = vid.audio_design;
  if (!isObj(ad)) add('fail', 'video.audio_design', 'audio_design harus objek.', 'audio_design');
  else {
    const adMiss = ['music_mood', 'sfx_layers'].filter(k => !nonEmpty(ad[k]));
    adMiss.length ? add('fail', 'video.audio_design.fields', `audio_design kosong: ${adMiss.join(', ')}.`) : pass('video.audio_design.fields', 'music_mood dan sfx_layers terisi.');
    const vo = ad.voiceover;
    const isSilentMode = voiceover_language === 'NONE' || include_voiceover === false;
    if (!isObj(vo)) add('fail', 'video.voiceover', 'audio_design.voiceover harus objek.', 'audio_design.voiceover');
    else if (isSilentMode) {
      const lines = vo.lines;
      if (Array.isArray(lines) && lines.length === 0) {
        pass('video.voiceover.silent', 'Mode tanpa voiceover valid (voiceover.lines kosong).');
      } else {
        add('fail', 'video.voiceover.silent', 'Mode tanpa voiceover mensyaratkan voiceover.lines berupa array kosong [].', 'audio_design.voiceover.lines');
      }
    } else {
      const wantStr = voiceover_language ? spec.voiceoverLanguageStrings[voiceover_language] : null;
      const langKey = Object.keys(spec.voiceoverLanguageStrings).find(k => spec.voiceoverLanguageStrings[k] === vo.language);
      if (wantStr) vo.language === wantStr ? pass('video.voiceover.language', `voiceover.language sesuai pilihan ${voiceover_language}.`) : add('fail', 'video.voiceover.language', `voiceover.language harus tepat "${wantStr}".`, 'audio_design.voiceover.language');
      else langKey ? pass('video.voiceover.language', `voiceover.language valid (${langKey}).`) : add('fail', 'video.voiceover.language', `voiceover.language harus tepat salah satu: "${spec.voiceoverLanguageStrings.ID}" atau "${spec.voiceoverLanguageStrings.EN}".`, 'audio_design.voiceover.language');
      const lang = voiceover_language || langKey;

      ['coverage_rule', 'voice_match_rule'].forEach(k => nonEmpty(vo[k]) ? null : add('fail', `video.voiceover.${k}`, `voiceover.${k} kosong.`));
      const wordLevel = strict_word_limit ? 'fail' : 'warn';
      /15/.test(str(vo.total_word_limit)) ? pass('video.voiceover.total_word_limit', 'total_word_limit menyebut 15 kata.') : add(wordLevel, 'video.voiceover.total_word_limit', 'total_word_limit sebaiknya menyatakan maksimum 15 kata (standar SKILL.md).');

      const lines = vo.lines;
      if (!Array.isArray(lines) || lines.length !== 2) add('fail', 'video.voiceover.lines', 'voiceover.lines harus tepat 2 baris.', 'audio_design.voiceover.lines');
      else {
        const timesOk = lines.every((l, i) => l?.time === T.voiceover_windows[i]);
        timesOk ? pass('video.voiceover.windows', `Dua baris tepat di jendela ${T.voiceover_windows.join(' dan ')}.`) : add('fail', 'video.voiceover.windows', `Jendela waktu voiceover harus tepat ${T.voiceover_windows.join(' dan ')} (ditemukan ${lines.map(l => l?.time ?? 'kosong').join(' dan ')}).`, 'audio_design.voiceover.lines[].time');
        lines.every(l => nonEmpty(l?.line)) ? null : add('fail', 'video.voiceover.line_text', 'Ada baris voiceover kosong.');
        const counts = lines.map(l => words(l?.line));
        const total = counts.reduce((a, b) => a + b, 0);
        total > 15 ? add(wordLevel, 'video.voiceover.word_limit', `Total ${total} kata (${counts.join('+')}); standar SKILL.md maksimum 15${strict_word_limit ? '' : ' (peringatan saja: batas ini tidak diset ketat oleh pengguna)'}.`, 'audio_design.voiceover.lines')
          : pass('video.voiceover.word_limit', `Total ${total} kata (maks 15).`);
        const rates = counts.map((c, i) => c / (T.window_seconds[i] || 1));
        rates.some(r => r > 3.2) ? add('warn', 'video.voiceover.speech_rate', `Kecepatan bicara ${rates.map(r => r.toFixed(1)).join(' dan ')} kata/detik (>3.2) pada jendela ${T.voiceover_windows.join(' dan ')}; mungkin terlalu cepat.`) : pass('video.voiceover.speech_rate', 'Kecepatan bicara wajar untuk jendela yang tersedia.');
        counts.some(c => c < 6 || c > 8) ? add('warn', 'video.voiceover.line_length', `Panjang baris biasanya 6-8 kata (ditemukan ${counts.join(' dan ')}).`) : pass('video.voiceover.line_length', 'Tiap baris 6-8 kata.');
        if (lang) {
          const bad = [];
          lines.forEach((l, i) => {
            const r = checkLineLanguage(l?.line, lang, allowed_terms);
            if (r.status === 'mixed') bad.push(['video.voiceover.language_mixed', `Baris ${i + 1} mencampur bahasa (kata ${lang === 'ID' ? 'Inggris' : 'Indonesia'}: ${r.otherWords.join(', ')}).`]);
            else if (r.status === 'wrong') bad.push(['video.voiceover.language_wrong', `Baris ${i + 1} tampak berbahasa ${lang === 'ID' ? 'Inggris' : 'Indonesia'} padahal dipilih ${lang} (kata: ${r.otherWords.join(', ')}).`]);
          });
          bad.length ? bad.forEach(([id, msg]) => add('fail', id, msg + ' Nama merek/produk dari pengguna boleh dikirim lewat allowed_terms.', 'audio_design.voiceover.lines'))
            : pass('video.voiceover.language_strict', `Kedua baris voiceover murni ${lang === 'ID' ? 'Bahasa Indonesia' : 'English'} (pemeriksaan kata fungsi; heuristik).`);
        } else add('warn', 'video.voiceover.language_strict', 'Bahasa voiceover tidak dapat ditentukan, pemeriksaan campuran bahasa dilewati.');
      }
      checkVoiceMatch(anchor, voice_profile).forEach(r => add(r.status, r.id, r.message));
    }
    const hasDlg = 'dialogue_for_cinematic' in ad;
    if (user_dialogue_supplied === true && !hasDlg) add('fail', 'video.dialogue_field', 'Pengguna memberi dialog sinematik: audio_design.dialogue_for_cinematic wajib ada.');
    else if (user_dialogue_supplied === false && hasDlg) add('fail', 'video.dialogue_field', 'Pengguna tidak memberi dialog: jangan tambahkan dialogue_for_cinematic.');
    else if (user_dialogue_supplied === undefined && hasDlg && project_type === 'ad') add('warn', 'video.dialogue_field', 'dialogue_for_cinematic ada pada proyek iklan; pastikan memang ada dialog dari pengguna.');
  }

  // negative prompt
  if (!nonEmpty(vid.negative_prompt)) add('fail', 'video.negative_prompt', 'negative_prompt kosong.', 'negative_prompt');
  else {
    const isSilentMode = voiceover_language === 'NONE' || include_voiceover === false;
    const lang = isSilentMode ? null : (voiceover_language || Object.keys(spec.voiceoverLanguageStrings).find(k => spec.voiceoverLanguageStrings[k] === vid.audio_design?.voiceover?.language));
    let langNegs = lang ? [...(spec.languageNegatives[lang] || [])] : (isSilentMode ? ['no voiceover'] : []);
    if (lang && user_dialogue_supplied) for (let i = 0; i < Math.min(3, langNegs.length); i++) langNegs[i] += spec.dialogueException;
    const need = [BASE_VID, ...(spec.styles[style_code]?.negatives || []), ...langNegs];
    const miss = hasAll(vid.negative_prompt, need);
    miss.length ? add('fail', 'video.negative_prompt', `negative_prompt tidak memuat: ${miss.map(m => `"${m.slice(0, 60)}${m.length > 60 ? '…' : ''}"`).join(' | ')}.`, 'negative_prompt')
      : pass('video.negative_prompt', `Base string${style_code ? ' + negatif gaya' : ''}${lang ? ' + negatif bahasa' : ''} lengkap.`);
  }

  const vp = placementsOf(vid);
  if (!vp) add('fail', 'video.on_screen_text', 'on_screen_text.placements harus berupa array.', 'on_screen_text.placements');
  else if (vp.length > 3) add('fail', 'video.on_screen_text.max3', `Maksimal 3 penempatan teks (ditemukan ${vp.length}).`);

  const hits = []; scanPlaceholders(vid, 'video_json', hits);
  hits.length ? add('fail', 'video.placeholders', `Placeholder/elipsis ditemukan di: ${hits.slice(0, 5).join(', ')}.`) : pass('video.placeholders', 'Tidak ada placeholder atau elipsis.');
}

function validateCross(img, vid, T, add, pass) {
  img.style === vid.style && nonEmpty(img.style) ? pass('cross.style', 'style identik di kedua JSON.') : add('fail', 'cross.style', 'style di video JSON harus identik dengan image JSON.');
  img.aspect_ratio === vid.aspect_ratio ? pass('cross.aspect_ratio', 'aspect_ratio identik di kedua JSON.') : add('fail', 'cross.aspect_ratio', 'aspect_ratio di video JSON harus identik dengan image JSON.');

  const anchor = img.global_consistency?.anchor_description;
  if (nonEmpty(anchor)) {
    vid.consistency_lock === anchor ? pass('cross.consistency_lock', 'consistency_lock identik dengan anchor_description.') : add('fail', 'cross.consistency_lock', 'consistency_lock harus identik (verbatim) dengan anchor_description di image JSON.', 'consistency_lock');
    if (Array.isArray(vid.timeline) && vid.timeline.length === 9) {
      const noA = vid.timeline.map((t, i) => str(t?.action).includes(anchor) ? null : i + 1).filter(Boolean);
      noA.length ? add('fail', 'cross.anchor_in_timeline', `Anchor tidak muncul verbatim di action timeline panel: ${noA.join(', ')}.`, 'timeline[].action') : pass('cross.anchor_in_timeline', 'Anchor muncul verbatim di semua 9 action timeline.');
    }
  }

  // referensi: id sama, bentuk string di video
  const imgIds = Array.isArray(img.ingredients_references) ? img.ingredients_references.map(r => r?.id).filter(Boolean) : [];
  const vidRefs = Array.isArray(vid.ingredients_references) ? vid.ingredients_references : null;
  if (!vidRefs) add('fail', 'cross.references', 'ingredients_references di video JSON harus array string.');
  else if (!vidRefs.every(x => typeof x === 'string')) add('fail', 'cross.references', 'ingredients_references di video JSON harus berupa array ID string (mis. "REF_PRODUCT_01").');
  else {
    const a = [...imgIds].sort().join('|'), b = [...vidRefs].sort().join('|');
    a === b ? pass('cross.references', imgIds.length ? 'ID referensi identik di kedua JSON.' : 'Tidak ada referensi di kedua JSON.') : add('fail', 'cross.references', `ID referensi tidak sama (image: [${imgIds.join(', ')}], video: [${vidRefs.join(', ')}]).`);
  }

  // teks layar harus dicerminkan persis
  const ip = placementsOf(img), vp = placementsOf(vid);
  if (ip && vp) {
    const a = ip.map(placementText).filter(Boolean).sort().join('\u0001');
    const b = vp.map(placementText).filter(Boolean).sort().join('\u0001');
    if (a !== b) add('fail', 'cross.on_screen_text', 'Teks layar di video JSON harus persis sama dengan image JSON (jumlah dan isi).', 'on_screen_text.placements');
    else {
      pass('cross.on_screen_text', 'Teks layar identik di kedua JSON.');
      const problems = [];
      for (const p of ip) {
        const n = placementPanel(p); const t = placementText(p);
        if (!n || !t) continue;
        const m = vp.find(q => placementText(q) === t);
        const time = placementTime(m);
        if (time && time !== T.slots[n - 1]) problems.push(`"${t}" muncul di ${time}, seharusnya ${T.slots[n - 1]} (panel ${n})`);
      }
      problems.length ? add('fail', 'cross.on_screen_text.timing', problems.join('; ')) : null;
    }
  }
}
