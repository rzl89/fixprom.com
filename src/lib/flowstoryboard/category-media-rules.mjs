import { isAnimalHumanlike, animalHumanlikeLock } from './animal-humanlike.mjs';
/**
 * Single Source of Truth: 24-Category Visual Reference, Model Photo Upload & AI Vision Rules
 * Shared across MCP widgets, api/mcp.js, api/v1-tools.js, api/generate.js, and Web Studio.
 */

import { EPISODIC_CAPABLE_CATEGORY_IDS } from './microdrama-series-engine.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';

export const COMMERCIAL_CATEGORY_IDS = new Set([
  'product-story',
  'affiliate-marketing',
]);

// Non-human portrait gallery categories (all 3 support tailored custom reference uploads!)
export const NON_MODEL_CATEGORY_IDS = new Set([
  'stickman',
  'animal-pet',
  'scenic-aesthetic',
]);

export const HOW_TO_PRESENTER_CATEGORY_IDS = new Set([
  'satisfying-restoration',
  'howto-cooking',
  'howto-diy',
  'howto-survival',
  'howto-gardening',
  'howto-science',
  'howto-productivity',
]);

export const HUMAN_CHARACTER_CATEGORY_IDS = new Set([
  'microdrama',
  'time-travel',
  'comedy-meme',
  'ai-transformation',
  'fantasy-mythology',
  'relatable-animated',
  'kids-animation',
  'mystery-horror',
  'what-if',
  'educational-facts',
  'miniature-giant',
  'food-imagination',
]);

export const ERA_TRANSFORM_CATEGORY_IDS = new Set([
  'time-travel',
  'ai-transformation',
  'fantasy-mythology',
]);

export const KIDS_STYLIZED_CATEGORY_IDS = new Set([
  'kids-animation',
]);

export const THOUGHT_EXPERIMENT_CATEGORY_IDS = new Set([
  'what-if',
  'educational-facts',
]);

export const CREATIVE_OBJECT_STORY_CATEGORY_IDS = new Set([
  'miniature-giant',
  'food-imagination',
]);

export function normalizeReferenceLockMode(rawMode, categoryId = '') {
  const normalizedCategoryId = normalizeCategoryId(String(categoryId || '').trim());
  // Time Travel always locks the host face only. Clothing must adapt to the era and event,
  // so a legacy face_and_outfit value must not copy the uploaded modern outfit into history.
  if (normalizedCategoryId === 'time-travel' || normalizedCategoryId.startsWith('time-travel-')) {
    return 'face_only_adaptive';
  }
  if (rawMode === 'face_and_outfit' || rawMode === 'face_only_adaptive') {
    return rawMode;
  }
  return ERA_TRANSFORM_CATEGORY_IDS.has(normalizedCategoryId) || normalizedCategoryId === 'microdrama'
    ? 'face_only_adaptive'
    : 'face_and_outfit';
}

/**
 * Time Travel reuses only the face-lock standard from Character Turnaround Studio v3:
 * the reference photo is the sole facial authority, while pose, outfit, lighting and layout
 * still come from the storyboard. No turnaround sheet and no extra vision call are required.
 */
export const TIME_TRAVEL_HOST_FACE_LOCK = [
  'HOST FACE IDENTITY LOCK (FACE ONLY, CHARACTER TURNAROUND V3 STANDARD):',
  '- The attached host photo is the ONLY facial identity authority. If any written description conflicts with the photo, the photo wins.',
  '- Lock the same recognizable person in every panel where the host is visible: facial bone structure, face shape, forehead, brows, eye shape and color, nose bridge, lips, jawline, ears, skin tone and texture, age, gender presentation, facial hair, glasses if present, hairline and hair or hijab identity, and visible signature marks. Only features visible in the reference are canon; do not invent hidden features.',
  '- Preserve identity while allowing natural candid expression, gaze, head angle, lighting, sweat, tears, soot, dust or wetness from the event. Do not beautify, replace with a lookalike, blend faces, change age, lighten or darken skin, or alter hair identity.',
  '- The photo supplies FACE AUTHORITY ONLY. Never copy its clothing, studio pose, backdrop, lighting or posed expression into the storyboard. Wardrobe and body acting come from the target era and current event conditions.',
  '- Do not paste a second portrait or a floating head. On POV or off-camera panels where the host is not visible, do not insert the host face or a reflection; follow the selected camera mode.',
].join('\n');

/**
 * Strictly isolated per-category uploaded model acting, dialogue expression, wardrobe adaptation,
 * and AI Image Tools mapping across ALL 24 Fixprom categories.
 * Guarantees zero rule/schema leakage between categories AND eliminates frozen studio portrait smiles.
 */
export function getCategoryModelActingSpec(
  categoryId = '',
  { referenceLockMode } = {}
) {
  const id = normalizeCategoryId(categoryId);
  const lockMode = normalizeReferenceLockMode(referenceLockMode, id);

  // 1. TIME TRAVEL (Strictly isolated to Historical & Future Exploration)
  if (id === 'time-travel') {
    return {
      categoryId: id,
      roleSummaryId: 'Penjelajah Waktu / Vlogger Lintas Zaman (Wajah Terkunci · Ekspresi Dialog & Kostum Era Natural)',
      recommendedAiToolId: 'multi-expression-portrait-grid',
      secondaryAiToolId: 'vintage-character-fashion-editorial',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Natural Penjelajah Waktu (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial bone structure, eye shape, nose, skin tone, and hair/hijab from the uploaded reference person, but replace any static studio smile with candid live-action time-traveler expressions: (1) wide-eyed awe arriving in an ancient era, (2) mid-speech open-mouth conversing warmly with locals, (3) curious focused gaze inspecting an ancient artifact, (4) wind-swept surprised reaction, natural outdoor lighting, realistic period-appropriate traveler attire, zero studio backdrop.',
      actingOverrideEn:
        'TIME-TRAVEL ACTING & DIALOGUE OVERRIDE (ANTI-STUDIO-SMILE): Lock ONLY anatomical facial bone structure, eye/nose shape, skin tone, and hair/hijab identity from IMAGE_A. STRICTLY DISCARD the static studio smile, closed lips, stiff upright pose, and direct camera stare of IMAGE_A! Depict the protagonist genuinely immersed in time travel: mouth naturally parted mid-dialogue when conversing with period locals, direct eye-line contact looking AT the local speaker or historical event (only glancing at the lens during explicit vlogger greetings with excited/amazed candid expressions), eyebrows reacting with genuine awe, curiosity, or urgency, and hair/fabric physically moved by era wind, dust, mist, or torchlight.',
      wardrobeRuleEn:
        lockMode === 'face_only_adaptive'
          ? 'ERA & EVENT-ADAPTIVE WARDROBE (FACE ONLY): Lock facial identity only; NEVER copy the modern outfit or studio styling from IMAGE_A. Dress the protagonist in clothing that belongs to the target historical epoch or future era. Condition every garment to the current event: soot, ash, dust, smoke or embers for fire and eruption; soaked fabric, sea spray, windblown hair or muddied and torn hems for storm, flood or sinking; weather-appropriate layers for cold, wind or heat. Keep garment design and colors continuous while moisture, dirt and wear accumulate naturally from the current moment. No clean studio outfit in the middle of a disaster.'
          : 'USER-LOCKED OUTFIT WITH REALISTIC WEATHERING: Keep the outfit colors and design from IMAGE_A, but integrate natural fabric creases, wind movement, ambient dust/mist, and authentic historical lighting bounce so it never looks pasted from a studio.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Strictly historical/future time-travel narrative only—zero product sales pitches, zero modern studio beauty poses.',
    };
  }

  // 2. FANTASY & MYTHOLOGY
  if (id === 'fantasy-mythology') {
    return {
      categoryId: id,
      roleSummaryId: 'Tokoh Utama Dunia Legenda & Mitologi (Wajah Terkunci · Kostum Epik & Ekspresi Khidmat)',
      recommendedAiToolId: 'multi-expression-portrait-grid',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Epik Legenda (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial identity from the uploaded person while rendering cinematic mythic expressions: awe before a colossal legend, determined heroic gaze, speaking earnestly mid-dialogue, dramatic volumetric lighting and traditional Nusantara mythic attire.',
      actingOverrideEn:
        'MYTHOLOGY ACTING OVERRIDE: Preserve exact facial identity from IMAGE_A, but completely replace any casual selfie/studio smile with epic, reverent, awe-struck, courageous, and mid-speech dramatic expressions facing mythical beings or sacred artifacts under volumetric lighting.',
      wardrobeRuleEn:
        lockMode === 'face_only_adaptive'
          ? 'Adapt wardrobe into authentic Nusantara/mythic regal or adventurer attire matching the legend world.'
          : 'Keep IMAGE_A outfit silhouette while bathing it in dramatic mythic rim lighting, mist, and wind.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Pure mythic/folklore epic—no modern gadgets, no casual comedy slapstick, no commercial ads.',
    };
  }

  // 3. AI TRANSFORMATION
  if (id === 'ai-transformation') {
    return {
      categoryId: id,
      roleSummaryId: 'Subjek Evolusi Bertahap (Identitas Terkunci · Progresi Tahap demi Tahap)',
      recommendedAiToolId: 'vintage-character-fashion-editorial',
      recommendedAiToolLabelId: 'Pre-Render Variasi Transformasi Subjek (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact subject/person identity from the uploaded photo with natural evolving expressions and consistent framing suitable for multi-stage transformation.',
      actingOverrideEn:
        'TRANSFORMATION CONTINUITY OVERRIDE: Keep camera perspective and core identity locked while evolving environment, attire/materials, and natural facial reactions progressively across stages 1..8 without frozen studio smiles.',
      wardrobeRuleEn:
        lockMode === 'face_only_adaptive'
          ? 'Evolve attire/styling logically across each transformation stage.'
          : 'Maintain core subject silhouette from IMAGE_A across locked-frame evolution.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Pure visual metamorphosis/time-lapse—no fictional soap-opera dialogue or product ads.',
    };
  }

  // 4. COMMERCIAL & AFFILIATE (2 categories)
  if (COMMERCIAL_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      roleSummaryId:
        id === 'affiliate-marketing'
          ? 'Kreator UGC Spill Jujur (Wajah + Outfit Terkunci · Ekspresi Bicara & Demo Produk Natural)'
          : 'Brand Talent Komersial (Wajah + Outfit Terkunci · Interaksi Produk Sinematik)',
      recommendedAiToolId: 'face-preserved-fashion-editorial',
      recommendedAiToolLabelId: 'Pre-Render Pose & Ekspresi Talent Produk (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve 100% exact facial identity and outfit from the uploaded model photo in natural candid commercial lifestyle poses: speaking enthusiastically mid-sentence, demonstrating product texture with hands, genuine relieved reaction, warm daylight.',
      actingOverrideEn:
        id === 'affiliate-marketing'
          ? 'VIRAL AFFILIATE SHOWCASE ACTING OVERRIDE: Preserve 100% exact facial identity, hijab/hair, and outfit/garment cut from IMAGE_A/IMAGE_B, with crisp authentic TikTok/Shopee creator delivery in a CLEAN MIRROR-FREE studio/sunlit corner (STRICTLY NO background floor mirrors or mirror-selfie clones!): Panel 1-2 upbeat direct eye-contact immediately presenting the uploaded product (ZERO sad/fictional drama), middle macro shots showcasing real fabric/cuffs/buttons/packaging cleanly as OFF-CAMERA VO (mouth calm or hands/product only — NO mute-mouth lip-sync mismatch!), and closing panel confident front/3-quarter fit hold delivering warm spoken checkout CTA.'
          : 'COMMERCIAL / UGC TALENT ACTING OVERRIDE: Preserve exact facial identity and outfit from IMAGE_A, but replace stiff passport/studio smiles with authentic per-panel commercial acting: Panel 1-2 relatable consumer frustration/problem expression, Panel 3-6 focused hands-on product demonstration & natural mid-speech mouth articulation speaking to viewers, Panel 7-9 genuine confident satisfaction.',
      wardrobeRuleEn:
        lockMode === 'face_only_adaptive'
          ? 'Keep exact facial identity from IMAGE_A with clean lifestyle styling.'
          : 'Lock 100% exact garment cut, fabric, and colors from IMAGE_A & exact product geometry/labels from IMAGE_B.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: High-trust commercial/UGC product story only—never mix historical time-travel, horror, or fantasy elements.',
    };
  }

  // 5. MICRODRAMA
  if (id === 'microdrama') {
    return {
      categoryId: id,
      roleSummaryId: 'Pemeran Utama Drama Emosional (Wajah Terkunci · Akting Dialog & Tatapan Lawan Main)',
      recommendedAiToolId: 'multi-expression-portrait-grid',
      recommendedAiToolLabelId: 'Pre-Render Lembar Akting Emosi Drama (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial identity from the uploaded actor photo while generating realistic cinema drama acting expressions: tense confrontation mid-speech, teary-eyed emotional vulnerability, shocked realization, heartfelt warmth—zero studio beauty smile.',
      actingOverrideEn:
        'CINEMATIC DRAMA ACTING & EYE-LINE OVERRIDE: Preserve exact facial bone structure and identity from IMAGE_A, NEVER copy a cheerful studio smile! Render authentic screen-acting micro-expressions per beat (tense confrontation, parted lips speaking dialogue directly AT the scene partner in shot-reverse-shot eye-line, glistening emotional eyes, subtle jaw tension, or warm relief). Characters MUST look at each other during dialogue, NEVER staring blankly into the camera lens.',
      wardrobeRuleEn:
        'Per-character contemporary Indonesian wardrobe bible: lock one distinct outfit per named character (color, cut, fabric, accessories) matched to age, role, occupation, social class, and story time; never swap or duplicate outfits between characters; change clothing only for a visible story reason such as a new day or formal event, and keep that reason readable in the scene.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Grounded contemporary human drama—zero historical costumes, zero vlogger selfie sticks unless specified, zero product sales.',
    };
  }

  // 6. MYSTERY & HORROR
  if (id === 'mystery-horror') {
    return {
      categoryId: id,
      roleSummaryId: 'Tokoh Misteri & Horor (Wajah Terkunci · Ekspresi Tegang, Takut, Heran & Bingung)',
      recommendedAiToolId: 'black-white-fashion-portrait',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Tegang Low-Key (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial identity from the uploaded person under moody low-key lighting with vivid tense, frightened, puzzled, eerie, confused, and startled expressions—strictly zero smiling.',
      actingOverrideEn:
        'SUSPENSE / HORROR ACTING OVERRIDE (STRICT ZERO SMILE, CLEAR EXPRESSIONS): Preserve exact facial identity from IMAGE_A, keeping the face clearly visible (never hide behind silhouettes only). STRICTLY FORBID smiling or blank relaxed faces in any panel! Show unmistakable escalating emotion matching each beat: puzzled/confused furrowed brows, uneasy widened alert eyes, tense clenched jaw, parted lips whispering anxiously, shocked disbelief at the astonishing visual shift, and startled fear at the climax reveal.',
      wardrobeRuleEn:
        'Realistic contemporary night/indoor clothing lit by dramatic low-key practical light sources (flashlight beam, flickering corridor neon, shifting shadows).',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: 100% Indonesian suspense/horror with realistic Indonesian ghost apparitions (pocong, kuntilanak, genderuwo, wewe gombel, suster ngesot) or strange realistic monsters—zero foreign horror tropes, zero cheerful smiles, zero bright studio lighting, zero graphic gore.',
    };
  }

  // 7. COMEDY & MEME
  if (id === 'comedy-meme') {
    return {
      categoryId: id,
      roleSummaryId: 'Pemeran Sketsa Komedi Situasi (Wajah Terkunci · Ekspresi Deadpan, Panik & Punchline)',
      recommendedAiToolId: 'multi-expression-portrait-grid',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Komedi & Reaksi (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial identity from the uploaded person across expressive situational comedy reactions: ultra-serious deadpan, awkward caught-in-the-act panic, exaggerated disbelief, mid-banter speaking.',
      actingOverrideEn:
        'SITUATIONAL COMEDY ACTING OVERRIDE: Preserve exact facial identity from IMAGE_A, replacing generic posed smiles with sharp comedic timing expressions per panel: deadpan poker face, awkward side-eye, panicked realization, and animated mid-banter speech looking at scene partners.',
      wardrobeRuleEn: 'Consistent everyday casual/office Indonesian outfit matching the skit setting.',
      isolationGuardrailEn: 'CATEGORY ISOLATION: Grounded situational comedy skit—no horror, no commercial ads.',
    };
  }

  // 8. KIDS ANIMATION & RELATABLE ANIMATED (Stylized 3D / 2D Character Conversion!)
  if (id === 'kids-animation' || id === 'relatable-animated') {
    const toolId = id === 'kids-animation' ? 'photo-to-3d-character-transfer' : '3d-character-caricature';
    return {
      categoryId: id,
      roleSummaryId:
        id === 'kids-animation'
          ? 'Karakter Utama Animasi 3D Ramah Anak (Konversi Wajah Foto ke Tokoh 3D Ekspresif)'
          : 'Karakter Animasi Storytime Relatable (Konversi Foto ke Ilustrasi/3D Ekspresif)',
      recommendedAiToolId: toolId,
      recommendedAiToolLabelId: 'Konversi Foto ke Karakter Animasi 3D Ekspresif (AI Image Tool)',
      recommendedAiToolBrief:
        'Transform the uploaded person/child/subject into an expressive Pixar-grade 3D stylized animated character preserving recognizable hair/hijab, skin tone, and facial charm with lively speaking, surprised, and joyful expressions.',
      actingOverrideEn:
        'STYLIZED ANIMATION CHARACTER & EXPRESSIVE ACTING OVERRIDE: Convert the recognizable identity, hairstyle/hijab, glasses, and skin/fur tone of IMAGE_A into the cohesive stylized 3D/2D animation art style of the storyboard (NEVER paste a raw photorealistic human head onto an animated body!). Give each panel lively, heartwarming animated acting, clear mouth shapes while speaking/laughing, and expressive eyes.',
      wardrobeRuleEn: 'Cohesive stylized animated outfit with consistent colors across all 8 panels.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Family-safe/relatable stylized animation only—zero uncanny photorealistic skin, zero dark horror.',
    };
  }

  // 9. STICKMAN
  if (id === 'stickman') {
    return {
      categoryId: id,
      roleSummaryId: 'Figur Stickman 2D Minimalis dgn Ciri Khas Aksesoris Foto',
      recommendedAiToolId: 'minimalist-black-white-illustration',
      recommendedAiToolLabelId: 'Konversi Ciri Khas ke Ilustrasi Garis (AI Image Tool)',
      recommendedAiToolBrief:
        'Extract only recognizable accessory/hair/glasses traits from the uploaded photo onto a clean 2D minimalist black-line stickman character with expressive cartoon eyes and body language.',
      actingOverrideEn:
        'STICKMAN TRAIT & EXPRESSIVE POSE RULE: Keep 100% minimalist 2D round-head black-line stickman anatomy with locked unique character IDs (CHAR_A, CHAR_B) — NEVER draw photorealistic human faces or skin! Extract only 1-2 signature traits from IMAGE_A/IMAGE_B/co-star photos (glasses, hair/hijab silhouette, hat, hoodie/tie accent color) with clear silhouettes and expressive cartoon eyes/posture per panel.',
      wardrobeRuleEn: 'Minimalist 2D stick figure with signature accent accessory only.',
      isolationGuardrailEn: 'CATEGORY ISOLATION: Pure 2D stickman animation—zero photorealistic humans.',
    };
  }

  // 10. ANIMAL & PET
  if (id === 'animal-pet') {
    return {
      categoryId: id,
      roleSummaryId: 'Hewan Peliharaan Utama ( Spesies & Corak Bulu Terkunci · Ekspresi Hidup Menggemaskan)',
      recommendedAiToolId: 'anthropomorphic-streetwear-pet',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Karakter Hewan (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact pet species, breed, coat markings, and eye color from the uploaded pet photo with lively, adorable, expressive pet vlog reactions.',
      actingOverrideEn:
        'EXPRESSIVE PET ACTING RULE: Lock 100% exact breed, coat pattern, and eye color from IMAGE_A while varying natural, adorable animal expressions and head tilts across panels (curious tilt, playful paw selfie, vocalizing meowing/barking naturally—no creepy human teeth).',
      wardrobeRuleEn: 'Keep exact natural coat and collar/accessory from IMAGE_A.',
      isolationGuardrailEn: 'CATEGORY ISOLATION: Safe, joyful pet storytelling—zero animal distress.',
    };
  }

  // 11. HOW-TO TUTORIALS (11 categories) & SATISFYING RESTORATION
  if (HOW_TO_PRESENTER_CATEGORY_IDS.has(id) || id.startsWith('howto-')) {
    return {
      categoryId: id,
      roleSummaryId: 'Instruktur / Praktisi Tutorial (Wajah & Tangan Terkunci · Fokus Bekerja & Menjelaskan)',
      recommendedAiToolId: 'cinematic-selfie-identity-lock',
      recommendedAiToolLabelId: 'Pre-Render Pose Instruktur Praktis (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact presenter facial identity and skin tone from the uploaded photo in natural hands-on workshop/kitchen/studio instructor action, focused gaze on the craft/ingredients, speaking clearly without stiff studio posing.',
      actingOverrideEn:
        'HANDS-ON INSTRUCTOR ACTING OVERRIDE: Preserve exact presenter identity and hands from IMAGE_A, replacing posed studio smiles with authentic skilled-practitioner body language: eyes focused on the tool/ingredient/workpiece during action panels, natural mid-speech explanation in opener/reveal panels, accurate hand-tool physics.',
      wardrobeRuleEn:
        'Practical domain-appropriate attire (apron for cooking, work gloves for restoration/repair, outdoor jacket for survival/camping) consistent across all 8 panels.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Pure step-by-step practical skill/restoration—zero fictional drama, zero historical fantasy, zero commercial sales CTAs.',
    };
  }

  // 12. WHAT-IF & EDUCATIONAL FACTS
  if (THOUGHT_EXPERIMENT_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      roleSummaryId: 'Host Sains / Pengamat Simulasi di TKP (Wajah Terkunci · Ekspresi Antusias Menjelaskan)',
      recommendedAiToolId: 'cinematic-selfie-identity-lock',
      recommendedAiToolLabelId: 'Pre-Render Host Sains On-Location (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact presenter identity from the uploaded photo as an engaging on-scene science explainer pointing at a real-world phenomenon with curious, articulate mid-speech expressions.',
      actingOverrideEn:
        'ON-SCENE SCIENCE PRESENTER ACTING OVERRIDE: Preserve exact facial identity from IMAGE_A, depicting the subject actively observing, pointing toward, and explaining the physical/scientific simulation mid-speech with genuine curiosity and astonishment—never a static studio portrait.',
      wardrobeRuleEn: 'Clean smart-casual presenter attire naturally lit by the simulation environment.',
      isolationGuardrailEn:
        'CATEGORY ISOLATION: Fact-based scientific/causal explainer—zero teen romance drama, zero commercial ads.',
    };
  }

  // 13. FOOD IMAGINATION, SCENIC AESTHETIC
  if (id === 'food-imagination') {
    return {
      categoryId: id,
      roleSummaryId: 'Food Vlogger / Penjelajah Kuliner (Wajah Terkunci · Reaksi Mencicipi & Aroma Menggugah)',
      recommendedAiToolId: 'cinematic-selfie-identity-lock',
      recommendedAiToolLabelId: 'Pre-Render Ekspresi Food Vlogger (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve exact facial identity from the uploaded person enjoying steaming artisanal food with authentic culinary expressions: inhaling warm aroma, taking a crisp bite, delighted candid reaction.',
      actingOverrideEn:
        'CULINARY VLOGGER ACTING OVERRIDE: Preserve exact facial identity from IMAGE_A while depicting authentic sensory food reactions—inhaling warm steam, mid-bite anticipation, speaking enthusiastically about flavor—never a frozen catalog stare.',
      wardrobeRuleEn: 'Clean casual food-explorer attire illuminated by warm appetizing backlight.',
      isolationGuardrailEn: 'CATEGORY ISOLATION: Pure culinary cinema/mukbang—zero non-food drama.',
    };
  }

  if (id === 'scenic-aesthetic') {
    return {
      categoryId: id,
      roleSummaryId: 'Referensi Lokasi & Atmosfer Sinematik Tenang',
      recommendedAiToolId: 'rainy-window-cinematic-photography',
      recommendedAiToolLabelId: 'Pre-Render Mood Lokasi Estetik (AI Image Tool)',
      recommendedAiToolBrief:
        'Preserve the architectural and natural scenery mood of the uploaded image in calm golden/blue-hour cinematic atmosphere.',
      actingOverrideEn:
        'SCENIC CALM IMMERSION RULE: Lock architectural, natural, and lighting atmosphere from IMAGE_A across all 8 calm visual frames.',
      wardrobeRuleEn: 'Subtle, peaceful silhouette or calm contemplative presence if a figure appears.',
      isolationGuardrailEn: 'CATEGORY ISOLATION: Pure calm scenic comfort loop—zero loud chaos or commercial text.',
    };
  }

  return {
    categoryId: id,
    roleSummaryId: 'Pemeran Utama Cerita (Identitas Wajah Terkunci · Ekspresi Dialog & Gerak Natural)',
    recommendedAiToolId: 'multi-expression-portrait-grid',
    recommendedAiToolLabelId: 'Pre-Render Lembar Ekspresi Karakter (AI Image Tool)',
    recommendedAiToolBrief:
      'Preserve exact facial identity from the uploaded person across natural candid story expressions: speaking mid-sentence, focused effort, surprised turning point, genuine relief.',
    actingOverrideEn:
      'NATURAL STORY ACTING OVERRIDE: Preserve exact facial identity from IMAGE_A, discarding any static studio smile in favor of candid per-panel expressions, mid-speech lip movement, and natural eye-lines.',
    wardrobeRuleEn: 'Consistent story-appropriate attire across all 8 panels.',
    isolationGuardrailEn: 'CATEGORY ISOLATION: Stay 100% faithful to this category’s narrative tone without mixing external schemas.',
  };
}

function resolveCoStarSlotConfig(categoryId = '', isCommercial = false) {
  const id = normalizeCategoryId(categoryId);
  if (isCommercial || !EPISODIC_CAPABLE_CATEGORY_IDS.has(id)) {
    return {
      supportsCoStarUpload: false,
      coStarSlotLabel: '',
    };
  }
  if (id === 'microdrama' || id === 'comedy-meme') {
    return {
      supportsCoStarUpload: true,
      coStarSlotLabel: 'Foto Wajah Lawan Main / Antagonis (CHARACTER_2 — Opsional)',
    };
  }
  if (id === 'animal-pet') {
    return {
      supportsCoStarUpload: true,
      coStarSlotLabel: 'Foto Hewan / Karakter Pendamping Ke-2 (CHARACTER_2 — Opsional)',
    };
  }
  if (id === 'stickman') {
    return {
      supportsCoStarUpload: true,
      coStarSlotLabel: 'Foto Ciri Khas Stickman Ke-2 / Lawan Bicara (CHARACTER_2 — Opsional)',
    };
  }
  if (id === 'kids-animation') {
    return {
      supportsCoStarUpload: true,
      coStarSlotLabel: 'Foto Karakter Animasi 3D Ke-2 / Sahabat (CHARACTER_2 — Opsional)',
    };
  }
  return {
    supportsCoStarUpload: true,
    coStarSlotLabel: 'Foto Wajah Lawan Main / Karakter Ke-2 (CHARACTER_2 — Opsional)',
  };
}

/**
 * Determine upload slots, lock modes, and labels for ANY of the 24 categories.
 * @param {string} categoryId
 * @param {string} [storyboardType] - Optional explicit 'ad' | 'clip'
 */
export function getCategoryMediaRule(categoryId = '', storyboardType = '') {
  const id = normalizeCategoryId(categoryId);
  const isCommercial =
    COMMERCIAL_CATEGORY_IDS.has(id) ||
    (COMMERCIAL_CATEGORY_IDS.has(id) && String(storyboardType || '').toLowerCase() === 'ad') ||
    (String(storyboardType || '').toLowerCase() === 'ad' && COMMERCIAL_CATEGORY_IDS.has(id));
  const coStarCfg = resolveCoStarSlotConfig(id, isCommercial);

  if (isCommercial) {
    return {
      categoryId: id,
      mediaMode: 'commercial_ad',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: true,
      allowProductCta: true,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Referensi Visual Produk & Model (Opsional)',
      modelSlotLabel: 'Foto Model / Presenter (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Produk / Kemasan / Outfit (IMAGE_B — Opsional)',
      helperText:
        'Mode Iklan Produk: AI Vision mengunci identitas wajah & outfit model (IMAGE_A) serta detail presisi produk, logo, label, dan warna kemasan (IMAGE_B) di seluruh 9 panel storyboard.',
    };
  }

  if (id === 'animal-pet') {
    return {
      categoryId: id,
      mediaMode: 'pet_subject',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi + Karakter Hewan (Opsional)',
      modelSlotLabel: 'Foto Kucing / Anjing / Hewan Asli (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Latar / Mainan / Objek Hewan (IMAGE_B — Opsional)',
      helperText:
        'Mode Hewan Peliharaan: AI Vision mengunci ras, corak bulu, warna mata & aksesoris hewan (IMAGE_A) serta detail objek/latar pendamping (IMAGE_B) di seluruh 8 panel storyboard.',
    };
  }

  if (id === 'scenic-aesthetic') {
    return {
      categoryId: id,
      mediaMode: 'location_scene',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi Lokasi + Model/Subjek (Opsional)',
      modelSlotLabel: 'Foto Lokasi / Arsitektur / Alam Utama (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Elemen / Objek Latar (IMAGE_B — Opsional)',
      helperText:
        'Mode Sinematik Lokasi: AI Vision mengekstrak arsitektur, vegetasi, pencahayaan, dan palet warna lokasi (IMAGE_A & IMAGE_B) menjadi latar konsisten di seluruh 8 panel storyboard.',
    };
  }

  if (id === 'stickman') {
    return {
      categoryId: id,
      mediaMode: 'stickman_traits',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi + Ciri Khas Stickman (Opsional)',
      modelSlotLabel: 'Foto Ciri Khas / Aksesoris Tokoh (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Objek / Latar Cerita (IMAGE_B — Opsional)',
      helperText:
        'Mode Stickman: AI Vision mengekstrak aksesoris ikonik dari foto (kacamata, topi, siluet rambut/hijab) dan objek referensi tanpa merusak gaya minimalis 2D.',
    };
  }

  const isHowTo = HOW_TO_PRESENTER_CATEGORY_IDS.has(id) || id.startsWith('howto-');
  if (isHowTo) {
    return {
      categoryId: id,
      mediaMode: 'presenter_hands',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi Objek + Host/Model Tutorial (Opsional)',
      modelSlotLabel: 'Foto Host / Presenter / Tangan (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Objek / Bahan / Alat Tutorial (IMAGE_B — Opsional)',
      helperText:
        'Mode Tutorial & Restorasi (Non-Iklan): Foto IMAGE_A mengunci wajah/tangan/pakaian instruktur dan IMAGE_B mengunci bentuk fisik objek/bahan tutorial di semua 8 panel.',
    };
  }

  if (ERA_TRANSFORM_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'era_transform_character',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: id !== 'time-travel',
      defaultLockMode: 'face_only_adaptive',
      uploadTitle: 'Upload Foto Referensi + Model Lintas Era & Transformasi (Opsional)',
      modelSlotLabel: 'Foto Wajah & Karakter Model (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Latar / Artefak / Era (IMAGE_B — Opsional)',
      helperText:
        'Mode Lintas Era / Transformasi: AI Vision mengunci identitas wajah model (IMAGE_A) dengan ekspresi berdialog natural serta referensi latar/artefak (IMAGE_B).',
    };
  }

  if (KIDS_STYLIZED_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'kids_stylized_character',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi + Karakter Animasi 3D (Opsional)',
      modelSlotLabel: 'Foto Subjek Karakter Animasi 3D (IMAGE_A — Menggantikan Tokoh Default)',
      productSlotLabel: 'Foto Referensi Mainan / Properti Cerita (IMAGE_B — Opsional)',
      helperText:
        'Mode Animasi Anak: Subjek foto (IMAGE_A) diubah menjadi tokoh utama animasi 3D konsisten di seluruh 8 panel beserta objek referensi (IMAGE_B).',
    };
  }

  if (THOUGHT_EXPERIMENT_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'presenter_or_subject',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      ...coStarCfg,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi + Host Sains / Subjek (Opsional)',
      modelSlotLabel: 'Foto Presenter / Subjek Eksperimen (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Referensi Objek / Fenomena Ilmiah (IMAGE_B — Opsional)',
      helperText:
        'Mode Sains & Eksperimen: Foto IMAGE_A dihadirkan sebagai Presenter/Subjek pengamat beserta referensi objek/fenomena (IMAGE_B) di seluruh 8 panel.',
    };
  }

  const supportsObjectSlot = CREATIVE_OBJECT_STORY_CATEGORY_IDS.has(id);

  return {
    categoryId: id,
    mediaMode: 'character_reference',
    supportsUpload: true,
    supportsProductUpload: true,
    supportsModelUpload: true,
    ...coStarCfg,
    usesOutfit3QuarterView: false,
    allowProductCta: false,
    supportsLockModeToggle: true,
    defaultLockMode: id === 'microdrama' ? 'face_only_adaptive' : 'face_and_outfit',
    uploadTitle: supportsObjectSlot
      ? 'Upload Foto Referensi Objek + Karakter Visual Kreatif (Opsional)'
      : 'Upload Foto Referensi + Model / Karakter Cerita (Opsional)',
    modelSlotLabel: 'Foto Karakter / Pemeran Utama (IMAGE_A — Opsional)',
    productSlotLabel: supportsObjectSlot
      ? 'Foto Objek / Makanan Utama (IMAGE_B — Opsional)'
      : 'Foto Referensi Latar / Properti Cerita (IMAGE_B — Opsional)',
    helperText:
      'Mode Cerita Sinematik (Non-Iklan): Mengunci identitas wajah & pakaian model (IMAGE_A) dengan ekspresi dialog natural serta referensi latar/properti (IMAGE_B) di seluruh 8 panel.',
  };
}

/**
 * Build Character/Anchor Lock directive for non-commercial categories (MCP + Backend shared).
 */
export function buildCharacterAnchorDirective({
  categoryId = '',
  modelDescription = '',
  imageARef = '',
  imageCoStarRef = '',
  imageBRef = '',
  visionNotes = '',
  characters = '',
  referenceLockMode,
} = {}) {
  const rule = getCategoryMediaRule(categoryId);
  if (rule.mediaMode === 'commercial_ad') {
    return {
      directiveText: '',
      anchorHint: '',
      ingredientsReferences: [],
    };
  }

  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const combined = [modelDescription, imageARef, imageCoStarRef, imageBRef, visionNotes, characters]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join(' | ');

  if (!combined) {
    return {
      directiveText: '',
      anchorHint: '',
      ingredientsReferences: [],
    };
  }

  let roleLabel = 'STORY CHARACTER / MODEL ANCHOR REFERENCE (IMAGE_A)';
  let modeSpecificRule =
    lockMode === 'face_only_adaptive'
      ? '1. IDENTITY FACE LOCK + ADAPTIVE ERA/STORY WARDROBE: Lock 100% exact gender, approximate age, ethnicity/skin tone, facial bone structure, eye shape, hairstyle/hijab, and signature facial accessories (e.g. glasses/beard) from IMAGE_A across ALL panels, while adapting clothing/costume naturally to fit the historical era, transformation stage, or fantasy world in each beat.'
      : '1. FULL FACE + WARDROBE CONTINUITY LOCK: Keep exact gender, age, facial features, skin tone, hairstyle/hijab, AND exact outfit/colors/accessories from IMAGE_A 100% consistent across anchor_description, Character Bible, all storyboard panels, and consistency_lock.';

  if (rule.mediaMode === 'presenter_hands') {
    roleLabel = 'HOST / PRESENTER / HANDS & TUTORIAL OBJECT REFERENCE (IMAGE_A / IMAGE_B)';
  } else if (rule.mediaMode === 'pet_subject') {
    roleLabel = 'ANIMAL / PET PROTAGONIST VISUAL LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. EXACT ANIMAL BREED & COAT LOCK: Transcribe the exact animal species, breed, fur/feather color & markings, eye color, ear/tail shape, body size, and collar/accessories from IMAGE_A into characters[0] and lock across all 8 panels.';
  } else if (rule.mediaMode === 'location_scene') {
    roleLabel = 'SCENIC LOCATION & ARCHITECTURE VISUAL LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. EXACT LOCATION & ATMOSPHERE LOCK: Transcribe the exact landscape, architectural structures, foliage, water/sky features, lighting direction, and color palette from IMAGE_A into worldBible, global_consistency.environment, and every panel.';
  } else if (rule.mediaMode === 'stickman_traits') {
    roleLabel = 'STICKMAN SIGNATURE ACCESSORY & TRAIT LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. STICKMAN TRAIT EXTRACTION: Keep pure minimalist 2D stickman anatomy with unique character IDs (CHAR_A, CHAR_B), while extracting 1-2 recognizable signature traits from IMAGE_A / IMAGE_B / co-star photos (e.g. glasses, cap/hat/hijab silhouette, spiky/curly hair silhouette, or accent-colored tie/jacket/item) consistently across all panels (never photorealistic skin or faces).';
  } else if (rule.mediaMode === 'kids_stylized_character') {
    roleLabel = 'STYLIZED 3D ANIMATED PROTAGONIST FROM PHOTO (IMAGE_A — OVERRIDES DEFAULT ANIMALS)';
    modeSpecificRule =
      lockMode === 'face_only_adaptive'
        ? '1. STYLIZED 3D CHARACTER OVERRIDE (FACE LOCK + STORY OUTFIT): Transform the exact subject in IMAGE_A (person, child, or pet) into an adorable 3D animated protagonist preserving recognizable face, hair/fur, skin tone, and features. DO NOT use default Baby Elephant & Baby Duck unless IMAGE_A depicts them.'
        : '1. STYLIZED 3D CHARACTER OVERRIDE (FULL LOCK): Transform the exact subject in IMAGE_A (person, child, or pet) into an adorable 3D animated protagonist preserving recognizable face, hair/fur, skin tone, AND exact outfit colors/style across all 8 panels. DO NOT use default Baby Elephant & Baby Duck unless IMAGE_A depicts them.';
  } else if (rule.mediaMode === 'presenter_or_subject') {
    roleLabel = 'VISUAL SCIENCE HOST / SIMULATION SUBJECT LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. ON-SCREEN HOST / SIMULATION SUBJECT OVERRIDE: Feature the exact person/subject from IMAGE_A on-screen across the 8 panels as the visual science presenter or real-world observer experiencing/demonstrating the cause-and-effect phenomenon (while keeping objective scientific/factual storytelling).';
  }

  const directiveText = [
    `NON-COMMERCIAL CHARACTER ANCHOR LOCK (${roleLabel}):`,
    `Reference Details: ${combined}`,
    modeSpecificRule,
    '2. PRIORITY #1 VISUAL OVERRIDE: Whenever the attached photo IMAGE_A differs in gender, age, appearance, or species from generic placeholder text in the story premise, ALWAYS override the character appearance to match IMAGE_A!',
    '3. STRICT NON-COMMERCIAL RULE: Do NOT generate OUTFIT 3 QUARTER VIEW, do NOT insert commercial product packaging/brand logos, and do NOT include sales CTAs.',
    imageCoStarRef
      ? '4. SECONDARY CHARACTER / CO-STAR FACE LOCK (IMAGE_COSTAR / REF_CHARACTER_02): Lock the exact facial identity, gender, age, hair/hijab, and distinct styling of the second attached character photo into characters[1], keeping Character 1 and Character 2 100% anatomically distinct without merging or swapping faces!'
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const refs = [
    {
      id: 'REF_CHARACTER_01 (IMAGE_A)',
      description: combined,
      used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    },
    ...(imageCoStarRef
      ? [
          {
            id: 'REF_CHARACTER_02 (IMAGE_COSTAR)',
            description: String(imageCoStarRef).trim(),
            used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          },
        ]
      : []),
  ];

  return {
    directiveText,
    anchorHint: combined,
    ingredientsReferences: refs,
  };
}

/**
 * Multimodal directive injected into `generate_ideas` when user already attached IMAGE_A / IMAGE_B.
 */
export function buildVisionIdeasDirective({
  categoryId = '',
  hasModelImg = false,
  hasCoStarImg = false,
  hasProductImg = false,
  referenceLockMode,
} = {}) {
  if (!hasModelImg && !hasCoStarImg && !hasProductImg) return '';
  const rule = getCategoryMediaRule(categoryId);
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const actingSpec = getCategoryModelActingSpec(categoryId, { referenceLockMode: lockMode });

  const lines = [
    '=== ATTACHED VISUAL REFERENCE GROUNDING FOR IDEA GENERATION (MANDATORY) ===',
    `- STRICT CATEGORY ISOLATION (${categoryId || 'general'}): ${actingSpec.isolationGuardrailEn}`,
  ];

  if (hasModelImg) {
    if (rule.mediaMode === 'pet_subject') {
      lines.push(
        '- IMAGE_A (Uploaded Pet/Animal Photo): Inspect the attached animal photo and make this EXACT animal (species, breed, coat color, vibe) the star protagonist of every generated idea!'
      );
    } else if (rule.mediaMode === 'location_scene') {
      lines.push(
        '- IMAGE_A (Uploaded Location Photo): Inspect the attached location/scenery photo and set every generated cinematic idea inside this EXACT environment, architecture, and mood!'
      );
    } else if (rule.mediaMode === 'stickman_traits') {
      lines.push(
        '- IMAGE_A (Uploaded Trait Reference): Design stickman comedy/story ideas where the main stickman carries the recognizable signature accessory/style seen in IMAGE_A.'
      );
    } else if (rule.mediaMode === 'kids_stylized_character') {
      lines.push(
        '- IMAGE_A (Uploaded Character Reference): Make the stylized 3D animated version of the subject in IMAGE_A (child/person/pet) the main hero of every story idea (OVERRIDING default Baby Elephant & Baby Duck).'
      );
    } else if (rule.mediaMode === 'presenter_or_subject') {
      lines.push(
        '- IMAGE_A (Uploaded Host/Subject Photo): Frame each scientific/factual thought-experiment idea so the person/subject in IMAGE_A appears as the visual presenter or on-screen observer witnessing the phenomenon.'
      );
    } else {
      lines.push(
        `- IMAGE_A (Uploaded Model/Protagonist Photo): Inspect the attached photo carefully (gender, approximate age, hairstyle/hijab, glasses, vibe, ${lockMode === 'face_only_adaptive' ? 'face identity with era/story-adaptive wardrobe' : 'exact outfit & look'}). EVERY generated idea MUST feature a main character whose gender, age, and identity match IMAGE_A — NEVER invent a conflicting protagonist (e.g. never write an old man if IMAGE_A is a young woman)!`
      );
    }
  }

  if (hasCoStarImg && rule.mediaMode !== 'commercial_ad') {
    lines.push(
      `- IMAGE_COSTAR (Uploaded 2nd Character / Co-Star / Antagonist Photo — REF_CHARACTER_02): Inspect the attached second character photo carefully (gender/species, approximate age, hairstyle/hijab, vibe, ${lockMode === 'face_only_adaptive' ? 'facial identity with story-adaptive wardrobe' : 'exact outfit & look'}) and make this EXACT second subject the Co-Star, Antagonist, or Scene Partner interacting directly with the Protagonist in every generated idea!`
    );
  }

  if (hasProductImg) {
    lines.push(
      rule.mediaMode === 'commercial_ad'
        ? String(categoryId || '').trim().toLowerCase() === 'affiliate-marketing'
          ? '- IMAGE_B (Uploaded Product Photo): Inspect EVERY real visual detail in IMAGE_B (garment cut/silhouette, fabric drape, lace/embroidery motifs, button placement, collar/cuff details, OR bottle/packaging shape, OCR brand label, true natural colors). Ground every affiliate visual in these real visible product details; write the spoken selling points from the user-provided factual description first, supplemented only by visible facts, in everyday natural Bahasa Indonesia (NEVER translate colors literally like "mauve berdebu" — use natural terms like "pink keunguan lembut", "rose kalem", "sage lembut") with ZERO fictional story settings.'
          : '- IMAGE_B (Uploaded Product Photo): Inspect the exact product, brand text, category, and packaging in IMAGE_B and center every commercial/affiliate idea on this exact product.'
        : '- IMAGE_B (Uploaded Tutorial/Story Object Photo): Inspect the exact object/ingredient/item in IMAGE_B and center every tutorial/restoration/creative idea around this exact item.'
    );
  }

  return lines.join('\n');
}

/**
 * Multimodal directive injected into `develop_story` when user attached IMAGE_A / IMAGE_B.
 */
export function buildVisionStoryDirective({
  categoryId = '',
  subcategoryId = '',
  isAdOrAffiliate = false,
  hasModelImg = false,
  hasCoStarImg = false,
  hasProductImg = false,
  referenceLockMode,
} = {}) {
  if (!hasModelImg && !hasCoStarImg && !hasProductImg) return '';
  if (isAnimalHumanlike(categoryId, subcategoryId)) {
    return [
      'ANIMAL REFERENCE GROUNDING: ' + animalHumanlikeLock,
      hasModelImg && 'Inspect IMAGE_A directly and lock the exact species, breed, coat pattern, eye color, muzzle, ears, paws, tail, collar and accessories in the character anchor, every scene, Image JSON and Video JSON.',
      hasCoStarImg && 'Preserve the distinct identity and species of IMAGE_COSTAR; never merge or swap the two subjects.',
      hasProductImg && 'Use IMAGE_B only as the supplied safe prop or background reference.',
      'Retain the selected fictional action. Do not force human mouth shapes, portrait poses, spoken words or a human outfit.',
    ].filter(Boolean).join('\n');
  }
  const rule = getCategoryMediaRule(categoryId, isAdOrAffiliate ? 'ad' : 'clip');
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const actingSpec = getCategoryModelActingSpec(categoryId, { referenceLockMode: lockMode });

  if (isAdOrAffiliate) {
    const isAffiliateDirect = String(categoryId || '').trim().toLowerCase() === 'affiliate-marketing';
    return [
      '=== AI VISION PRODUCT & MODEL GROUNDING (PRIORITY #1 OVERRIDE) ===',
      hasProductImg
        ? isAffiliateDirect
          ? '- IMAGE_B (Attached Product Photo — MANDATORY FULL VISUAL EXTRACTION): Inspect and transcribe EVERY concrete visual detail verbatim into characters[].englishAnchor, global_consistency.anchor_description, ingredients_references, and ALL panels: exact garment cut/silhouette (e.g. A-line gamis, cuff sleeves, tiered lace trim, front buttons, collar) OR packaging shape, brand/OCR text, logos, fabric texture, and exact dominant colors. Keep Bahasa Indonesia creator descriptions natural (strictly ban weird literal translations like "mauve berdebu"; write "ungu rose lembut" or "pink pastel kalem").'
          : '- IMAGE_B (Attached Product Photo): Visually inspect and transcribe exact brand name, packaging OCR text, logos, container shape, material, and dominant hex colors verbatim into global_consistency.anchor_description, ingredients_references, and every panel.'
        : null,
      hasModelImg
        ? `- IMAGE_A (Attached Model Photo): Visually inspect and transcribe exact gender, approximate age, skin tone, facial structure, hairstyle/hijab, and ${lockMode === 'face_only_adaptive' ? 'facial identity (allowing styling adaptation per scene)' : 'exact outfit, colors, and accessories'} into characters[0], global_consistency.anchor_description, consistency_lock, and ALL panels. If the text idea mentions a different gender/person, OVERRIDE it with IMAGE_A.`
        : null,
      hasModelImg ? `- ${actingSpec.actingOverrideEn}` : null,
      `- ${actingSpec.isolationGuardrailEn}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const baseDirective = buildCharacterAnchorDirective({
    categoryId,
    imageARef: hasModelImg ? 'Attached high-res photo IMAGE_A (inspect directly via AI Vision)' : '',
    imageCoStarRef: hasCoStarImg
      ? 'Attached high-res 2nd character/co-star photo IMAGE_COSTAR (inspect directly via AI Vision)'
      : '',
    imageBRef: hasProductImg ? 'Attached high-res object/material photo IMAGE_B (inspect directly via AI Vision)' : '',
    referenceLockMode: lockMode,
  });

  const extractionMandate = [
    '=== MANDATORY AI VISION EXTRACTION INTO STORYBOARD JSON ===',
    hasModelImg
      ? rule.mediaMode === 'location_scene'
        ? '- Inspect IMAGE_A and write a hyper-specific visual description of its architecture, terrain, flora, lighting, and color palette into worldBible.description, imagePromptJson.global_consistency.environment, imagePromptJson.global_consistency.anchor_description, videoPromptJson.consistency_lock, and ALL 8 panels.'
        : `- Inspect IMAGE_A directly and write a hyper-specific English visual description (exact gender/species, age, face shape, skin/coat tone, hair/hijab/fur details, glasses/accessories, and ${lockMode === 'face_only_adaptive' ? 'canonical facial identity + era-appropriate costume per beat' : 'exact clothing, fabric, and colors'}) into:`
      : null,
    hasModelImg && rule.mediaMode !== 'location_scene'
      ? '  1) characters[0].appearance, characters[0].clothing, and characters[0].consistencyAnchors\n  2) imagePromptJson.global_consistency.anchor_description (MUST start with "[IMAGE_A Subject Lock]" followed by the detailed visual traits from IMAGE_A)\n  3) imagePromptJson.ingredients_references[0].description\n  4) EVERY scene\'s imagePrompt & videoPrompt AND EVERY imagePromptJson.panels[1..8].description\n  5) videoPromptJson.consistency_lock (exact match with anchor_description).'
      : null,
    hasCoStarImg && rule.mediaMode !== 'location_scene'
      ? `- Inspect IMAGE_COSTAR (2nd Character / Co-Star / Antagonist — REF_CHARACTER_02) directly and write a hyper-specific English visual description (exact gender/species, age, face shape, skin/coat tone, hair/hijab/fur details, and ${lockMode === 'face_only_adaptive' ? 'canonical facial identity + story-appropriate attire' : 'exact clothing, fabric, and colors'}) into:\n  1) characters[1].appearance, characters[1].clothing, characters[1].consistencyAnchors, and characters[1].englishAnchor (MUST start with "[IMAGE_COSTAR Co-Star Lock]")\n  2) imagePromptJson.ingredients_references (as REF_CHARACTER_02)\n  3) EVERY two-shot / shot-reverse-shot panel where Character 2 appears.\n  - ANTI-FACE-MERGE GUARDRAIL: Keep Character 1 (IMAGE_A) and Character 2 (IMAGE_COSTAR) 100% anatomically distinct—NEVER swap, blend, or merge their facial identities!`
      : null,
    hasProductImg
      ? '- Inspect IMAGE_B directly and lock the exact physical object/tool/ingredient shape, material, color, and texture across key_object, panels[1..8].description, and scenes[1..8].props (strictly non-commercial, zero ad CTAs).'
      : null,
    hasModelImg
      ? `- DYNAMIC PER-PANEL ACTING & DIALOGUE EXPRESSION (CRITICAL): ${actingSpec.actingOverrideEn}\n- WARDROBE & ENVIRONMENT INTEGRATION: ${actingSpec.wardrobeRuleEn}\n- In every scene's "englishAction" and "englishReaction", explicitly describe the protagonist's live facial expression, parted-lip speech articulation when speaking, and exact eye-line target (looking at the local speaker or focal object—NEVER copying a frozen studio smile from IMAGE_A!).`
      : null,
    `- ${actingSpec.isolationGuardrailEn}`,
  ]
    .filter(Boolean)
    .join('\n');

  return [baseDirective.directiveText, extractionMandate].filter(Boolean).join('\n\n');
}

/**
 * Deterministic post-processor on the generated storyboard package to guarantee
 * `ingredients_references`, `anchor_description`, `panels[].description`, and `consistency_lock`
 * stay 100% synchronized with uploaded IMAGE_A / IMAGE_B references.
 */
export function synchronizeReferenceLocksOnPackage(
  parsedPkg,
  {
    hasModelImg = false,
    hasCoStarImg = false,
    hasProductImg = false,
    categoryId = '',
    referenceLockMode,
  } = {}
) {
  if (!parsedPkg || typeof parsedPkg !== 'object') return parsedPkg;
  if (!hasModelImg && !hasCoStarImg && !hasProductImg) return parsedPkg;

  const rule = getCategoryMediaRule(categoryId);
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const imgJson = parsedPkg.imagePromptJson;
  const vidJson = parsedPkg.videoPromptJson;
  if (!imgJson || typeof imgJson !== 'object') return parsedPkg;

  const rawChars = Array.isArray(parsedPkg.characters) ? parsedPkg.characters : [];
  const primaryChar = rawChars[0] || parsedPkg.character || null;
  const secondaryChar = rawChars[1] || null;

  const coStarDerivedAnchor =
    hasCoStarImg && secondaryChar
      ? [
          '[IMAGE_COSTAR Co-Star Lock]',
          secondaryChar.name ? `${secondaryChar.name}:` : 'Character 2:',
          secondaryChar.englishAnchor
            ? String(secondaryChar.englishAnchor).replace(/^\[IMAGE_COSTAR[^\]]*\]\s*/i, '')
            : [
                secondaryChar.appearance || '',
                secondaryChar.clothing
                  ? lockMode === 'face_only_adaptive'
                    ? `(Story Adaptive Attire: ${secondaryChar.clothing})`
                    : `Wearing: ${secondaryChar.clothing}.`
                  : '',
              ]
                .filter(Boolean)
                .join(' '),
        ]
          .filter(Boolean)
          .join(' ')
          .trim()
      : hasCoStarImg
      ? '[IMAGE_COSTAR Co-Star Lock] Secondary lead / scene partner with distinct locked facial identity from uploaded Character 2 photo.'
      : '';

  // Build fallback anchor from CharacterBible if LLM left anchor_description generic
  const charDerivedAnchor = primaryChar
    ? [
        primaryChar.name ? `${primaryChar.name}:` : '',
        primaryChar.appearance || '',
        primaryChar.clothing
          ? lockMode === 'face_only_adaptive'
            ? `(Era/Story Adaptive Attire: ${primaryChar.clothing})`
            : `Wearing: ${primaryChar.clothing}.`
          : '',
        Array.isArray(primaryChar.consistencyAnchors) && primaryChar.consistencyAnchors.length > 0
          ? `Key traits: ${primaryChar.consistencyAnchors.join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' ')
        .trim()
    : '';

  const existingAnchor = String(imgJson.global_consistency?.anchor_description || '').trim();
  const baseAnchor = existingAnchor.length >= 20 ? existingAnchor : charDerivedAnchor || existingAnchor;
  const refPrefix = hasModelImg
    ? rule.mediaMode === 'location_scene'
      ? '[IMAGE_A Location Lock] '
      : lockMode === 'face_only_adaptive'
      ? '[IMAGE_A Face Identity Lock — Adaptive Era/Story Attire] '
      : '[IMAGE_A Full Subject & Outfit Lock] '
    : '';

  const primaryLockedAnchor =
    baseAnchor && !baseAnchor.includes('IMAGE_A') && hasModelImg
      ? `${refPrefix}${baseAnchor}`
      : baseAnchor;
  const finalAnchor =
    hasCoStarImg && coStarDerivedAnchor && !primaryLockedAnchor.includes('IMAGE_COSTAR')
      ? [primaryLockedAnchor, coStarDerivedAnchor].filter(Boolean).join(' AND ')
      : primaryLockedAnchor;

  imgJson.global_consistency = {
    ...(imgJson.global_consistency || {}),
    anchor_description: finalAnchor,
  };

  const panelCount = Array.isArray(imgJson.panels) ? imgJson.panels.length : 8;
  const panelNums = Array.from({ length: panelCount }, (_, i) => i + 1);

  // Synchronize ingredients_references
  const nextRefs = [];
  if (hasModelImg) {
    nextRefs.push({
      id: 'REF_CHARACTER_01',
      source_image: 'IMAGE_A (Uploaded Visual Reference)',
      description: finalAnchor || 'Uploaded primary subject reference photo (IMAGE_A)',
      used_in_panels: panelNums,
    });
  } else if (Array.isArray(imgJson.ingredients_references) && imgJson.ingredients_references[0]) {
    nextRefs.push(imgJson.ingredients_references[0]);
  } else {
    nextRefs.push({
      id: 'REF_CHARACTER_01',
      description: finalAnchor || 'Canonical protagonist reference',
      used_in_panels: panelNums,
    });
  }

  if (hasCoStarImg && rule.mediaMode !== 'commercial_ad') {
    nextRefs.push({
      id: 'REF_CHARACTER_02',
      source_image: 'IMAGE_COSTAR (Uploaded 2nd Character / Co-Star Reference)',
      description:
        coStarDerivedAnchor ||
        'Uploaded secondary character / co-star facial identity reference photo (IMAGE_COSTAR)',
      used_in_panels: panelNums,
    });
  }

  if (hasProductImg) {
    const existingSecond =
      Array.isArray(imgJson.ingredients_references) && imgJson.ingredients_references[1]
        ? imgJson.ingredients_references[1].description
        : '';
    nextRefs.push({
      id: rule.mediaMode === 'commercial_ad' ? 'REF_PRODUCT_02' : 'REF_OBJECT_02',
      source_image: 'IMAGE_B (Uploaded Product/Object Reference)',
      description:
        existingSecond ||
        (rule.mediaMode === 'commercial_ad'
          ? 'Exact uploaded product packaging, brand logo, and colorway from IMAGE_B'
          : 'Exact uploaded tutorial/story object and material from IMAGE_B'),
      used_in_panels: panelNums,
    });
  }

  imgJson.ingredients_references = nextRefs;

  // Guarantee every panel carries the locked subject reference if missing
  if (Array.isArray(imgJson.panels) && finalAnchor) {
    imgJson.panels = imgJson.panels.map((p) => {
      const desc = String(p?.description || '');
      if (hasModelImg && !desc.includes('IMAGE_A') && !desc.includes(existingAnchor.slice(0, 24))) {
        return {
          ...p,
          description: `${desc.trim()} Subject Continuity: ${finalAnchor}`.trim(),
        };
      }
      return p;
    });
  }

  if (vidJson && typeof vidJson === 'object') {
    vidJson.consistency_lock = finalAnchor;
    vidJson.ingredients_references = nextRefs.map((r) => r.id);
  }

  return parsedPkg;
}
