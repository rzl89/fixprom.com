import { adaptiveCategory, normalizeAdaptive, checkAdaptive } from './adaptive-pair.mjs';
import { dramaTextNegative } from './drama-text.mjs';
import { timeTravelSpeechProfile } from './video-duration.mjs';
import { commercialSpeechProfile } from './commercial-copy.mjs';
import { commercialImage, commercialVideo, isCommercialCategory, spokenProductWords, speechCost } from './commercial-continuity.mjs';
// Validator deterministik & kanonikalizer untuk pasangan Image JSON (9 panel) + Video JSON (5s/10s/15s/30s/60s).
// Mengikuti SKILL.md FlowStoryboard-Pro. Tanpa LLM. Memeriksa struktur, negative prompt, profil suara, dan konsistensi anchor verbatim.
import { spec, composeNegativePrompts, STYLE_CODES } from './spec.mjs';
import { buildTimeline, parseSlot } from './timing.mjs';
import { checkLineLanguage, checkVoiceMatch, inferVoiceProfile } from './voice.mjs';

const BASE_IMG = spec.baseNegatives.image;
const BASE_VID = spec.baseNegatives.video;
const BASE_IMG_CLAUSES = BASE_IMG.split(',').map((c) => c.trim()).filter(Boolean);
const BASE_VID_CLAUSES = BASE_VID.split(',').map((c) => c.trim()).filter(Boolean);

export const DISCLAIMER =
  'Laporan ini memvalidasi struktur prompt dan konsistensi internal; tidak dapat memverifikasi hasil visual dari generator gambar atau video eksternal.';

export const SCENIC_SMOOTH_TRANSITIONS = [
  'soft cross-dissolve with matched atmospheric mist and continuous forward camera drift',
  'gentle rack-focus dissolve bridging foreground warmth into mid-ground scenery',
  'seamless slow-dissolve camera glide maintaining identical horizon and light temperature',
  'fluid optical dissolve through drifting light and natural depth parallax',
  'velvet atmospheric cross-fade preserving unidirectional camera momentum',
  'gradual golden-to-ambient light-bleed dissolve into wide panorama',
  'soft floating gimbal dissolve with continuous ambient soundscape bridge',
  'gentle lingering dissolve settling smoothly into final comfort frame',
];

export const SCENIC_VIDEO_NEGATIVE_EXTRAS = [
  'no abrupt jump cuts',
  'no harsh cut transitions',
  'no jarring camera direction reversals',
  'no white gutter flashes between panels',
  'no sudden exposure jumps',
];

const isObj = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const str = (x) => (typeof x === 'string' ? x : '');
const nonEmpty = (x) => typeof x === 'string' && x.trim().length > 0;
const words = (s) => str(s).trim().split(/\s+/).filter(Boolean).length;
const norm = (s) => str(s).replace(/\s+/g, ' ').trim();
const hasAll = (text, phrases) => {
  const t = str(text).toLowerCase();
  return phrases.filter((p) => !t.includes(p.toLowerCase()));
};

export function normalizeStyleCode(rawStyleCode, fallbackStyleText = '') {
  const raw = str(rawStyleCode).trim();
  if (STYLE_CODES.includes(raw)) return raw;
  const prefixMatch = raw.match(/^(\d{2})(?:_|$)/);
  if (prefixMatch && STYLE_CODES.includes(prefixMatch[1])) return prefixMatch[1];
  const lower = (raw || str(fallbackStyleText)).toLowerCase();
  if (lower) {
    for (const [code, s] of Object.entries(spec.styles)) {
      if (s?.label && lower.includes(s.label.toLowerCase())) return code;
    }
  }
  return '';
}

function detectVoiceoverLangKey(voLangStr) {
  const raw = str(voLangStr).trim();
  if (!raw) return '';
  for (const [k, exact] of Object.entries(spec.voiceoverLanguageStrings)) {
    if (raw === exact) return k;
  }
  const lower = raw.toLowerCase();
  if (/none|visual\s*&\s*sfx|tanpa voiceover/i.test(lower)) return 'NONE';
  if (/\bindonesian\b|\bbahasa indonesia\b/.test(lower) && !/\bno indonesian\b/.test(lower)) return 'ID';
  if (/\benglish\b/.test(lower) && !/\bdo not speak english\b|\bno english\b/.test(lower)) return 'EN';
  return '';
}

function checkBaseImageNegative(negText) {
  const lower = str(negText).toLowerCase();
  return BASE_IMG_CLAUSES.filter((clause) => {
    const c = clause.toLowerCase();
    if (lower.includes(c)) return false;
    if (
      c === 'no text other than the specified on_screen_text placements' &&
      (lower.includes('unintended overlay text') || lower.includes('unintended text overlays'))
    ) {
      return false;
    }
    return true;
  });
}

function checkBaseVideoNegative(negText, isSilentMode) {
  const lower = str(negText).toLowerCase();
  return BASE_VID_CLAUSES.filter((clause) => {
    const c = clause.toLowerCase();
    if (lower.includes(c)) return false;
    if (
      c === 'no text artifacts beyond specified on_screen_text' &&
      (lower.includes('no newly generated text artifacts') || lower.includes('unintended text overlays'))
    ) {
      return false;
    }
    if (isSilentMode && c === 'no voiceover covering the full duration' && lower.includes('no voiceover')) {
      return false;
    }
    return true;
  });
}

function deriveDurationsFromVideoTimeline(vid) {
  const tl = vid?.timeline;
  if (!Array.isArray(tl) || tl.length !== 9) return null;
  const durations = [];
  let expectedStart = 0;
  for (let i = 0; i < 9; i++) {
    const parsed = parseSlot(tl[i]?.time);
    if (!parsed) return null;
    const [startTenths, endTenths] = parsed;
    if (startTenths !== expectedStart || endTenths <= startTenths) return null;
    durations.push((endTenths - startTenths) / 10);
    expectedStart = endTenths;
  }
  return durations;
}

function parseInput(x, label, add) {
  if (isObj(x)) return x;
  if (typeof x === 'string') {
    const cleaned = x.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
    try {
      const v = JSON.parse(cleaned);
      if (isObj(v)) return v;
    } catch (e) {
      add('fail', `${label}.json_valid`, `${label} bukan JSON valid: ${e.message}`);
      return null;
    }
  }
  add('fail', `${label}.json_valid`, `${label} harus berupa objek JSON (atau string JSON).`);
  return null;
}

const PLACEHOLDER_RE = /\.{3}|…|\betc\.?(?=\W|$)|\bTBD\b|\bTODO\b|\blorem ipsum\b|\bplaceholder\b/i;
function scanPlaceholders(node, path, hits) {
  if (typeof node === 'string') {
    if (PLACEHOLDER_RE.test(node)) hits.push(path);
  } else if (Array.isArray(node)) {
    node.forEach((v, i) => scanPlaceholders(v, `${path}[${i}]`, hits));
  } else if (isObj(node)) {
    for (const [k, v] of Object.entries(node)) scanPlaceholders(v, `${path}.${k}`, hits);
  }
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
const placementTime = (p) => (isObj(p) ? (p.time ?? p.appears_at ?? p.slot ?? null) : null);

/**
 * Kanonikalizer deterministik: menyinkronkan anchor_description secara verbatim ke seluruh 9 panels[].description,
 * consistency_lock, dan 9 timeline[].action; menyelaraskan ingredients_references (string IDs di video_json),
 * on_screen_text.placements, voiceover metadata, voice_profile, serta negative_prompt lengkap tanpa memotong adegan asli.
 */
export function canonicalizeStoryboardPair({
  image_json,
  video_json,
  style_code,
  style_description = '',
  voiceover_language,
  include_voiceover,
  panel_durations,
  voiceover_windows,
  category_id = '',
  user_dialogue_supplied = false,
} = {}) {
  const noop = () => {};
  const rawImg = parseInput(image_json, 'image_json', noop);
  const rawVid = parseInput(video_json, 'video_json', noop);
  if (!rawImg || !rawVid) {
    return { image_json: rawImg || image_json, video_json: rawVid || video_json, voice_profile: null };
  }

  const img = structuredClone(rawImg);
  const vid = structuredClone(rawVid);
  const adaptive = adaptiveCategory(img,vid,category_id);
  if (adaptive) return normalizeAdaptive(img,vid,adaptive);

  const resolvedCode = normalizeStyleCode(style_code, img.style || vid.style);
  const styleSpec = resolvedCode ? spec.styles[resolvedCode] : null;

  // 1. Style & Aspect Ratio parity (ensure style is descriptive, never bare menu label)
  let canonicalStyle = norm(img.style || vid.style);
  if (!canonicalStyle || (styleSpec?.label && canonicalStyle.toLowerCase() === styleSpec.label.toLowerCase())) {
    const descSuffix = norm(style_description) || 'cinematic lighting, coherent composition, high micro-detail texture fidelity';
    canonicalStyle = `${styleSpec?.label || canonicalStyle || 'Ultra photorealistic cinematic'} — ${descSuffix}`;
  } else if (words(canonicalStyle) < 4) {
    canonicalStyle = `${canonicalStyle} — high-detail cinematic framing and consistent lighting`;
  }
  img.style = canonicalStyle;
  vid.style = canonicalStyle;

  const validRatio = spec.aspectRatios.includes(img.aspect_ratio)
    ? img.aspect_ratio
    : spec.aspectRatios.includes(vid.aspect_ratio)
      ? vid.aspect_ratio
      : '9:16';
  img.aspect_ratio = validRatio;
  vid.aspect_ratio = validRatio;

  // 2. Grid layout safety
  if (!isObj(img.grid_layout) || img.grid_layout.total_panels !== 9) {
    img.grid_layout = structuredClone(spec.templates.image_json.grid_layout);
  }

  // 3. Canonical Anchor (>= 12 words) & verbatim injection into all 9 panels + consistency_lock + all 9 timeline actions
  if (!isObj(img.global_consistency)) {
    img.global_consistency = {
      anchor_description: '',
      color_palette: 'Natural balanced palette',
      lighting: 'Consistent directional key light with soft fill',
      environment: 'Cohesive production environment across all 9 frames',
    };
  }
  let anchor = norm(img.global_consistency.anchor_description || vid.consistency_lock || '');
  // Strip accidental trailing ellipsis/placeholders inside anchor
  anchor = anchor.replace(/\.{3}|…/g, '').trim();
  if (!anchor) {
    anchor =
      'Consistent primary visual subject with locked silhouette, surface materials, signature color accents, proportions, and cohesive lighting identity across all nine storyboard frames';
  } else if (words(anchor) < 12) {
    anchor = `${anchor}, maintaining identical silhouette, proportions, surface texture, colorway, and visual continuity across all nine frames`;
  }
  img.global_consistency.anchor_description = anchor;
  if (!nonEmpty(img.global_consistency.color_palette)) img.global_consistency.color_palette = 'Cohesive cinematic color palette';
  if (!nonEmpty(img.global_consistency.lighting)) img.global_consistency.lighting = 'Consistent directional key and rim lighting';
  if (!nonEmpty(img.global_consistency.environment)) img.global_consistency.environment = 'Unified scene environment';

  if (Array.isArray(img.panels)) {
    const usedBeats = new Set();
    img.panels = img.panels.slice(0, 9).map((p, idx) => {
      const panelNum = idx + 1;
      let beat = norm(p?.beat || `Beat ${panelNum}`).replace(/\.{3}|…/g, '');
      if (usedBeats.has(beat.toLowerCase())) {
        beat = `${beat} (Panel ${panelNum})`;
      }
      usedBeats.add(beat.toLowerCase());
      const rawDesc = norm(p?.description || '').replace(/\.{3}|…/g, '');
      const finalDesc = rawDesc.includes(anchor)
        ? rawDesc
        : rawDesc
          ? `${anchor}. ${rawDesc}`
          : `${anchor}. Frame ${panelNum} (${beat}) captured in crisp detail.`;
      return {
        ...p,
        panel: panelNum,
        beat,
        shot_type: norm(p?.shot_type || 'Medium Shot'),
        camera: norm(p?.camera || '35mm eye-level'),
        description: finalDesc,
      };
    });
  }

  vid.consistency_lock = anchor;

  // 4. Timeline & Duration sync
  const effectiveDurations = panel_durations || deriveDurationsFromVideoTimeline(vid);
  const copyProfile = commercialSpeechProfile(category_id, effectiveDurations || []);
  const travelProfile = category_id === 'time-travel' ? timeTravelSpeechProfile(effectiveDurations || []) : null;
  const speechProfile = copyProfile || travelProfile;
  const allowVariableWindows = Boolean(speechProfile);
  const baseTimeline = speechProfile && buildTimeline(effectiveDurations);
  const copyWindows = baseTimeline?.ok ? speechProfile.activePanels.map(p => baseTimeline.slots[p - 1]) : undefined;
  const tlInfo = buildTimeline(effectiveDurations, copyWindows || voiceover_windows, { allowVariableWindows });
  const T = tlInfo.ok ? tlInfo : buildTimeline();

  vid.duration_seconds = T.total_seconds;
  if (!/image-to-video/i.test(str(vid.task)) || (!T.is_standard && !new RegExp(`\\b${T.total_seconds}-second\\b`).test(str(vid.task)))) {
    vid.task = `image-to-video, single continuous ${T.total_seconds}-second video built from the 9-panel storyboard grid; panels become sequential scenes`;
  }
  if (!nonEmpty(vid.source_image)) {
    vid.source_image = 'the generated 9-panel storyboard grid';
  }

  const isScenicAesthetic = str(category_id).trim().toLowerCase() === 'scenic-aesthetic';

  if (Array.isArray(vid.timeline)) {
    vid.timeline = vid.timeline.slice(0, 9).map((t, idx) => {
      const rawAct = norm(t?.action || '').replace(/\.{3}|…/g, '');
      let finalAct = rawAct.includes(anchor)
        ? rawAct
        : rawAct
          ? `${anchor} — ${rawAct}`
          : `${anchor} — smooth natural motion across panel ${idx + 1}.`;
      const rawMi = str(t?.motion_intensity).toLowerCase().trim();
      let motionIntensity = ['low', 'medium', 'high'].includes(rawMi) ? rawMi : 'medium';
      let cameraMove = norm(t?.camera_move || 'subtle controlled push-in');
      let transitionToNext = idx === 8 ? 'end' : norm(t?.transition_to_next || 'smooth match-cut');

      if (isScenicAesthetic) {
        // Soften erratic motion intensity & harsh camera movements exclusively for scenic-aesthetic
        if (idx <= 1 || idx >= 7) {
          motionIntensity = 'low';
        } else if (motionIntensity === 'high') {
          motionIntensity = 'medium';
        }
        if (/\b(whip|erratic|shaky|shake|fast|snap|jerk)\b/i.test(cameraMove) || !nonEmpty(t?.camera_move)) {
          cameraMove = 'ultra-slow floating gimbal push-in with continuous unidirectional glide';
        }
        if (idx < 8) {
          const defaultSmooth = SCENIC_SMOOTH_TRANSITIONS[idx] || 'soft cross-dissolve with continuous camera glide';
          if (
            !nonEmpty(t?.transition_to_next) ||
            /\b(cut|hard|jump|quick|smash|whip|abrupt)\b/i.test(transitionToNext)
          ) {
            transitionToNext = defaultSmooth;
          }
          if (!/continuous|seamless|dissolve|glide/i.test(finalAct)) {
            finalAct = `${finalAct.replace(/\.$/, '')}, maintaining continuous directional motion and matched light temperature into panel ${idx + 2}.`;
          }
        } else if (!/seamless|lingering|loop/i.test(finalAct)) {
          finalAct = `${finalAct.replace(/\.$/, '')}, settling into a gentle lingering hold that loops seamlessly back into panel 1 atmosphere.`;
        }
      }

      return {
        ...t,
        frame_ref: `panel ${idx + 1}`,
        time: T.slots[idx] || t?.time,
        action: finalAct,
        camera_move: cameraMove,
        motion_intensity: motionIntensity,
        transition_to_next: transitionToNext,
        audio: norm(t?.audio || 'Clean ambient room tone and natural Foley').replace(/\.{3}|…/g, ''),
      };
    });
  }

  // 5. Ingredients references parity (objects in image_json -> string IDs in video_json)
  if (!Array.isArray(img.ingredients_references)) {
    img.ingredients_references = [];
  } else {
    const seenRefIds = new Set();
    img.ingredients_references = img.ingredients_references
      .map((r, i) => {
        if (!isObj(r)) return null;
        let id = str(r.id).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        if (!/^REF_[A-Z0-9_]+_\d{2}$/.test(id)) {
          id = `REF_ASSET_0${i + 1}`;
        }
        if (seenRefIds.has(id)) return null;
        seenRefIds.add(id);
        const panelsUsed =
          Array.isArray(r.used_in_panels) && r.used_in_panels.length > 0
            ? r.used_in_panels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 9)
            : [1, 2, 3, 4, 5, 6, 7, 8, 9];
        return {
          ...r,
          id,
          description: norm(r.description || `Reference visual asset ${id}`),
          used_in_panels: panelsUsed.length ? panelsUsed : [1, 2, 3, 4, 5, 6, 7, 8, 9],
        };
      })
      .filter(Boolean);
  }
  vid.ingredients_references = img.ingredients_references.map((r) => r.id);

  // 6. On-screen text parity (max 3 placements, exact text & panel slot mirror in video_json)
  if (!isObj(img.on_screen_text)) {
    img.on_screen_text = { rule: 'MINIMAL premium typography — maximum 3 placements', placements: [] };
  }
  const cleanImgPlacements = (Array.isArray(img.on_screen_text.placements) ? img.on_screen_text.placements : [])
    .filter((p) => isObj(p) && nonEmpty(placementText(p)))
    .slice(0, 3)
    .map((p, idx) => {
      const pNum = placementPanel(p) || (idx === 0 ? 1 : idx === 1 ? 5 : 9);
      return {
        ...p,
        panel: pNum,
        text: placementText(p).replace(/\.{3}|…/g, '').trim(),
      };
    });
  img.on_screen_text.placements = cleanImgPlacements;

  if (!isObj(vid.on_screen_text)) {
    vid.on_screen_text = {
      rule: 'same minimal placements as the image JSON; each text animates in only during its panel time slot',
      placements: [],
    };
  }
  vid.on_screen_text.placements = cleanImgPlacements.map((p) => ({
    appears_at: T.slots[p.panel - 1] || T.slots[0],
    text: p.text,
    animation: 'soft fade-in, hold, fade-out',
  }));

  // 7. Audio design, Voiceover & Voice Profile
  if (!isObj(vid.audio_design)) {
    vid.audio_design = {
      music_mood: 'Balanced cinematic underscore',
      sfx_layers: 'Crisp environmental ambience and tactile Foley (-8 dB ducked under VO)',
      voiceover: {},
    };
  }
  if (!nonEmpty(vid.audio_design.music_mood)) vid.audio_design.music_mood = 'Balanced cinematic underscore';
  if (!nonEmpty(vid.audio_design.sfx_layers)) vid.audio_design.sfx_layers = 'Crisp environmental ambience and tactile Foley';
  if (!isObj(vid.audio_design.voiceover)) vid.audio_design.voiceover = {};

  const detectedLang = detectVoiceoverLangKey(vid.audio_design.voiceover.language);
  const rawVoChoice = str(voiceover_language).toUpperCase().trim();
  const isSilent =
    rawVoChoice === 'NONE' ||
    include_voiceover === false ||
    detectedLang === 'NONE' ||
    (Array.isArray(vid.audio_design.voiceover.lines) && vid.audio_design.voiceover.lines.length === 0 && !Object.hasOwn(spec.voiceoverLanguageStrings,rawVoChoice));
  const activeLang = isSilent ? 'NONE' : Object.hasOwn(spec.voiceoverLanguageStrings, rawVoChoice) ? rawVoChoice : detectedLang || 'ID';

  if (isSilent) {
    vid.audio_design.voiceover.language = 'None (Visual & SFX only)';
    vid.audio_design.voiceover.coverage_rule = 'No voiceover — pure visual motion, music, and SFX only';
    vid.audio_design.voiceover.voice_match_rule = 'none';
    vid.audio_design.voiceover.lines = [];
    vid.audio_design.voiceover.total_word_limit = '0 words';
  } else {
    vid.audio_design.voiceover.language = spec.voiceoverLanguageStrings[activeLang];
    if (!nonEmpty(vid.audio_design.voiceover.coverage_rule)) {
      vid.audio_design.voiceover.coverage_rule =
        `LIGHT background narration (~50% of the ${T.total_seconds}-second runtime in the supplied voiceover windows; music + SFX carry the remaining time).`;
    }
    if (!nonEmpty(vid.audio_design.voiceover.voice_match_rule)) {
      vid.audio_design.voiceover.voice_match_rule =
        'voice MUST match the on-screen character from anchor_description (or brand-appropriate narrator when no character is on screen)';
    }
    vid.audio_design.voiceover.total_word_limit = speechProfile ? 'maximum ' + speechProfile.maxWords + ' spoken words across the whole voiceover' : 'maximum 15 spoken words across the whole voiceover';
    if (speechProfile) vid.audio_design.voiceover.coverage_rule = speechProfile.coverage + ' ' + speechProfile.label;

    const existingLines = Array.isArray(vid.audio_design.voiceover.lines)
      ? vid.audio_design.voiceover.lines.filter((l) => nonEmpty(l?.line))
      : [];
    if (speechProfile) {
      // Never fabricate missing sales/travel lines or move them to the wrong shot. Host must repair absent/invalid speech.
      vid.audio_design.voiceover.lines = existingLines.map(line => ({ ...line, line: norm(line.line).replace(/\.{3}|…/g, '') }));
    } else if (allowVariableWindows && T.voiceover_windows.length > 2) {
      vid.audio_design.voiceover.lines = T.voiceover_windows.map((time, idx) => ({
        time,
        line: existingLines[idx]
          ? norm(existingLines[idx].line).replace(/\.{3}|…/g, '')
          : '',
      }));
    } else if (existingLines.length >= 2) {
      vid.audio_design.voiceover.lines = [
        { time: T.voiceover_windows[0], line: norm(existingLines[0].line).replace(/\.{3}|…/g, '') },
        { time: T.voiceover_windows[1], line: norm(existingLines[1].line).replace(/\.{3}|…/g, '') },
      ];
    } else if (existingLines.length === 1 && ['ID','EN'].includes(activeLang)) {
      const fallbackSecond =
        activeLang === 'EN'
          ? 'Experience every detail right from today'
          : 'Rasakan langsung perbedaannya mulai hari ini';
      vid.audio_design.voiceover.lines = [
        { time: T.voiceover_windows[0], line: norm(existingLines[0].line).replace(/\.{3}|…/g, '') },
        { time: T.voiceover_windows[1], line: fallbackSecond },
      ];
    }
  }

  // 8. Negative Prompts (preserve existing extras while guaranteeing BASE_IMG/BASE_VID + style + language negatives)
  const negCode = resolvedCode || '01';
  const composed = composeNegativePrompts({
    styleCode: negCode,
    voiceoverLanguage: activeLang,
    userDialogueSupplied: Boolean(user_dialogue_supplied),
    categoryId: category_id || '',
    includeVoiceover: !isSilent,
  });

  const mergeNegativeClauses = (requiredFull, existingRaw) => {
    const baseParts = requiredFull.split(',').map((s) => s.trim()).filter(Boolean);
    const seen = new Set(baseParts.map((s) => s.toLowerCase()));
    const extras = str(existingRaw)
      .replace(/\.{3}|…/g, '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !seen.has(s.toLowerCase()));
    return [...baseParts, ...extras].join(', ');
  };

  const scenicVideoNegSuffix = isScenicAesthetic
    ? `${vid.negative_prompt ? `${vid.negative_prompt}, ` : ''}${SCENIC_VIDEO_NEGATIVE_EXTRAS.join(', ')}`
    : vid.negative_prompt;

  img.negative_prompt = dramaTextNegative(category_id, mergeNegativeClauses(composed.image_negative_prompt, img.negative_prompt));
  vid.negative_prompt = dramaTextNegative(category_id, mergeNegativeClauses(composed.video_negative_prompt, scenicVideoNegSuffix));

  const voice_profile = isSilent
    ? null
    : inferVoiceProfile(anchor, vid.audio_design?.voiceover?.voice_match_rule || '');

  return {
    image_json: isCommercialCategory(category_id) ? commercialImage(img) : img,
    video_json: isCommercialCategory(category_id) ? commercialVideo(vid) : vid,
    voice_profile,
    style_code: negCode,
    voiceover_language: activeLang,
    panel_durations: T.panel_durations,
    voiceover_windows: T.voiceover_windows,
  };
}

export function validateStoryboard({
  image_json,
  video_json,
  style_code,
  voiceover_language,
  project_type,
  category_id = '',
  user_dialogue_supplied,
  panel_durations,
  voiceover_windows,
  voice_profile,
  strict_word_limit = false,
  allowed_terms = [],
  include_voiceover,
} = {}) {
  const checks = [];
  const add = (status, id, message, path) =>
    checks.push({ status, id, message, ...(path ? { path } : {}) });
  const pass = (id, message) => add('pass', id, message);

  const img = parseInput(image_json, 'image_json', add);
  const vid = parseInput(video_json, 'video_json', add);

  const adaptive = img && vid && adaptiveCategory(img,vid,category_id);
  if (adaptive) {
    checkAdaptive(img,vid,adaptive,panel_durations,add);
    return validationResult(checks);
  }
  const resolvedStyleCode = normalizeStyleCode(style_code, img?.style || vid?.style);
  const effectiveDurations = panel_durations ?? deriveDurationsFromVideoTimeline(vid) ?? undefined;
  const copyProfile = commercialSpeechProfile(category_id, effectiveDurations || []);
  const travelProfile = category_id === 'time-travel' ? timeTravelSpeechProfile(effectiveDurations || []) : null;
  const speechProfile = copyProfile || travelProfile;
  const allowVariableWindows = Boolean(speechProfile);
  const baseTimeline = speechProfile && buildTimeline(effectiveDurations);
  const copyWindows = baseTimeline?.ok ? speechProfile.activePanels.map(p => baseTimeline.slots[p - 1]) : undefined;

  let T = buildTimeline(effectiveDurations, copyWindows || voiceover_windows, { allowVariableWindows });
  if (!T.ok) {
    add('fail', 'timing.config', T.error);
    T = buildTimeline();
  } else {
    T.warnings.forEach((w) => add('warn', 'timing.config', w));
    pass(
      'timing.config',
      T.is_standard && !T.custom_windows
        ? 'Durasi standar: 8 x 1.1s + 1.2s = 10.0s.'
        : `Durasi aktif: ${T.panel_durations.join('+')} = ${T.total_seconds}s; jendela voiceover ${T.voiceover_windows.join(' dan ')}.`
    );
  }

  // Official Fixprom presets cover up to 60s; only warn beyond 60s
  if (T.total_seconds > 60) {
    add(
      'warn',
      'timing.long_duration',
      `Durasi total ${T.total_seconds}s melebihi preset standar 60 detik; pastikan generator video Anda mendukungnya.`
    );
  }

  if (img) validateImage(img, { style_code: resolvedStyleCode, category_id }, add, pass);
  if (vid) {
    validateVideo(
      vid,
      {
        style_code: resolvedStyleCode,
        category_id,
        voiceover_language,
        project_type,
        user_dialogue_supplied,
        voice_profile,
        strict_word_limit,
        copyProfile,
        speechProfile,
        allowed_terms,
        anchor: img?.global_consistency?.anchor_description ?? vid.consistency_lock,
        include_voiceover,
      },
      T,
      add,
      pass
    );
  }
  if (img && vid) validateCross(img, vid, T, add, pass);

  return validationResult(checks);
}

function validationResult(checks) {
  const errors = checks.filter((c) => c.status === 'fail').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  return {
    valid: errors === 0,
    summary: {
      errors,
      warnings,
      passed: checks.filter((c) => c.status === 'pass').length,
      total_checks: checks.length,
    },
    checks,
    not_checked: [
      'Hasil visual dari generator gambar/video eksternal.',
      'Bahasa nilai JSON selain voiceover/teks layar (aturan "semua nilai English") dan ejaan nama merek buatan pengguna.',
      'Kecocokan ide dengan permintaan pengguna dan kelayakan kreatif tiap panel.',
      'Kesesuaian audio aktual dari engine sintesis suara eksternal.',
    ],
    disclaimer: DISCLAIMER,
  };
}

function validateImage(img, { style_code, category_id }, add, pass) {
  const required = [
    'task',
    'style',
    'aspect_ratio',
    'grid_layout',
    'global_consistency',
    'on_screen_text',
    'ingredients_references',
    'panels',
    'negative_prompt',
  ];
  const missing = required.filter((k) => !(k in img));
  if (missing.length) {
    add('fail', 'image.structure', `Field wajib hilang: ${missing.join(', ')}.`);
  } else {
    pass('image.structure', 'Semua field tingkat atas ada.');
  }

  if (!spec.aspectRatios.includes(img.aspect_ratio)) {
    add('fail', 'image.aspect_ratio', 'aspect_ratio harus tepat 16:9, 9:16, 4:5, atau 1:1.', 'aspect_ratio');
  } else {
    pass('image.aspect_ratio', `aspect_ratio ${img.aspect_ratio}.`);
  }

  if (!nonEmpty(img.style)) {
    add('fail', 'image.style', 'style kosong.', 'style');
  } else {
    const label = spec.styles[style_code]?.label;
    if (label && norm(img.style).toLowerCase() === label.toLowerCase()) {
      add('fail', 'image.style', 'style hanya mengulang label menu; harus mendeskripsikan gaya secara spesifik.', 'style');
    } else if (words(img.style) < 4) {
      add('warn', 'image.style', 'style sangat singkat; deskripsikan gaya lebih spesifik.', 'style');
    } else {
      pass('image.style', 'style terisi dan deskriptif.');
    }
  }

  const g = img.grid_layout;
  const gridOk =
    isObj(g) &&
    g.total_panels === 9 &&
    g.rows === 3 &&
    g.columns === 3 &&
    /left to right.*top to bottom/i.test(str(g.reading_order)) &&
    /white gutter/i.test(str(g.panel_borders)) &&
    nonEmpty(g.panel_numbers);
  if (gridOk) {
    pass('image.grid_layout', 'grid 9 panel, 3x3, gutter putih, nomor panel.');
  } else {
    add(
      'fail',
      'image.grid_layout',
      'grid_layout harus 9 panel, 3 baris, 3 kolom, dibaca kiri-ke-kanan atas-ke-bawah, gutter putih, nomor panel.',
      'grid_layout'
    );
  }

  const gc = img.global_consistency;
  const anchor = isObj(gc) ? gc.anchor_description : '';
  if (!nonEmpty(anchor)) {
    add('fail', 'image.anchor', 'global_consistency.anchor_description kosong.', 'global_consistency.anchor_description');
  } else if (words(anchor) < 12) {
    add(
      'warn',
      'image.anchor',
      'anchor_description terlalu singkat untuk mengunci identitas (warna, siluet, bahan, penanda khas).',
      'global_consistency.anchor_description'
    );
  } else {
    pass('image.anchor', 'anchor_description terisi.');
  }

  const gcMissing = ['color_palette', 'lighting', 'environment'].filter((k) => !nonEmpty(gc?.[k]));
  if (gcMissing.length) {
    add('fail', 'image.global_consistency', `global_consistency kosong: ${gcMissing.join(', ')}.`, 'global_consistency');
  } else {
    pass('image.global_consistency', 'palet, pencahayaan, dan lingkungan terisi.');
  }

  // panels
  const panels = img.panels;
  if (!Array.isArray(panels) || panels.length !== 9) {
    add(
      'fail',
      'image.panels.count',
      `panels harus tepat 9 (ditemukan ${Array.isArray(panels) ? panels.length : 'bukan array'}).`,
      'panels'
    );
  } else {
    const numbering = panels.every((p, i) => p?.panel === i + 1);
    if (numbering) {
      pass('image.panels.count', '9 panel bernomor 1-9 berurutan.');
    } else {
      add('fail', 'image.panels.numbering', 'Nomor panel harus 1..9 berurutan tanpa loncat.', 'panels');
    }

    const bad = [];
    panels.forEach((p, i) => {
      ['beat', 'shot_type', 'camera', 'description'].forEach((k) => {
        if (!nonEmpty(p?.[k])) bad.push(`panels[${i}].${k}`);
      });
    });
    if (bad.length) {
      add('fail', 'image.panels.fields', `Field panel kosong: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ', …' : ''}.`);
    } else {
      pass('image.panels.fields', 'Setiap panel punya beat, shot_type, camera, description.');
    }

    const beats = panels.map((p) => norm(p?.beat).toLowerCase());
    if (new Set(beats).size < 9) {
      add('warn', 'image.panels.beats_distinct', 'Ada beat panel yang sama; tiap panel harus punya beat berbeda.');
    } else {
      pass('image.panels.beats_distinct', 'Beat tiap panel berbeda.');
    }

    if (nonEmpty(anchor)) {
      const noAnchor = panels.map((p, i) => (str(p?.description).includes(anchor) ? null : i + 1)).filter(Boolean);
      if (noAnchor.length) {
        add(
          'fail',
          'image.anchor_in_panels',
          `Anchor tidak muncul verbatim di deskripsi panel: ${noAnchor.join(', ')}.`,
          'panels[].description'
        );
      } else {
        pass('image.anchor_in_panels', 'Anchor muncul verbatim di semua 9 deskripsi panel.');
      }
    }
  }

  // on-screen text
  const pl = placementsOf(img);
  if (!pl) {
    add('fail', 'image.on_screen_text', 'on_screen_text.placements harus berupa array.', 'on_screen_text.placements');
  } else {
    if (pl.length > 3) {
      add('fail', 'image.on_screen_text.max3', `Maksimal 3 penempatan teks (ditemukan ${pl.length}).`, 'on_screen_text.placements');
    } else {
      pass('image.on_screen_text.max3', `${pl.length} penempatan teks (maks 3).`);
    }
    const empties = pl.map((p, i) => (placementText(p) ? null : i)).filter((x) => x !== null);
    if (empties.length) {
      add('fail', 'image.on_screen_text.text', 'Ada penempatan teks tanpa field text.', 'on_screen_text.placements');
    }
    const off = pl.filter((p) => {
      const w = words(placementText(p));
      return w > 8;
    });
    if (off.length) {
      add('warn', 'image.on_screen_text.length', 'Teks layar sebaiknya ringkas (maksimal ~6-8 kata per overlay).');
    } else if (pl.length) {
      pass('image.on_screen_text.length', 'Panjang teks layar ringkas dan proporsional.');
    }
  }

  // references
  const refs = img.ingredients_references;
  if (!Array.isArray(refs)) {
    add('fail', 'image.references', 'ingredients_references harus array.', 'ingredients_references');
  } else {
    const problems = [];
    const ids = new Set();
    refs.forEach((r, i) => {
      if (!isObj(r) || !/^REF_[A-Z0-9_]+_\d{2}$/.test(str(r.id))) {
        problems.push(`[${i}].id harus berbentuk REF_PRODUCT_01 dst.`);
      } else {
        if (ids.has(r.id)) problems.push(`[${i}].id duplikat`);
        ids.add(r.id);
      }
      if (!nonEmpty(r?.description)) problems.push(`[${i}].description kosong`);
      if (
        !Array.isArray(r?.used_in_panels) ||
        !r.used_in_panels.length ||
        !r.used_in_panels.every((n) => Number.isInteger(n) && n >= 1 && n <= 9)
      ) {
        problems.push(`[${i}].used_in_panels harus daftar angka 1-9`);
      }
    });
    if (problems.length) {
      add('fail', 'image.references', problems.join('; '), 'ingredients_references');
    } else {
      pass(
        'image.references',
        refs.length ? `${refs.length} referensi valid.` : 'Tidak ada referensi unggahan (desain visual ditentukan lewat anchor).'
      );
    }
  }

  // negatives
  if (!nonEmpty(img.negative_prompt)) {
    add('fail', 'image.negative_prompt', 'negative_prompt kosong.', 'negative_prompt');
  } else {
    const missingBase = checkBaseImageNegative(img.negative_prompt);
    const missingStyle = hasAll(img.negative_prompt, category_id === 'microdrama' ? dramaTextNegative(category_id, (spec.styles[style_code]?.negatives || []).join(', ')).split(',').map(v=>v.trim()).filter(Boolean) : spec.styles[style_code]?.negatives || []);
    const miss = [...missingBase, ...missingStyle];
    if (miss.length) {
      add(
        'fail',
        'image.negative_prompt',
        `negative_prompt tidak memuat: ${miss.map((m) => `"${m.slice(0, 60)}${m.length > 60 ? '…' : ''}"`).join(' | ')}.`,
        'negative_prompt'
      );
    } else {
      pass(
        'image.negative_prompt',
        style_code
          ? 'Base string + negatif gaya lengkap.'
          : 'Base string lengkap (style_code tidak diberikan, negatif gaya tidak diperiksa).'
      );
    }
  }

  const hits = [];
  scanPlaceholders(img, 'image_json', hits);
  if (hits.length) {
    add('fail', 'image.placeholders', `Placeholder/elipsis ditemukan di: ${hits.slice(0, 5).join(', ')}.`);
  } else {
    pass('image.placeholders', 'Tidak ada placeholder atau elipsis.');
  }
}

function validateVideo(
  vid,
  {
    style_code,
    category_id,
    voiceover_language,
    project_type,
    user_dialogue_supplied,
    voice_profile,
    strict_word_limit,
    copyProfile,
    speechProfile,
    allowed_terms,
    anchor,
    include_voiceover,
  },
  T,
  add,
  pass
) {
  const required = [
    'task',
    'source_image',
    'style',
    'aspect_ratio',
    'duration_seconds',
    'ingredients_references',
    'on_screen_text',
    'timeline',
    'audio_design',
    'consistency_lock',
    'negative_prompt',
  ];
  const missing = required.filter((k) => !(k in vid));
  if (missing.length) {
    add('fail', 'video.structure', `Field wajib hilang: ${missing.join(', ')}.`);
  } else {
    pass('video.structure', 'Semua field tingkat atas ada.');
  }

  if (vid.duration_seconds === T.total_seconds) {
    pass('video.duration', `duration_seconds = ${T.total_seconds}.`);
  } else {
    add('fail', 'video.duration', `duration_seconds harus tepat ${T.total_seconds} (jumlah durasi panel).`, 'duration_seconds');
  }

  if (/image-to-video/i.test(str(vid.task))) {
    pass('video.task', 'task berupa image-to-video.');
  } else {
    add('warn', 'video.task', 'task sebaiknya memuat "image-to-video ... 9-panel storyboard grid".', 'task');
  }

  if (
    !T.is_standard &&
    !new RegExp(`\\b${T.total_seconds}(?:-second|s)\\b`, 'i').test(str(vid.task)) &&
    !/selected duration/i.test(str(vid.task))
  ) {
    add('warn', 'video.task_duration', `task sebaiknya menyebut "${T.total_seconds}-second" sesuai durasi total kustom.`, 'task');
  }

  if (!spec.aspectRatios.includes(vid.aspect_ratio)) {
    add('fail', 'video.aspect_ratio', 'aspect_ratio harus tepat 16:9, 9:16, 4:5, atau 1:1.', 'aspect_ratio');
  }

  // timeline
  const tl = vid.timeline;
  if (!Array.isArray(tl) || tl.length !== 9) {
    add(
      'fail',
      'video.timeline.count',
      `timeline harus tepat 9 entri (ditemukan ${Array.isArray(tl) ? tl.length : 'bukan array'}).`,
      'timeline'
    );
  } else {
    const order = tl.every((t, i) => t?.frame_ref === `panel ${i + 1}`);
    if (order) {
      pass('video.timeline.order', 'frame_ref panel 1-9 berurutan.');
    } else {
      add('fail', 'video.timeline.order', 'frame_ref harus "panel 1" sampai "panel 9" berurutan.', 'timeline');
    }

    const badSlots = tl
      .map((t, i) => (t?.time === T.slots[i] ? null : `${i + 1} (${t?.time ?? 'kosong'} ≠ ${T.slots[i]})`))
      .filter(Boolean);
    if (badSlots.length) {
      add('fail', 'video.timeline.slots', `Slot waktu salah di panel: ${badSlots.join('; ')}.`, 'timeline[].time');
    } else {
      const total =
        tl.reduce((s, t) => {
          const r = parseSlot(t.time);
          return s + (r ? r[1] - r[0] : 0);
        }, 0) / 10;
      if (Math.abs(total - T.total_seconds) < 0.001) {
        pass('video.timeline.slots', `Slot waktu sesuai (${T.panel_durations.join('+')}); total = ${T.total_seconds.toFixed(1)} detik.`);
      } else {
        add('fail', 'video.timeline.total', `Total durasi ${total.toFixed(2)}s, harus ${T.total_seconds.toFixed(1)}s.`);
      }
    }

    const emp = [];
    tl.forEach((t, i) => {
      ['action', 'camera_move', 'transition_to_next', 'audio'].forEach((k) => {
        if (!nonEmpty(t?.[k])) emp.push(`timeline[${i}].${k}`);
      });
    });
    if (emp.length) {
      add('fail', 'video.timeline.fields', `Field timeline kosong: ${emp.slice(0, 8).join(', ')}${emp.length > 8 ? ', …' : ''}.`);
    } else {
      pass('video.timeline.fields', 'action, camera_move, transition, audio terisi di semua entri.');
    }

    const badMi = tl.map((t, i) => (['low', 'medium', 'high'].includes(t?.motion_intensity) ? null : i + 1)).filter(Boolean);
    if (badMi.length) {
      add('fail', 'video.timeline.motion_intensity', `motion_intensity harus low/medium/high (panel ${badMi.join(', ')}).`);
    } else {
      pass('video.timeline.motion_intensity', 'motion_intensity valid di semua entri.');
    }

    if (str(tl[8]?.transition_to_next).trim().toLowerCase() !== 'end') {
      add('warn', 'video.timeline.last_transition', 'Entri panel 9 biasanya memakai transition_to_next "end".', 'timeline[8].transition_to_next');
    }
  }

  // consistency lock
  if (!nonEmpty(vid.consistency_lock)) {
    add('fail', 'video.consistency_lock', 'consistency_lock kosong.', 'consistency_lock');
  } else {
    pass('video.consistency_lock.present', 'consistency_lock terisi.');
  }

  // audio
  const ad = vid.audio_design;
  const normalizedVoChoice = str(voiceover_language).toUpperCase().trim();
  const detectedLangKey = detectVoiceoverLangKey(ad?.voiceover?.language);
  const isSilentMode =
    normalizedVoChoice === 'NONE' || include_voiceover === false || ( !normalizedVoChoice && detectedLangKey === 'NONE' );

  if (!isObj(ad)) {
    add('fail', 'video.audio_design', 'audio_design harus objek.', 'audio_design');
  } else {
    const adMiss = ['music_mood', 'sfx_layers'].filter((k) => !nonEmpty(ad[k]));
    if (adMiss.length) {
      add('fail', 'video.audio_design.fields', `audio_design kosong: ${adMiss.join(', ')}.`);
    } else {
      pass('video.audio_design.fields', 'music_mood dan sfx_layers terisi.');
    }

    const vo = ad.voiceover;
    if (!isObj(vo)) {
      add('fail', 'video.voiceover', 'audio_design.voiceover harus objek.', 'audio_design.voiceover');
    } else if (isSilentMode) {
      const lines = vo.lines;
      if (Array.isArray(lines) && lines.length === 0) {
        pass('video.voiceover.silent', 'Mode tanpa voiceover valid (voiceover.lines kosong).');
      } else {
        add('fail', 'video.voiceover.silent', 'Mode tanpa voiceover mensyaratkan voiceover.lines berupa array kosong [].', 'audio_design.voiceover.lines');
      }
    } else {
      const langKey = detectedLangKey && detectedLangKey !== 'NONE' ? detectedLangKey : '';
      if (Object.hasOwn(spec.voiceoverLanguageStrings,normalizedVoChoice)) {
        if (langKey === normalizedVoChoice) {
          pass('video.voiceover.language', `voiceover.language sesuai pilihan ${normalizedVoChoice}.`);
        } else {
          const wantStr = spec.voiceoverLanguageStrings[normalizedVoChoice];
          add('fail', 'video.voiceover.language', `voiceover.language harus tepat "${wantStr}".`, 'audio_design.voiceover.language');
        }
      } else if (langKey) {
        pass('video.voiceover.language', `voiceover.language valid (${langKey}).`);
      } else {
        add(
          'fail',
          'video.voiceover.language',
          `voiceover.language harus tepat salah satu: "${spec.voiceoverLanguageStrings.ID}" atau "${spec.voiceoverLanguageStrings.EN}".`,
          'audio_design.voiceover.language'
        );
      }
      const lang = (Object.hasOwn(spec.voiceoverLanguageStrings,normalizedVoChoice) ? normalizedVoChoice : '') || langKey;

      ['coverage_rule', 'voice_match_rule'].forEach((k) => {
        if (!nonEmpty(vo[k])) add('fail', `video.voiceover.${k}`, `voiceover.${k} kosong.`);
      });

      const wordLevel = strict_word_limit ? 'fail' : 'warn';
      if (/\d+/.test(str(vo.total_word_limit))) {
        pass('video.voiceover.total_word_limit', 'total_word_limit terdefinisi.');
      } else {
        add(wordLevel, 'video.voiceover.total_word_limit', 'total_word_limit sebaiknya menyatakan batas maksimum kata (standar 15 kata).');
      }

      const lines = vo.lines;
      const expectedLineCount = T.voiceover_windows.length;
      if (!Array.isArray(lines) || (speechProfile ? lines.length < 1 || lines.length > expectedLineCount : lines.length !== expectedLineCount)) {
        add('fail', 'video.voiceover.lines', speechProfile ? `Isi satu sampai ${expectedLineCount} baris sesuai durasi dan kategori.` : `voiceover.lines harus tepat ${expectedLineCount} baris.`, 'audio_design.voiceover.lines');
      } else {
        const timesOk = speechProfile
          ? lines.every((l, i) => T.voiceover_windows.includes(l?.time) && (i === 0 || T.voiceover_windows.indexOf(l.time) > T.voiceover_windows.indexOf(lines[i - 1]?.time))) && (copyProfile ? lines.at(-1)?.time === T.slots[copyProfile.activePanels.at(-1)-1] : lines[0]?.time === T.slots[0])
          : lines.every((l, i) => l?.time === T.voiceover_windows[i]);
        if (timesOk) {
          pass('video.voiceover.windows', `${expectedLineCount} baris tepat di jendela ${T.voiceover_windows.join(', ')}.`);
        } else {
          add(
            'fail',
            'video.voiceover.windows',
            `Jendela waktu voiceover harus tepat ${T.voiceover_windows.join(', ')} (ditemukan ${lines.map((l) => l?.time ?? 'kosong').join(', ')}).`,
            'audio_design.voiceover.lines[].time'
          );
        }

        if (!lines.every((l) => nonEmpty(l?.line))) {
          add('fail', 'video.voiceover.line_text', 'Ada baris voiceover kosong.');
        }

        const counts = lines.map((l) => {
          const text = str(l?.line);
          if (project_type !== 'ad') return words(text);
          if (/\bIPX\b(?!\s*\d)/i.test(text)) {
            add('fail', 'video.voiceover.incomplete_rating', 'Kode IPX harus lengkap sesuai spesifikasi produk atau dihapus dari narasi.', 'audio_design.voiceover.lines');
          }
          return speechCost(spokenProductWords(text));
        });
        const total = counts.reduce((a, b) => a + b, 0);
        const maxWordCap = speechProfile ? speechProfile.maxWords : strict_word_limit ? 15 : Math.max(15, Math.round(T.total_seconds * 0.9));
        if (total > maxWordCap) {
          add(
            wordLevel,
            'video.voiceover.word_limit',
            `Total ${total} kata (${counts.join('+')}); batas maksimum ${maxWordCap} kata.`,
            'audio_design.voiceover.lines'
          );
        } else {
          pass('video.voiceover.word_limit', `Total ${total} kata (maks ${maxWordCap}).`);
        }

        if (speechProfile) {
          const over = lines.findIndex((line, i) => {
            const panel = T.slots.indexOf(line.time);
            return panel < 0 || counts[i] > speechProfile.panelWordCaps[panel];
          });
          if (over !== -1) add('fail', copyProfile ? 'video.voiceover.commercial_slot' : 'video.voiceover.travel_slot', 'Naskah melebihi batas ucapan per shot atau berada di slot diam; tulis ulang kalimat lengkap sebelum render.', 'audio_design.voiceover.lines');
        }

        const rates = counts.map((c, i) => c / (T.window_seconds[speechProfile ? T.voiceover_windows.indexOf(lines[i]?.time) : i] || 1));
        if (rates.some((r) => r > 3.5)) {
          add(
            'warn',
            'video.voiceover.speech_rate',
            `Kecepatan bicara ${rates.map((r) => r.toFixed(1)).join(' dan ')} kata/detik (>3.5) pada jendela ${T.voiceover_windows.join(' dan ')}; mungkin terlalu cepat.`
          );
        } else {
          pass('video.voiceover.speech_rate', 'Kecepatan bicara wajar untuk jendela yang tersedia.');
        }

        if (!speechProfile && counts.some((c) => c < 2 || c > 12)) {
          add('warn', 'video.voiceover.line_length', `Panjang baris idealnya 3-10 kata (ditemukan ${counts.join(' dan ')}).`);
        } else {
          pass('video.voiceover.line_length', 'Panjang tiap baris proporsional.');
        }

        if (lang === 'ID' || lang === 'EN') {
          const bad = [];
          lines.forEach((l, i) => {
            const r = checkLineLanguage(l?.line, lang, allowed_terms);
            if (r.status === 'mixed') {
              bad.push([
                'video.voiceover.language_mixed',
                `Baris ${i + 1} mencampur bahasa (kata ${lang === 'ID' ? 'Inggris' : 'Indonesia'}: ${r.otherWords.join(', ')}).`,
              ]);
            } else if (r.status === 'wrong') {
              bad.push([
                'video.voiceover.language_wrong',
                `Baris ${i + 1} tampak berbahasa ${lang === 'ID' ? 'Inggris' : 'Indonesia'} padahal dipilih ${lang} (kata: ${r.otherWords.join(', ')}).`,
              ]);
            }
          });
          if (bad.length) {
            bad.forEach(([id, msg]) =>
              add('fail', id, msg + ' Nama merek/produk dari pengguna boleh dikirim lewat allowed_terms.', 'audio_design.voiceover.lines')
            );
          } else {
            pass(
              'video.voiceover.language_strict',
              `Kedua baris voiceover murni ${lang === 'ID' ? 'Bahasa Indonesia' : 'English'} (pemeriksaan kata fungsi; heuristik).`
            );
          }
        } else {
          add('warn', 'video.voiceover.language_strict', 'Bahasa voiceover tidak dapat ditentukan, pemeriksaan campuran bahasa dilewati.');
        }
      }
      checkVoiceMatch(anchor, voice_profile, vo.voice_match_rule).forEach((r) => add(r.status, r.id, r.message));
    }

    const hasDlg = 'dialogue_for_cinematic' in ad;
    if (user_dialogue_supplied === true && !hasDlg) {
      add('fail', 'video.dialogue_field', 'Pengguna memberi dialog sinematik: audio_design.dialogue_for_cinematic wajib ada.');
    } else if (user_dialogue_supplied === false && hasDlg) {
      add('fail', 'video.dialogue_field', 'Pengguna tidak memberi dialog: jangan tambahkan dialogue_for_cinematic.');
    } else if (user_dialogue_supplied === undefined && hasDlg && project_type === 'ad') {
      add('warn', 'video.dialogue_field', 'dialogue_for_cinematic ada pada proyek iklan; pastikan memang ada dialog dari pengguna.');
    }
  }

  // negative prompt
  if (!nonEmpty(vid.negative_prompt)) {
    add('fail', 'video.negative_prompt', 'negative_prompt kosong.', 'negative_prompt');
  } else {
    const lang = isSilentMode
      ? null
      : (Object.hasOwn(spec.voiceoverLanguageStrings,normalizedVoChoice) ? normalizedVoChoice : '') ||
        (detectedLangKey && detectedLangKey !== 'NONE' ? detectedLangKey : '');
    const langNegs = lang ? [...(spec.languageNegatives[lang] || [])] : isSilentMode ? ['no voiceover'] : [];
    if (lang && user_dialogue_supplied) {
      for (let i = 0; i < Math.min(3, langNegs.length); i++) langNegs[i] += spec.dialogueException;
    }
    const missingBase = checkBaseVideoNegative(vid.negative_prompt, isSilentMode);
    const missingStyleAndLang = hasAll(vid.negative_prompt, [...(category_id === 'microdrama' ? dramaTextNegative(category_id, (spec.styles[style_code]?.negatives || []).join(', ')).split(',').map(v=>v.trim()).filter(Boolean) : spec.styles[style_code]?.negatives || []), ...langNegs]);
    const miss = [...missingBase, ...missingStyleAndLang];
    if (miss.length) {
      add(
        'fail',
        'video.negative_prompt',
        `negative_prompt tidak memuat: ${miss.map((m) => `"${m.slice(0, 60)}${m.length > 60 ? '…' : ''}"`).join(' | ')}.`,
        'negative_prompt'
      );
    } else {
      pass('video.negative_prompt', `Base string${style_code ? ' + negatif gaya' : ''}${lang ? ' + negatif bahasa' : ''} lengkap.`);
    }
  }

  const vp = placementsOf(vid);
  if (!vp) {
    add('fail', 'video.on_screen_text', 'on_screen_text.placements harus berupa array.', 'on_screen_text.placements');
  } else if (vp.length > 3) {
    add('fail', 'video.on_screen_text.max3', `Maksimal 3 penempatan teks (ditemukan ${vp.length}).`);
  }

  const hits = [];
  scanPlaceholders(vid, 'video_json', hits);
  if (hits.length) {
    add('fail', 'video.placeholders', `Placeholder/elipsis ditemukan di: ${hits.slice(0, 5).join(', ')}.`);
  } else {
    pass('video.placeholders', 'Tidak ada placeholder atau elipsis.');
  }
}

function validateCross(img, vid, T, add, pass) {
  if (img.style === vid.style && nonEmpty(img.style)) {
    pass('cross.style', 'style identik di kedua JSON.');
  } else {
    add('fail', 'cross.style', 'style di video JSON harus identik dengan image JSON.');
  }

  if (img.aspect_ratio === vid.aspect_ratio) {
    pass('cross.aspect_ratio', 'aspect_ratio identik di kedua JSON.');
  } else {
    add('fail', 'cross.aspect_ratio', 'aspect_ratio di video JSON harus identik dengan image JSON.');
  }

  const anchor = img.global_consistency?.anchor_description;
  if (nonEmpty(anchor)) {
    if (vid.consistency_lock === anchor) {
      pass('cross.consistency_lock', 'consistency_lock identik dengan anchor_description.');
    } else {
      add('fail', 'cross.consistency_lock', 'consistency_lock harus identik (verbatim) dengan anchor_description di image JSON.', 'consistency_lock');
    }
    if (Array.isArray(vid.timeline) && vid.timeline.length === 9) {
      const noA = vid.timeline.map((t, i) => (str(t?.action).includes(anchor) ? null : i + 1)).filter(Boolean);
      if (noA.length) {
        add('fail', 'cross.anchor_in_timeline', `Anchor tidak muncul verbatim di action timeline panel: ${noA.join(', ')}.`, 'timeline[].action');
      } else {
        pass('cross.anchor_in_timeline', 'Anchor muncul verbatim di semua 9 action timeline.');
      }
    }
  }

  // referensi: id sama, bentuk string di video
  const imgIds = Array.isArray(img.ingredients_references)
    ? img.ingredients_references.map((r) => r?.id).filter(Boolean)
    : [];
  const vidRefs = Array.isArray(vid.ingredients_references) ? vid.ingredients_references : null;
  if (!vidRefs) {
    add('fail', 'cross.references', 'ingredients_references di video JSON harus array string.');
  } else if (!vidRefs.every((x) => typeof x === 'string')) {
    add('fail', 'cross.references', 'ingredients_references di video JSON harus berupa array ID string (mis. "REF_PRODUCT_01").');
  } else {
    const a = [...imgIds].sort().join('|');
    const b = [...vidRefs].sort().join('|');
    if (a === b) {
      pass('cross.references', imgIds.length ? 'ID referensi identik di kedua JSON.' : 'Tidak ada referensi di kedua JSON.');
    } else {
      add('fail', 'cross.references', `ID referensi tidak sama (image: [${imgIds.join(', ')}], video: [${vidRefs.join(', ')}]).`);
    }
  }

  // teks layar harus dicerminkan persis
  const ip = placementsOf(img);
  const vp = placementsOf(vid);
  if (ip && vp) {
    const a = ip.map(placementText).filter(Boolean).sort().join('\u0001');
    const b = vp.map(placementText).filter(Boolean).sort().join('\u0001');
    if (a !== b) {
      add('fail', 'cross.on_screen_text', 'Teks layar di video JSON harus persis sama dengan image JSON (jumlah dan isi).', 'on_screen_text.placements');
    } else {
      pass('cross.on_screen_text', 'Teks layar identik di kedua JSON.');
      const problems = [];
      for (const p of ip) {
        const n = placementPanel(p);
        const t = placementText(p);
        if (!n || !t) continue;
        const m = vp.find((q) => placementText(q) === t);
        const time = placementTime(m);
        if (time && time !== T.slots[n - 1]) {
          problems.push(`"${t}" muncul di ${time}, seharusnya ${T.slots[n - 1]} (panel ${n})`);
        }
      }
      if (problems.length) {
        add('fail', 'cross.on_screen_text.timing', problems.join('; '));
      }
    }
  }
}
