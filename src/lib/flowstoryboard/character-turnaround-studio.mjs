/**
 * Character Turnaround Studio v3 Engine
 * Unifies Fixprom's existing `buildCharacterTurnaroundSheetPrompts` & AI Model Gallery
 * with Character Turnaround Prompt Pack v3:
 *  - Step 1: AI Vision Character Canon Extractor (measurable visual traits + BACK-VIEW INFERENCE + OPEN QUESTIONS)
 *  - Step 2 Track 1: Single-Pass Multi-View Turnaround Sheets (Default 5-View, V1 3D Modeling, V2 Video AI Ref V-1/V-2, V3 2D Cel Animation)
 *  - Step 2 Track 2: Per-View Master Chain (C0 Front Master -> C1 3/4 Left -> C2 Left Profile -> C3 Back -> C4 Right Profile)
 *  - Companion Sheets: D1 Expression (8 faces), D2 Head Turnaround (5 angles), D3 Hands & Props, D5 Costume Variant (v02)
 *  - Structured JSON Prompt Pack + Multi-Provider Execution (OpenAI gpt-6.1-terra & Gemini Free/Pro)
 *
 * Pure ES module (Browser + Vercel Node Serverless).
 */

import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
  resolveGeminiImageModel,
} from './llm-config.mjs';
import {
  callOpenAIResponsesImageTool,
  callOpenAIResponsesJson,
  extractSafeImageDataUrl,
} from './responses-image-client.mjs';

export const TURNAROUND_CREDIT_COSTS = Object.freeze({
  canon: 1,
  medium: 15,
  high: 40,
});

export const TURNAROUND_STUDIO_DIRECTIVE =
  'Flat uniform soft studio light from the front, no cast shadows, no rim light, no color cast, solid seamless neutral light gray (#D9D9D9) background, no text, no labels, no watermark.';

export const TURNAROUND_SHARED_BLOCK = Object.freeze({
  pose: 'neutral A-pose, arms about 30° away from the torso, hands relaxed and open, five separated fingers, feet hip-width apart flat on the ground. Head level, neutral closed-mouth expression, eyes open.',
  camera: 'orthographic-style, chest height, about 85mm equivalent, no perspective distortion, no tilt.',
  light: 'flat uniform soft studio light, no cast shadows, no rim light, no color cast.',
  background: 'solid seamless neutral light gray (#D9D9D9).',
  framing: 'ONE full-body figure, centered, 3:4 vertical canvas, whole figure inside the frame with equal empty margin above the head and below the feet.',
  output: 'no text, no labels, no watermark, no extra characters, no props that are not in the reference.',
});

export const TURNAROUND_NEGATIVE_PROMPT =
  'different person, different face between views, varying height or scale, cropped head / hands / feet, extra or missing limbs, extra fingers, merged or overlapping figures, dynamic or action pose, perspective distortion, dramatic lighting, shadows, text, watermark, logo, new accessories, changed hairstyle, color shift, mirrored asymmetric details';

export const TURNAROUND_PURPOSES = [
  {
    id: 'standard_5view',
    code: 'Prompt B v3',
    labelId: 'Standar 5 View (Lengkap)',
    labelEn: 'Standard 5-View Full Sheet',
    subtitleId: 'Front 0°, 3/4 45°, Left 90°, Back 180°, Right 90° · A-pose 30°',
    viewCount: 5,
    aspectRatio: '16:9',
    size: '1536x1024',
    viewLabels: ['FRONT', '3/4 LEFT', 'LEFT', 'BACK', 'RIGHT'],
  },
  {
    id: 'modeling_3d',
    code: 'Varian V1',
    labelId: 'Modeling 3D (Ortografis Ketat)',
    labelEn: 'V1 · 3D Modeling Orthographic',
    subtitleId: '3 View Sejajar (Front 0°, Left 90°, Back 180°) · Zero distorsi perspektif',
    viewCount: 3,
    aspectRatio: '16:9',
    size: '1536x1024',
    viewLabels: ['FRONT (0°)', 'LEFT (90°)', 'BACK (180°)'],
  },
  {
    id: 'video_ai_ref',
    code: 'Varian V2',
    labelId: 'Referensi Video AI (Veo / Flow / Kling)',
    labelEn: 'V2 · AI Video Reference (Veo / Flow / Kling)',
    subtitleId: 'V-1 (6 View Badan Penuh) atau V-2 (3 Ekspresi Wajah Lip-Sync)',
    viewCount: 6,
    aspectRatio: '16:9',
    size: '1536x1024',
    viewLabels: ['FRONT', '3/4 L', 'LEFT', 'REAR 3/4', 'BACK', 'RIGHT'],
  },
  {
    id: 'animation_2d',
    code: 'Varian V3',
    labelId: 'Animasi 2D (Cel-Shading)',
    labelEn: 'V3 · 2D Cel Animation',
    subtitleId: '5 View Line Art Bersih (~3px) & Warna Flat tanpa gradien',
    viewCount: 5,
    aspectRatio: '16:9',
    size: '1536x1024',
    viewLabels: ['FRONT', '3/4 LEFT', 'LEFT', 'REAR 3/4', 'BACK'],
  },
];

export const TURNAROUND_SINGLE_VIEWS = [
  {
    id: 'C0',
    labelId: 'C0 · Front Master (Tampak Depan 0°)',
    shortLabel: 'FRONT',
    requiresFrontMaster: false,
    aspectRatio: '4:5',
    size: '1024x1536',
    instruction:
      'Create ONE image: the FRONT view (0°) of the character in the attached reference image, full body. The attached image is the identity authority.',
  },
  {
    id: 'C1',
    labelId: 'C1 · Front Three-Quarter (Serong Depan 45°)',
    shortLabel: '3/4 LEFT',
    requiresFrontMaster: true,
    aspectRatio: '4:5',
    size: '1024x1536',
    instruction:
      "The attached image is the approved FRONT master of this character. Create ONE image of the same character at the FRONT THREE-QUARTER view (45°, body turned toward the character's left). Identical height, proportions, face, outfit, colors and art style as the master.",
  },
  {
    id: 'C2',
    labelId: 'C2 · Left Profile (Samping Kiri 90°)',
    shortLabel: 'LEFT',
    requiresFrontMaster: true,
    aspectRatio: '4:5',
    size: '1024x1536',
    instruction:
      "The attached image is the approved FRONT master of this character. Create ONE image of the same character in LEFT PROFILE (90°, the character's LEFT side faces the camera, toes point in the facing direction). Show only what exists on the character's left side. Identical height, proportions, face, outfit, colors and art style as the master.",
  },
  {
    id: 'C3',
    labelId: 'C3 · Back View (Tampak Belakang 180°)',
    shortLabel: 'BACK',
    requiresFrontMaster: true,
    aspectRatio: '4:5',
    size: '1024x1536',
    instruction:
      'The attached image is the approved FRONT master of this character. Create ONE image of the same character in BACK view (180°). Follow the BACK-VIEW INFERENCE line of the canon and add no new elements. Asymmetric items appear on the correct side of the character. Identical height, proportions, hair, outfit, colors and art style as the master.',
  },
  {
    id: 'C4',
    labelId: 'C4 · Right Profile (Samping Kanan 90°)',
    shortLabel: 'RIGHT',
    requiresFrontMaster: true,
    aspectRatio: '4:5',
    size: '1024x1536',
    instruction:
      "The attached image is the approved FRONT master of this character. Create ONE image of the same character in RIGHT PROFILE (90°, the character's RIGHT side faces the camera, toes point in the facing direction). This is NOT a mirror of the left profile: details that exist only on the character's left side must not appear. Identical height, proportions, face, outfit, colors and art style as the master.",
  },
];

export const TURNAROUND_COMPANION_SHEETS = [
  {
    id: 'D1_expression',
    code: 'D1',
    labelId: 'D1 · Expression Sheet (8 Ekspresi 4×2)',
    descId: '8 ekspresi wajah: neutral, happy, sad, angry, surprised, worried, smug smirk, embarrassed.',
    aspectRatio: '16:9',
    size: '1536x1024',
    viewCount: 4,
    viewLabels: ['NEUTRAL / HAPPY', 'SAD / ANGRY', 'SURPRISED / WORRIED', 'SMIRK / BLUSH'],
  },
  {
    id: 'D2_head',
    code: 'D2',
    labelId: 'D2 · Head Turnaround (5 Sudut Kepala)',
    descId: '5 sudut head-and-shoulders sejajar dagu & mata (Front 0°, 3/4 45°, Left 90°, Back 180°, Right 90°).',
    aspectRatio: '16:9',
    size: '1536x1024',
    viewCount: 5,
    viewLabels: ['HEAD FRONT', 'HEAD 3/4', 'HEAD LEFT', 'HEAD BACK', 'HEAD RIGHT'],
  },
  {
    id: 'D3_hands_props',
    code: 'D3',
    labelId: 'D3 · Hand & Prop Sheet (Tangan & Properti)',
    descId: 'Baris 1: 6 pose tangan akurat (5 jari); Baris 2: properti karakter dari depan, samping & digenggam.',
    aspectRatio: '16:9',
    size: '1536x1024',
    viewCount: 3,
    viewLabels: ['LEFT HANDS', 'RIGHT HANDS / FIST', 'PROPS & GRIP'],
  },
  {
    id: 'D5_costume_variant',
    code: 'D5',
    labelId: 'D5 · Costume Variant (Ganti Kostum v02)',
    descId: 'Kunci wajah, rambut, warna kulit & proporsi dari Front Master sambil mengganti outfit baru.',
    aspectRatio: '4:5',
    size: '1024x1536',
    viewCount: 1,
    viewLabels: ['COSTUME VARIANT v02'],
  },
];

export const TURNAROUND_QA_CHECKLIST = [
  { id: 'height_baseline', labelId: 'Tinggi semua figur sama, telapak kaki menapak di satu garis dasar sejajar' },
  { id: 'face_match', labelId: 'Wajah terlihat konsisten sebagai orang/karakter yang sama di setiap sudut' },
  { id: 'palette_match', labelId: 'Warna pakaian, rambut, dan kulit identik antar view (cek pakai Palet Warna)' },
  { id: 'anatomy_fingers', labelId: 'Jumlah jari benar (5 jari), tidak ada tangan, kaki, atau kepala terpotong' },
  { id: 'asymmetry_side', labelId: 'Detail asimetris (tahi lalat/lencana/jam) berada di sisi KARAKTER yang benar' },
  { id: 'right_not_mirror', labelId: 'Profil kanan bukan hasil cerminan/mirror dari profil kiri' },
  { id: 'back_clean', labelId: 'Tampak belakang tidak menambahkan logo, kantong, atau pola baru yang tidak ada' },
  { id: 'clean_bg', labelId: 'Latar #D9D9D9 bersih tanpa teks typo, watermark, atau bayangan jatuh keras' },
];

export function createEmptyCharacterCanon(characterId = 'char_01', version = 'v01') {
  return {
    characterId: String(characterId || 'char_01')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_') || 'char_01',
    canonVersion: String(version || 'v01').trim() || 'v01',
    typeApparentAge: '',
    heightProportions: '',
    skinTone: '',
    face: '',
    hair: '',
    outfit: '',
    footwear: '',
    accessories: '',
    asymmetricMarks: '',
    artStyle: '',
    palette: '',
    backViewInference: '',
    openQuestions: '',
  };
}

export function formatCanonText(canonInput = {}) {
  const c = { ...createEmptyCharacterCanon(), ...(canonInput || {}) };
  return [
    `CHARACTER ID: ${c.characterId}`,
    `CANON VERSION: ${c.canonVersion}`,
    `TYPE / APPARENT AGE: ${c.typeApparentAge || 'Specify visible subject age and build'}`,
    `HEIGHT / PROPORTIONS: ${c.heightProportions || '7.2 heads tall, balanced natural proportions'}`,
    `SKIN TONE: ${c.skinTone || 'Natural skin tone matching reference'}`,
    `FACE: ${c.face || 'Exact facial bone structure, eyes, brows, nose, lips from reference'}`,
    `HAIR: ${c.hair || 'Exact hair color, texture, parting, length and styling from reference'}`,
    `OUTFIT: ${c.outfit || 'Exact garments, colors, fabrics, and cuts visible in reference'}`,
    `FOOTWEAR: ${c.footwear || 'Clean matching footwear consistent with outfit (if unseen in reference, minimal neutral shoes)'}`,
    `ACCESSORIES: ${c.accessories || 'Only items visible in reference (none if unseen)'}`,
    `ASYMMETRIC MARKS: ${c.asymmetricMarks || 'Preserve any visible mole, scar, watch, or badge on its exact CHARACTER side'}`,
    `ART STYLE: ${c.artStyle || 'Photorealistic clean studio character photography / matching reference medium'}`,
    `PALETTE: ${c.palette || 'Dominant reference palette (match exact hex tones)'}`,
    `BACK-VIEW INFERENCE: ${c.backViewInference || 'Simplest logical continuation of front outfit and hair: plain fabric back matching front color/material with zero new logos, pockets, or extra patterns.'}`,
    ...(c.openQuestions ? [`OPEN QUESTIONS / USER OVERRIDES: ${c.openQuestions}`] : []),
  ].join('\n');
}

export function buildCanonExtractorSystemPrompt({ characterNotes = '' } = {}) {
  return [
    'You are a lead character designer writing a strictly factual Production Character Canon from the attached reference image.',
    'RULES (MANDATORY):',
    '1. Describe ONLY what is visually verifiable. If an area is hidden (back of outfit, back of head, soles, hidden hand), write "NOT VISIBLE" and suggest the simplest logical continuation under backViewInference.',
    '2. If something is partially visible or ambiguous, write "UNCERTAIN: <what you see>".',
    "3. LEFT and RIGHT MUST always mean the CHARACTER's own left/right anatomical side, NEVER the viewer's left/right.",
    '4. Use concrete measurable wording: plain color name + closest HEX code (e.g. "olive slate (#5A614D)"), relative body lengths (e.g. "hair reaches mid-back"), proportions in head-heights (e.g. "7.5 heads tall").',
    characterNotes?.trim() ? `5. User creator notes to respect when filling unseen details: ${characterNotes.trim()}` : '',
    'Return ONLY valid JSON with these exact keys (no markdown fences, no commentary):',
    JSON.stringify({
      typeApparentAge: 'string',
      heightProportions: 'string',
      skinTone: 'string (with #HEX)',
      face: 'string',
      hair: 'string (with #HEX)',
      outfit: 'string (one garment per clause: garment | #HEX | material | fit | visible details)',
      footwear: 'string',
      accessories: 'string (include CHARACTER left/right side)',
      asymmetricMarks: 'string (explicit CHARACTER left/right side)',
      artStyle: 'string',
      palette: 'string (5 to 8 main colors with #HEX)',
      backViewInference: 'string (simplest clean continuation with zero unverified logos/pockets)',
      openQuestions: 'string (bullet-style list of NOT VISIBLE / UNCERTAIN items user should confirm)',
    }),
  ]
    .filter(Boolean)
    .join('\n');
}

function getEffectiveCanonText({ canon = null, canonText = '', fallbackDescription = '' } = {}) {
  if (typeof canonText === 'string' && canonText.trim()) {
    return canonText.trim();
  }
  if (canon && typeof canon === 'object') {
    const hasAnyField = Object.entries(canon).some(
      ([k, v]) => k !== 'characterId' && k !== 'canonVersion' && String(v || '').trim().length > 0
    );
    if (hasAnyField) return formatCanonText(canon);
  }
  if (fallbackDescription && fallbackDescription.trim()) {
    return formatCanonText({
      ...createEmptyCharacterCanon(),
      outfit: fallbackDescription.trim(),
    });
  }
  return formatCanonText();
}

/**
 * Builds the exact Turnaround prompt & resolved aspect/size for Track 1 (Full Sheet + V1/V2/V3 variants),
 * Track 2 (Per-View C0..C4), or Companion Sheets (D1, D2, D3, D5).
 */
export function buildTurnaroundMasterPrompt({
  mode = 'track1_sheet',
  purposeId = 'standard_5view',
  videoSubMode = 'v1_6view',
  viewId = 'C0',
  companionId = 'D1_expression',
  useTpose = false,
  hasReferenceImage = true,
  canon = null,
  canonText = '',
  fallbackDescription = '',
  newOutfitSpec = '',
  fixHint = '',
} = {}) {
  const effectiveCanon = getEffectiveCanonText({ canon, canonText, fallbackDescription });
  const fixNote = fixHint && String(fixHint).trim() ? `\n\n[QA CORRECTION MANDATORY]: ${String(fixHint).trim()}` : '';

  const refBlock = hasReferenceImage
    ? [
        '[2] REFERENCE AUTHORITY',
        '- The attached image is the ONLY identity authority. If the canon text conflicts with the image, the image wins.',
        '- Only features visible in the reference are canon. For unseen areas (back of outfit, back of head), follow the BACK-VIEW INFERENCE line of the canon: identical materials, colors, and detail density as the visible design. Add NO new logos, text, patterns, pockets, or extra trim.',
        '- Take identity, face, hair, outfit, and art style from the reference. Take exact pose, layout, orthographic camera, lighting, and #D9D9D9 background from this prompt.',
      ].join('\n')
    : [
        '[2] CANON AUTHORITY',
        '- Generate a strictly consistent character solely matching every measurement, color hex, material, and asymmetric detail in CHARACTER CANON below.',
        '- Follow BACK-VIEW INFERENCE cleanly without inventing extra logos, pockets, or decorative patterns.',
      ].join('\n');

  // Track 2: Per-View Master Chain (C0..C4)
  if (mode === 'track2_view') {
    const viewSpec = TURNAROUND_SINGLE_VIEWS.find((v) => v.id === viewId) || TURNAROUND_SINGLE_VIEWS[0];
    const sharedText = [
      `POSE: ${TURNAROUND_SHARED_BLOCK.pose}`,
      `CAMERA: ${TURNAROUND_SHARED_BLOCK.camera}`,
      `LIGHT: ${TURNAROUND_SHARED_BLOCK.light}`,
      `BACKGROUND: ${TURNAROUND_SHARED_BLOCK.background}`,
      `FRAMING: ${TURNAROUND_SHARED_BLOCK.framing}`,
      `OUTPUT: ${TURNAROUND_SHARED_BLOCK.output}`,
    ].join('\n');

    const promptText = [
      `CHARACTER TURNAROUND PER-VIEW (${viewSpec.id}) — MASTER PROMPT v3`,
      viewSpec.instruction,
      `CANON:\n${effectiveCanon}`,
      sharedText,
      `NEGATIVE CONSTRAINTS: ${TURNAROUND_NEGATIVE_PROMPT}, multiple figures, split screen, grid collage`,
      fixNote,
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      promptText,
      negativePrompt: `${TURNAROUND_NEGATIVE_PROMPT}, multiple figures`,
      aspectRatio: viewSpec.aspectRatio,
      size: viewSpec.size,
      viewLabels: [viewSpec.shortLabel],
      viewCount: 1,
    };
  }

  // Companion Sheets (D1, D2, D3, D5)
  if (mode === 'companion') {
    const comp =
      TURNAROUND_COMPANION_SHEETS.find((d) => d.id === companionId) ||
      TURNAROUND_COMPANION_SHEETS[0];

    let taskBody = '';
    if (comp.id === 'D1_expression') {
      taskBody = [
        'Create ONE image: an expression sheet of the character in the attached reference image.',
        'Layout: 4 columns x 2 rows, head-and-shoulders, front view, equal scale and eye position in every cell, generous spacing, no overlap.',
        'Expressions in reading order: 1 neutral, 2 happy (open smile), 3 sad, 4 angry, 5 surprised, 6 worried, 7 smug smirk, 8 embarrassed (blush).',
        'Only eyebrows, eyes, mouth, and subtle cheeks change. Head shape, eye color, hair, skin tone, accessories, and marks stay 100% identical in all eight cells.',
        `CANON:\n${effectiveCanon}`,
        `STUDIO: ${TURNAROUND_STUDIO_DIRECTIVE}`,
      ].join('\n\n');
    } else if (comp.id === 'D2_head') {
      taskBody = [
        'Create ONE image: a 5-angle head turnaround of the character in the attached reference image.',
        "Five head-and-shoulders views in ONE horizontal row, equal scale, chins and eye lines aligned on crisp faint horizontal guides: 1) FRONT (0°), 2) FRONT THREE-QUARTER (45°, toward character's left), 3) LEFT PROFILE (90°, character's LEFT side faces camera), 4) BACK (180°), 5) RIGHT PROFILE (90°, character's RIGHT side faces camera).",
        'Neutral closed-mouth expression, eyes open looking straight ahead; in back view show exact hair continuation matching BACK-VIEW INFERENCE. Orthographic-style, ~85mm lens.',
        `CANON:\n${effectiveCanon}`,
        `STUDIO: ${TURNAROUND_STUDIO_DIRECTIVE}`,
      ].join('\n\n');
    } else if (comp.id === 'D3_hands_props') {
      taskBody = [
        'Create ONE image: a character hand and prop detail sheet matching the character in the attached reference image.',
        "Row 1: six hands at equal scale: character's LEFT hand open palm, LEFT hand back of hand, RIGHT hand open palm, RIGHT hand back of hand, relaxed fist, pointing index finger. Strictly FIVE anatomically accurate fingers per hand, natural joint proportions, skin tone, and nails matching canon.",
        "Row 2: character's canonical props alone in FRONT and SIDE view, plus one hand naturally holding the main prop.",
        'Equal spacing, zero overlap, zero text labels.',
        `CANON:\n${effectiveCanon}`,
        `STUDIO: ${TURNAROUND_STUDIO_DIRECTIVE}`,
      ].join('\n\n');
    } else {
      const outfitBlock =
        String(newOutfitSpec || '').trim() ||
        'Clean modern casual streetwear outfit replacement matching character scale and silhouette.';
      taskBody = [
        'Create ONE image of the SAME character wearing a different outfit, front view (0°), full body.',
        'Keep 100% unchanged from reference: face, eye color, hair/hijab identity, skin tone, body height & proportions, asymmetric marks, art style, and neutral A-pose.',
        `NEW OUTFIT (replaces OUTFIT, FOOTWEAR and ACCESSORIES only):\n${outfitBlock}`,
        `CANON (Identity Lock):\n${effectiveCanon}`,
        `POSE: ${TURNAROUND_SHARED_BLOCK.pose}\nCAMERA: ${TURNAROUND_SHARED_BLOCK.camera}\nLIGHT: ${TURNAROUND_SHARED_BLOCK.light}\nBACKGROUND: ${TURNAROUND_SHARED_BLOCK.background}\nFRAMING: ${TURNAROUND_SHARED_BLOCK.framing}\nOUTPUT: ${TURNAROUND_SHARED_BLOCK.output}`,
      ].join('\n\n');
    }

    return {
      promptText: `${taskBody}\n\nNEGATIVE CONSTRAINTS: ${TURNAROUND_NEGATIVE_PROMPT}${fixNote}`,
      negativePrompt: TURNAROUND_NEGATIVE_PROMPT,
      aspectRatio: comp.aspectRatio,
      size: comp.size,
      viewLabels: comp.viewLabels,
      viewCount: comp.viewCount,
    };
  }

  // Track 1: Multi-View Turnaround Sheets (Default 5-view, V1 3D, V2 Video AI V-1/V-2, V3 2D Animation)
  if (purposeId === 'video_ai_ref' && videoSubMode === 'v2_expressions') {
    const promptText = [
      'CHARACTER TURNAROUND VIDEO EXPRESSION SHEET (V2 Sheet V-2) — MASTER PROMPT v3',
      'Create ONE image: three head-and-shoulders portraits of the character in the attached reference image, front view, in ONE horizontal row, equal scale and generous spacing:',
      '1) neutral closed mouth, 2) gentle warm smile, 3) mouth slightly open as if speaking naturally.',
      'Only eyebrows, eyes, and mouth change; face bone structure, eye color, hair/hijab, skin tone, and asymmetric marks stay 100% identical across all three frames.',
      `CANON:\n${effectiveCanon}`,
      `STUDIO: ${TURNAROUND_STUDIO_DIRECTIVE}`,
      `NEGATIVE CONSTRAINTS: ${TURNAROUND_NEGATIVE_PROMPT}`,
      fixNote,
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      promptText,
      negativePrompt: TURNAROUND_NEGATIVE_PROMPT,
      aspectRatio: '16:9',
      size: '1536x1024',
      viewLabels: ['NEUTRAL', 'GENTLE SMILE', 'SPEAKING'],
      viewCount: 3,
    };
  }

  let viewsLayoutBlock = '';
  let poseBlock = '';
  let cameraOrLineBlock = '';
  let viewLabels = ['FRONT', '3/4 LEFT', 'LEFT', 'BACK', 'RIGHT'];
  let viewCount = 5;

  if (purposeId === 'complete_all_in_one') {
    viewLabels = ['FRONT', '3/4 LEFT', 'LEFT', 'BACK', 'RIGHT'];
    viewCount = 5;
    viewsLayoutBlock = [
      '[4] COMPLETE ALL-IN-ONE PRODUCTION SHEET LAYOUT (16:9 SINGLE MASTER SHEET)',
      '- Canvas 16:9, cleanly structured solid studio composition on seamless #D9D9D9 with generous outer margin:',
      "  PRIMARY ROW (Upper ~68% height): FIVE full-body orthographic figures in one crisp horizontal row with equal spacing: 1) FRONT (0°), 2) FRONT THREE-QUARTER (45°, toward character's left), 3) LEFT PROFILE (90°, character's LEFT side faces camera), 4) BACK (180°), 5) RIGHT PROFILE (90°, character's RIGHT side faces camera).",
      '- Faint horizontal construction guide lines across top of head, chin, shoulders, waist, crotch, knees, and shared floor baseline so all 5 full-body figures have 100% identical height and proportions.',
      '  COMPANION STRIP (Bottom ~28% clean row below baseline): neatly spaced 4 head-and-shoulders facial expressions (neutral, warm smile, angry/focused, surprised) PLUS 2 anatomical hand studies (left open palm, right relaxed back of hand, strictly 5 fingers each) — all matching the EXACT same character face, skin tone, hair, and outfit.',
      '- Asymmetric marks stay strictly on the exact anatomical side of the CHARACTER in every view.',
    ].join('\n');
    poseBlock = [
      '[5] POSE AND EXPRESSION',
      '- Main 5 Full-Body Figures: Neutral relaxed A-pose (~30° arms away from torso, open five-fingered palms, hip-width flat stance, head level, calm neutral closed-mouth expression).',
      '- Companion Strip Expressions: Clear authentic emotion changes (eyebrows, eyes, mouth) while keeping bone structure, hair/hijab, and skin tone identical.',
    ].join('\n');
    cameraOrLineBlock = [
      '[6] CAMERA',
      '- True orthographic-style presentation at chest height (~85mm equivalent), zero perspective distortion or wide-angle tilt.',
    ].join('\n');
  } else if (purposeId === 'modeling_3d') {
    viewLabels = ['FRONT (0°)', 'LEFT (90°)', 'BACK (180°)'];
    viewCount = 3;
    viewsLayoutBlock = [
      '[4] VIEWS AND LAYOUT (V1 · 3D MODELING ORTHOGRAPHIC)',
      '- Canvas 16:9, single horizontal row, strictly THREE full-body figures with equal spacing and no overlap:',
      "  Order left to right: 1) FRONT (0°), 2) LEFT PROFILE (90°, character's LEFT side faces camera), 3) BACK (180°).",
      '- Strict orthographic alignment: top of head, chin, shoulders, elbows, wrists, crotch, knees, and ankles sit identically on the SAME faint horizontal guide lines across all three views; all soles on one shared baseline.',
      '- Asymmetric marks stay on the same anatomical side of the CHARACTER in every view.',
    ].join('\n');
    poseBlock = [
      '[5] POSE AND EXPRESSION',
      useTpose
        ? '- Strict modeling T-pose: arms extended horizontally at 90° from torso (palms down, straight fingers slightly separated), straight legs, feet parallel hip-width apart.'
        : '- Neutral modeling A-pose: arms at clean ~45° angle from torso (clothing drapes naturally), straight legs, feet parallel, open straight fingers slightly separated.',
      '- Head level, neutral closed-mouth expression, eyes open looking straight ahead.',
    ].join('\n');
    cameraOrLineBlock = [
      '[6] CAMERA',
      '- True orthographic projection at mid-body height: zero perspective distortion, front and side views strictly 90° apart.',
    ].join('\n');
  } else if (purposeId === 'video_ai_ref') {
    viewLabels = ['FRONT', '3/4 L', 'LEFT', 'REAR 3/4', 'BACK', 'RIGHT'];
    viewCount = 6;
    viewsLayoutBlock = [
      '[4] VIEWS AND LAYOUT (V2 · AI VIDEO REFERENCE V-1)',
      '- Canvas 16:9, single horizontal row, SIX full-body figures with equal spacing and zero overlap:',
      "  Order left to right: 1) FRONT (0°), 2) FRONT THREE-QUARTER LEFT (45°), 3) LEFT PROFILE (90°, character's left side faces camera), 4) REAR THREE-QUARTER LEFT (135°), 5) BACK (180°), 6) RIGHT PROFILE (90°, character's right side faces camera).",
      '- Same height, proportions, outfit, and colors in all six; faint alignment guides across top of head, shoulders, waist, knees, and shared sole baseline.',
    ].join('\n');
    poseBlock = [
      '[5] POSE AND EXPRESSION',
      '- Neutral A-pose (arms ~30° away from torso, open hands, 5 fingers visible, flat feet hip-width apart). Clothing and hair in natural resting state: zero wind, zero motion blur, zero dynamic folds.',
      '- Head level, looking straight ahead, neutral closed-mouth expression.',
    ].join('\n');
    cameraOrLineBlock = [
      '[6] CAMERA',
      '- Orthographic-style presentation, chest height ~85mm equivalent, zero perspective distortion or wide-angle warping.',
    ].join('\n');
  } else if (purposeId === 'animation_2d') {
    viewLabels = ['FRONT', '3/4 LEFT', 'LEFT', 'REAR 3/4', 'BACK'];
    viewCount = 5;
    viewsLayoutBlock = [
      '[4] VIEWS AND LAYOUT (V3 · 2D CEL ANIMATION)',
      '- Canvas 16:9, single horizontal row, FIVE full-body figures with equal spacing, no overlap:',
      "  Order left to right: 1) FRONT (0°), 2) FRONT THREE-QUARTER (45°, toward character's left), 3) LEFT PROFILE (90°, character's left side faces camera), 4) REAR THREE-QUARTER (135°), 5) BACK (180°).",
      '- Identical height, head-ratios, outfit, and flat colors across all five; all soles aligned on one shared baseline.',
    ].join('\n');
    poseBlock = [
      '[5] POSE AND EXPRESSION',
      '- Neutral A-pose: arms ~30° away from torso, hands relaxed, five clear fingers, feet flat hip-width apart, head level, calm neutral expression.',
    ].join('\n');
    cameraOrLineBlock = [
      '[6] LINE AND COLOR RULES (2D PRODUCTION)',
      '- Flat 2D character design sheet: orthographic side/front clarity, no 3D volumetric rendering.',
      '- Clean uniform line weight in every view (~3px feel at 2048px width), slightly thicker outer silhouette, all lines closed, zero sketchy or doubled strokes.',
      '- Flat color fills strictly from the canon palette; at most one hard cel-shading tone per color; ZERO gradients, ZERO painterly texture, ZERO airbrush.',
      '- Hair drawn as clear clean shape groups; clothing folds minimal and identical across views.',
    ].join('\n');
  } else {
    // Default standard 5-view (Prompt B v3)
    viewsLayoutBlock = [
      '[4] VIEWS AND LAYOUT',
      '- Canvas 16:9, single horizontal row, FIVE full-body figures, equal spacing, generous margin around all figures, zero overlap.',
      "  Order left to right: 1) Front (0°), 2) Front three-quarter (45°, body turned toward the character's left), 3) Left profile (90°, the character's LEFT side faces camera), 4) Back (180°), 5) Right profile (90°, the character's RIGHT side faces camera).",
      '- All five are the exact same individual: identical height, proportions, outfit, and colors.',
      '- Faint horizontal construction guide lines across the whole sheet at: top of head, chin, shoulders, waist, crotch, knees, soles. Every figure sits on the exact same horizontal lines and shared baseline.',
      "- Asymmetric marks stay on the exact same anatomical side of the CHARACTER in every view (a mark on the character's right appears on the viewer's left in front view and viewer's right in back view).",
    ].join('\n');
    poseBlock = [
      '[5] POSE AND EXPRESSION',
      '- Neutral A-pose: arms about 30° away from the torso, hands relaxed and open, palms toward thighs, five separated fingers visible.',
      '- Feet hip-width apart, flat on the ground, toes forward (profile views: toes point cleanly in the facing direction).',
      '- Head level, looking straight ahead, neutral closed-mouth expression, eyes open.',
    ].join('\n');
    cameraOrLineBlock = [
      '[6] CAMERA',
      '- Orthographic-style presentation, camera at chest height, ~85mm equivalent, no perspective distortion, no tilt, no wide-angle.',
    ].join('\n');
  }

  const lightingAndOutput = [
    '[7] LIGHTING AND BACKGROUND',
    '- Flat uniform soft studio light from the front, no cast shadows, no rim light, no color cast.',
    '- Solid seamless background, neutral light gray (#D9D9D9).',
    '',
    '[8] OUTPUT',
    '- High resolution, crisp, evenly detailed in all views.',
    '- Clean sheet with ONLY the figures and faint horizontal guide lines: STRICTLY NO text, NO letters, NO view labels, NO hex codes, NO watermark, NO extra props.',
    '',
    `NEGATIVE PROMPT: ${TURNAROUND_NEGATIVE_PROMPT}`,
  ].join('\n');

  const promptText = [
    `CHARACTER TURNAROUND SHEET (${purposeId.toUpperCase()}) — MASTER PROMPT v3`,
    '[1] TASK\nCreate ONE single horizontal 16:9 image: a production character turnaround sheet matching the character below.',
    refBlock,
    `[3] CHARACTER CANON\n${effectiveCanon}`,
    viewsLayoutBlock,
    poseBlock,
    cameraOrLineBlock,
    lightingAndOutput,
    fixNote,
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    promptText,
    negativePrompt: TURNAROUND_NEGATIVE_PROMPT,
    aspectRatio: '16:9',
    size: '1536x1024',
    viewLabels,
    viewCount,
  };
}

/**
 * Builds the structured JSON automation pack matching Section 7 of Character Turnaround Prompt Pack v3.
 */
export function buildTurnaroundJsonSpec({
  purposeId = 'standard_5view',
  canon = null,
  useTpose = false,
} = {}) {
  const c = { ...createEmptyCharacterCanon(), ...(canon || {}) };
  return {
    meta: {
      schema: 'fixprom_character_turnaround_v3',
      purpose: purposeId,
      canon_id: `${c.characterId}_${c.canonVersion}`,
    },
    reference: {
      authority: 'attached_reference_image_wins_over_text_if_conflict',
      unseen_areas_rule: 'follow BACK-VIEW INFERENCE cleanly, zero invented logos or pockets',
    },
    character_canon: c,
    layout: {
      canvas_aspect_ratio: '16:9',
      arrangement: 'single_horizontal_row_aligned_baseline',
      faint_guides: ['top_of_head', 'chin', 'shoulders', 'waist', 'crotch', 'knees', 'soles'],
      view_labels:
        TURNAROUND_PURPOSES.find((p) => p.id === purposeId)?.viewLabels || [
          'FRONT',
          '3/4 LEFT',
          'LEFT',
          'BACK',
          'RIGHT',
        ],
    },
    pose:
      purposeId === 'modeling_3d' && useTpose
        ? 'neutral T-pose 90° horizontal arms, flat parallel feet, closed-mouth neutral expression'
        : TURNAROUND_SHARED_BLOCK.pose,
    camera:
      purposeId === 'modeling_3d'
        ? 'true orthographic projection, zero perspective distortion'
        : TURNAROUND_SHARED_BLOCK.camera,
    lighting: TURNAROUND_SHARED_BLOCK.light,
    background: TURNAROUND_SHARED_BLOCK.background,
    output: TURNAROUND_SHARED_BLOCK.output,
    negative_prompt: TURNAROUND_NEGATIVE_PROMPT,
  };
}

/**
 * Step 1 AI Vision Canon Extractor (OpenAI gpt-6.1-terra / Gemini Vision).
 */
export async function extractCharacterCanonWithVision({
  referenceImage = '',
  characterId = 'char_01',
  characterNotes = '',
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 55_000,
} = {}) {
  const parsed = extractSafeImageDataUrl(referenceImage);
  if (!parsed) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_REFERENCE_IMAGE',
      error: 'Unggah gambar referensi karakter PNG/JPG/WEBP yang valid terlebih dahulu.',
    };
  }

  const effectiveConfig = normalizeLlmConfig(llmConfig || DEFAULT_LLM_CONFIG);
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: true,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const sysPrompt = buildCanonExtractorSystemPrompt({ characterNotes });
  const res = await callOpenAIResponsesJson({
    model: activeModel,
    samplingParams,
    systemPrompt: sysPrompt,
    userText: 'Analyze the attached character reference image and return the exact Character Canon JSON object.',
    imageDataUrls: [parsed.dataUrl],
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!res.ok) return res;

  const base = createEmptyCharacterCanon(characterId, 'v01');
  const raw = res.data || {};
  const merged = {
    ...base,
    typeApparentAge: String(raw.typeApparentAge || '').trim(),
    heightProportions: String(raw.heightProportions || '').trim(),
    skinTone: String(raw.skinTone || '').trim(),
    face: String(raw.face || '').trim(),
    hair: String(raw.hair || '').trim(),
    outfit: String(raw.outfit || '').trim(),
    footwear: String(raw.footwear || '').trim(),
    accessories: String(raw.accessories || '').trim(),
    asymmetricMarks: String(raw.asymmetricMarks || '').trim(),
    artStyle: String(raw.artStyle || '').trim(),
    palette: String(raw.palette || '').trim(),
    backViewInference: String(raw.backViewInference || '').trim(),
    openQuestions: String(raw.openQuestions || '').trim(),
  };

  return {
    ok: true,
    canon: merged,
    canonText: formatCanonText(merged),
    modelUsed: res.modelUsed || activeModel,
  };
}

/**
 * Step 2 Image Generation for Character Turnaround Studio (Track 1, Track 2 C0..C4, Companion D1..D5).
 */
export async function generateCharacterTurnaroundImage({
  mode = 'track1_sheet',
  purposeId = 'standard_5view',
  videoSubMode = 'v1_6view',
  viewId = 'C0',
  companionId = 'D1_expression',
  useTpose = false,
  referenceImages = [],
  canon = null,
  canonText = '',
  fallbackDescription = '',
  newOutfitSpec = '',
  fixHint = '',
  quality = 'medium',
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 110_000,
} = {}) {
  const refs = Array.isArray(referenceImages) ? referenceImages.slice(0, 3) : [];
  const validUrls = [];
  for (const src of refs) {
    const rawUrl = typeof src === 'string' ? src : src?.dataUrl || '';
    if (!rawUrl) continue;
    const parsed = extractSafeImageDataUrl(rawUrl);
    if (!parsed) {
      return {
        ok: false,
        status: 400,
        reason: 'INVALID_REFERENCE_IMAGE',
        error: 'Gambar referensi karakter harus berupa PNG, JPG, atau WEBP valid.',
      };
    }
    validUrls.push(parsed.dataUrl);
  }

  if (validUrls.length === 0 && !String(fallbackDescription || canonText || '').trim()) {
    return {
      ok: false,
      status: 400,
      reason: 'MISSING_CHARACTER_INPUT',
      error: 'Unggah foto referensi karakter (atau isi deskripsi Character Canon) terlebih dahulu.',
    };
  }

  const compiled = buildTurnaroundMasterPrompt({
    mode,
    purposeId,
    videoSubMode,
    viewId,
    companionId,
    useTpose,
    hasReferenceImage: validUrls.length > 0,
    canon,
    canonText,
    fallbackDescription,
    newOutfitSpec,
    fixHint,
  });

  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const effectiveConfig = normalizeLlmConfig(llmConfig || DEFAULT_LLM_CONFIG);
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: validUrls.length > 0,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const apiRes = await callOpenAIResponsesImageTool({
    model: activeModel,
    geminiImageModel: resolveGeminiImageModel(effectiveConfig),
    samplingParams,
    promptText: compiled.promptText,
    imageDataUrls: validUrls,
    size: compiled.size,
    quality: resolvedQuality,
    action: validUrls.length > 0 ? 'edit' : 'generate',
    outputFormat: 'png',
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!apiRes.ok) return apiRes;

  return {
    ok: true,
    imageDataUrl: apiRes.imageDataUrl,
    promptUsed: compiled.promptText,
    negativePrompt: compiled.negativePrompt,
    aspectRatio: compiled.aspectRatio,
    size: compiled.size,
    viewLabels: compiled.viewLabels,
    viewCount: compiled.viewCount,
    quality: resolvedQuality,
    creditsCost: TURNAROUND_CREDIT_COSTS[resolvedQuality],
  };
}
