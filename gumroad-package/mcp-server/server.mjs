#!/usr/bin/env node
/**
 * FlowStoryboard-Pro Local MCP Server (Standalone / Zero-Auth Edition)
 * Transport: stdio (JSON-RPC 2.0, MCP protocol 2024-11-05 / 2025-03-26)
 * Dependencies: None (pure Node.js >= 18)
 * Auth required: None (100% local, offline-ready, one-time purchase)
 */

import readline from 'node:readline';

const SERVER_INFO = {
  name: 'flowstoryboard-pro-local',
  version: '2.2.0',
};

const CATEGORIES = [
  { id: 'time-travel', group: 'Visual & Cinematic', name: 'Time Travel POV', defaultVoiceover: 'NONE', beatFocus: 'First-person portal transition into a historical or futuristic era' },
  { id: 'stickman', group: 'Visual & Cinematic', name: 'Stickman Minimalist Animation', defaultVoiceover: 'NONE', beatFocus: 'High-contrast 2D stick-figure escalation and visual punchline' },
  { id: 'pov-experience', group: 'Visual & Cinematic', name: 'First-Person POV Experience', defaultVoiceover: 'NONE', beatFocus: 'Immersive 16-24mm eye-level experience with hands in frame' },
  { id: 'relatable-animated', group: 'Visual & Cinematic', name: 'Relatable Animated', defaultVoiceover: 'EN', beatFocus: 'Everyday relatable dilemma with expressive animation and twist' },
  { id: 'microdrama', group: 'Visual & Cinematic', name: 'Cinematic Microdrama', defaultVoiceover: 'EN', beatFocus: 'In-medias-res emotional tension building to a cliffhanger' },
  { id: 'what-if', group: 'Visual & Cinematic', name: 'What-If Cause & Effect', defaultVoiceover: 'EN', beatFocus: 'Logical visual chain reaction from a striking premise' },
  { id: 'ai-transformation', group: 'Visual & Cinematic', name: 'AI Transformation (Before/After)', defaultVoiceover: 'NONE', beatFocus: 'Locked-off camera progressive metamorphosis from raw to refined' },
  { id: 'miniature-giant', group: 'Visual & Cinematic', name: 'Miniature & Giant Scale Contrast', defaultVoiceover: 'NONE', beatFocus: 'Macro tilt-shift mini worlds or towering colossal scale reveals' },
  { id: 'fantasy-mythology', group: 'Visual & Cinematic', name: 'Fantasy & Mythology Saga', defaultVoiceover: 'EN', beatFocus: 'Epic folklore or original myth condensed into 9 cinematic beats' },
  { id: 'satisfying-restoration', group: 'Visual & Cinematic', name: 'Satisfying Restoration ASMR', defaultVoiceover: 'NONE', beatFocus: 'Macro tactile cleaning/repair steps with crisp ASMR sound design' },
  { id: 'scenic-aesthetic', group: 'Visual & Cinematic', name: 'Scenic Aesthetic Visual Poetry', defaultVoiceover: 'NONE', beatFocus: 'Plotless atmospheric landscape light progression and loopable end' },
  { id: 'kids-animation', group: 'Storytelling & Education', name: 'Kids Learning Animation', defaultVoiceover: 'EN', beatFocus: 'Bright, safe mini-story teaching a simple positive lesson' },
  { id: 'educational-facts', group: 'Storytelling & Education', name: 'Educational Surprising Facts', defaultVoiceover: 'EN', beatFocus: 'Counter-intuitive verifiable fact -> mechanism -> crisp takeaway' },
  { id: 'mystery-horror', group: 'Storytelling & Education', name: 'Slow-Burn Mystery & Urban Legend', defaultVoiceover: 'EN', beatFocus: 'Atmospheric anomaly, mounting clues, and ambiguous ending' },
  { id: 'animal-pet', group: 'Storytelling & Education', name: 'Animal & Pet Perspective', defaultVoiceover: 'EN', beatFocus: 'Eye-level animal antics, scheme escalation, and sweet payoff' },
  { id: 'comedy-meme', group: 'Social & Commercial', name: 'Comedy & Original Meme Sketch', defaultVoiceover: 'EN', beatFocus: 'Rule-of-three setup, rapid escalation, and reaction punchline' },
  { id: 'social-relationship', group: 'Social & Commercial', name: 'Human Relationships & Slice of Life', defaultVoiceover: 'EN', beatFocus: 'Subtle emotional tension and honest human resolution' },
  { id: 'challenges-journey', group: 'Social & Commercial', name: '30-Day Progress & Challenge Journey', defaultVoiceover: 'EN', beatFocus: 'Day 1 vs Day N hook, daily grind montage, realistic milestone' },
  { id: 'food-imagination', group: 'Social & Commercial', name: 'Culinary Storytelling & Food Macro', defaultVoiceover: 'EN', beatFocus: 'Sensory sizzle hook, creative prep twist, hero plating bite' },
  { id: 'product-story', group: 'Social & Commercial', name: 'Brand & Product Story Ad', defaultVoiceover: 'EN', beatFocus: 'Human emotion hook -> organic reveal -> benefit -> brand end card' },
  { id: 'affiliate-marketing', group: 'Social & Commercial', name: 'UGC Affiliate Conversion Ad', defaultVoiceover: 'EN', beatFocus: 'Relatable pain-point hook -> instant demo -> social proof -> CTA' },
  { id: 'howto-cooking', group: 'How-To & Tutorials', name: 'How-To Cooking Hack', defaultVoiceover: 'EN', beatFocus: 'Finished dish hook -> ingredients -> 6 sequential prep steps -> tip' },
  { id: 'howto-diy', group: 'How-To & Tutorials', name: 'How-To DIY Craft', defaultVoiceover: 'EN', beatFocus: 'Working craft hook -> everyday materials -> assembly -> demo' },
  { id: 'howto-survival', group: 'How-To & Tutorials', name: 'How-To Outdoor Survival', defaultVoiceover: 'EN', beatFocus: 'Success payoff -> minimal gear -> safe step-by-step -> safety tip' },
  { id: 'howto-repair', group: 'How-To & Tutorials', name: 'How-To Surface & Item Repair', defaultVoiceover: 'EN', beatFocus: 'Before/after split -> tools -> prep/fix/finish -> maintenance tip' },
  { id: 'howto-home-hacks', group: 'How-To & Tutorials', name: 'How-To Home Organization Hacks', defaultVoiceover: 'EN', beatFocus: 'Instant neat payoff -> common clutter -> fast repeatable motion' },
  { id: 'howto-gardening', group: 'How-To & Tutorials', name: 'How-To Home Gardening', defaultVoiceover: 'EN', beatFocus: 'Thriving plant hook -> soil/cuttings -> care steps -> schedule tip' },
  { id: 'howto-outdoor', group: 'How-To & Tutorials', name: 'How-To Knots & Outdoor Gear', defaultVoiceover: 'EN', beatFocus: 'Load-test hook -> rope contrast -> step-by-step wraps -> safety test' },
  { id: 'howto-science', group: 'How-To & Tutorials', name: 'How-To Safe Home Science', defaultVoiceover: 'EN', beatFocus: 'Visual phenomenon hook -> household items -> reaction -> science fact' },
  { id: 'howto-art', group: 'How-To & Tutorials', name: 'How-To Drawing & Painting', defaultVoiceover: 'EN', beatFocus: 'Finished artwork hook -> sketch -> color block -> shading -> detail' },
  { id: 'howto-productivity', group: 'How-To & Tutorials', name: 'How-To Productivity Workflow', defaultVoiceover: 'EN', beatFocus: 'Focused desk contrast -> method steps -> realistic habit takeaway' },
];

const VISUAL_STYLES = {
  '01': { id: '01_cinematic_realistic', label: 'Ultra Photorealistic Cinematic', description: 'Dramatic 35mm film lighting, natural skin textures, shallow depth of field, authentic cinematic color.', negatives: ['no cartoon look', 'no illustration look', 'no plastic or over-smoothed skin', 'no CGI look', 'no oversaturated colors'] },
  '02': { id: '02_anime_ghibli', label: 'Studio Ghibli Anime', description: 'Warm pastel hand-painted anime aesthetic, rich environmental detail, soft nostalgic atmosphere.', negatives: ['no photorealism', 'no 3D render look', 'no glossy plastic shading', 'no neon lighting', 'no harsh digital gradients', 'no western comic style'] },
  '03': { id: '03_3d_animation', label: '3D Cartoon Animation', description: 'Feature-film 3D animation look with expressive characters, soft global illumination, clean surfaces.', negatives: ['no photorealism', 'no flat 2D look', 'no uncanny realistic skin', 'no anime shading', 'no gritty textures'] },
  '04': { id: '04_2d_cartoon', label: '2D Cartoon (Flat Colors, Bold Outlines)', description: 'Crisp bold ink outlines, vibrant flat solid fills, snappy graphic composition.', negatives: ['no 3D rendering', 'no photorealism', 'no soft gradient shading', 'no realistic textures', 'no inconsistent outline thickness'] },
  '05': { id: '05_modern_anime', label: 'Modern Anime (Shonen Style)', description: 'High-energy modern anime, sharp cel shading, dynamic action lines, high-contrast lighting.', negatives: ['no photorealism', 'no 3D render look', 'no western cartoon style', 'no off-model faces', 'no inconsistent line weight'] },
  '06': { id: '06_claymation', label: 'Stop-Motion / Claymation', description: 'Tactile plasticine clay textures, subtle handmade imperfections, miniature tabletop studio lighting.', negatives: ['no smooth CGI motion', 'no glossy digital shading', 'no photorealistic skin', 'no hand-drawn 2D look', 'no perfectly clean geometry'] },
  '07': { id: '07_3d_product_commercial', label: 'Glossy 3D Product Commercial', description: 'Luxury 3D commercial product studio render, crisp reflections, softbox highlights, clean minimalism.', negatives: ['no cartoon look', 'no cluttered background', 'no flat dull lighting', 'no dirty or scratched surfaces', 'no distorted product proportions'] },
  '08': { id: '08_vintage_35mm', label: 'Vintage Retro 35mm Film', description: 'Organic Kodak Portra 400 grain, warm analog 70s/80s palette, subtle halation and natural lens flare.', negatives: ['no clean digital sharpness', 'no modern HDR look', 'no oversaturated modern colors', 'no anachronistic modern props', 'no flat digital video look'] },
  '09': { id: '09_neon_music_video', label: 'Neon Stylized Music-Video Look', description: 'Vibrant magenta/cyan neon lighting, wet nighttime reflections, bold dramatic contrast.', negatives: ['no dull muted colors', 'no flat daylight look', 'no documentary realism', 'no washed-out neon', 'no unlit scenes'] },
  '10': { id: '10_documentary_realism', label: 'Documentary Realism', description: 'Authentic observational handheld look, natural unpolished lighting, grounded everyday realism.', negatives: ['no stylized color grading', 'no glamour lighting', 'no staged posing', 'no fantasy or neon elements', 'no overly polished look'] },
  '11': { id: '11_stickman', label: 'Stickman Minimalist Animation', description: 'Clean white or high-contrast stick-figure characters on solid background with expressive minimal doodles.', negatives: ['no photorealism', 'no 3D render', 'no complex anatomical humans', 'no cluttered photographic background'] },
  '12': { id: '12_stylized_pixar', label: 'Stylized Pixar / 3D Character', description: 'Appealing 3D CGI character design, expressive large eyes with natural catchlights, soft volumetric warmth.', negatives: ['no 2D comic art', 'no flat 2D illustration', 'no heavy black ink outlines', 'no live-action photo', 'no real human photorealism'] },
  '13': { id: '13_surreal_fantasy', label: 'Surreal / Fantasy Ethereal', description: 'Dreamy ethereal fantasy atmosphere, bioluminescent particles, soft pastel skyscapes.', negatives: ['no mundane office lighting', 'no flat documentary realism', 'no gritty street noise', 'no harsh corporate stock photo look'] },
  '14': { id: '14_minimalist_faceless', label: 'Minimalist Faceless Aesthetic', description: 'Sleek faceless silhouettes, muted earth-tone or monochrome palette, calm modern storytelling.', negatives: ['no hyper-detailed facial close-ups', 'no cluttered neon backgrounds', 'no slapstick cartoon look', 'no noisy colors'] },
  '15': { id: '15_ugc_handheld', label: 'UGC Smartphone Handheld', description: 'Authentic vertical smartphone look, natural window lighting, real skin texture, relatable TikTok/Reels energy.', negatives: ['no studio softbox lighting', 'no airbrushed skin', 'no cinematic color grading', 'no tripod perfection', 'no CGI look'] },
  '16': { id: '16_spiderverse_halftone', label: 'Spider-Verse 2.5D Comic Halftone', description: '2.5D animated comic aesthetic with Ben-Day halftone dots, expressive ink lines, subtle chromatic aberration.', negatives: ['no photorealism', 'no smooth gradients without halftone', 'no muted flat lighting', 'no generic 3D corporate look'] },
  '17': { id: '17_y2k_minidv', label: 'Y2K / MiniDV Camcorder Retro', description: 'Early-2000s MiniDV CCD highlight bloom, nostalgic nighttime camcorder texture.', negatives: ['no modern 4K razor sharpness', 'no HDR tone mapping', 'no clean studio lighting', 'no modern flat vector look'] },
  '18': { id: '18_dark_editorial_3d', label: 'Dark Moody Editorial / 3D Glassmorphism', description: 'Sleek dark obsidian tech aesthetic with frosted glass layers and crisp cyan-indigo rim lighting.', negatives: ['no bright daylight', 'no cluttered pastel background', 'no hand-drawn sketch look', 'no noisy film grain'] },
  '19': { id: '19_isometric_diorama', label: 'Cozy Isometric / Tilt-Shift Diorama', description: 'Warm miniature isometric room/world with tilt-shift bokeh and golden practical desk lighting.', negatives: ['no wide flat horizon', 'no gritty harsh shadows', 'no photorealistic human close-ups', 'no dark horror lighting'] },
  '20': { id: '20_paper_felt_craft', label: 'Paper Cutout / Felt Craft Stop-Motion', description: 'Layered cardstock paper and soft wool felt craft textures with real tabletop shadows.', negatives: ['no glossy metallic reflections', 'no photorealistic human skin', 'no digital neon glow', 'no smooth plastic CGI'] },
  '21': { id: '21_motion_explainer', label: 'Motion Graphic / Infographic Explainer', description: 'Clean modern 2D/2.5D vector motion graphics with isometric cards and high-contrast accents.', negatives: ['no photorealistic human skin', 'no messy cluttered backgrounds', 'no film grain', 'no handheld camera shake'] },
  '22': { id: '22_dark_noir_mystery', label: 'Dark Atmospheric Noir / Mystery', description: 'Moody neo-noir suspense, deep chiaroscuro shadows, mist, wet asphalt reflections.', negatives: ['no bright pastel colors', 'no cheerful cartoon look', 'no flat daylight studio lighting', 'no comedic doodles'] },
};

// ─────────────────────────────────────────────────────────────────────────────
//  PRODUCT ADVERTISEMENT MODULE
//  Supports: product-story, affiliate-marketing categories
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Curated AI Model Gallery for Product Advertisement
 * Each entry represents a distinct model persona that can be used
 * as the human face of a product ad campaign.
 * User can also bypass this gallery and upload their own model reference photo.
 */
const AI_MODEL_GALLERY = [
  // ── Female Models ──────────────────────────────────────────────────────────
  {
    id: 'f_01',
    label: 'Aira — Modern Urban Professional',
    gender: 'Female',
    ageRange: '24–28',
    skinTone: 'Medium warm (NC30)',
    hairStyle: 'Shoulder-length black straight hair, side-parted',
    facialFeatures: 'Almond-shaped eyes, defined cheekbones, natural lip tone, clean minimal makeup',
    bodyType: 'Slender',
    ethnicity: 'Southeast Asian',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['skincare', 'fashion', 'tech accessories', 'lifestyle'],
    appearanceAnchor: 'Aira — 24–28 yo female, medium warm skin NC30, shoulder-length black straight side-parted hair, almond-shaped eyes, defined cheekbones, natural lip tone, minimal makeup, slender build, Southeast Asian',
  },
  {
    id: 'f_02',
    label: 'Sari — Natural Beauty Advocate',
    gender: 'Female',
    ageRange: '20–25',
    skinTone: 'Deep warm (NC45)',
    hairStyle: 'Long wavy black hair, center-parted',
    facialFeatures: 'Full lips, wide expressive eyes, warm honey glow, fresh dewy no-makeup look',
    bodyType: 'Athletic',
    ethnicity: 'Indonesian / Javanese',
    defaultStyle: '10_documentary_realism',
    bestFor: ['skincare', 'health supplements', 'sports apparel', 'F&B'],
    appearanceAnchor: 'Sari — 20–25 yo female, deep warm skin NC45, long wavy black center-parted hair, full lips, wide expressive eyes, warm honey dewy glow, athletic build, Indonesian / Javanese',
  },
  {
    id: 'f_03',
    label: 'Mika — Gen-Z Creator',
    gender: 'Female',
    ageRange: '18–22',
    skinTone: 'Light olive (NC20)',
    hairStyle: 'Short bob with wispy bangs, dark brown',
    facialFeatures: 'Round face, cute button nose, glossy natural lip, effortless youthful energy',
    bodyType: 'Petite',
    ethnicity: 'East Asian / mixed',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['beauty products', 'fashion accessories', 'TikTok affiliate', 'gadgets'],
    appearanceAnchor: 'Mika — 18–22 yo female, light olive skin NC20, short dark-brown bob with wispy bangs, round face, button nose, glossy natural lip, petite build, East Asian / mixed',
  },
  {
    id: 'f_04',
    label: 'Rania — Luxury Lifestyle Host',
    gender: 'Female',
    ageRange: '28–35',
    skinTone: 'Medium cool (NC25)',
    hairStyle: 'Elegant bun or sleek high ponytail, jet-black',
    facialFeatures: 'High cheekbones, sculpted jaw, cool-toned matte skin, sophisticated minimal makeup',
    bodyType: 'Tall, slim',
    ethnicity: 'Middle Eastern / South Asian',
    defaultStyle: '18_dark_editorial_3d',
    bestFor: ['luxury goods', 'fragrance', 'premium fashion', 'jewellery'],
    appearanceAnchor: 'Rania — 28–35 yo female, medium cool skin NC25, jet-black sleek high ponytail or bun, high cheekbones, sculpted jaw, cool-toned matte skin, sophisticated minimal makeup, tall slim build, Middle Eastern / South Asian',
  },
  {
    id: 'f_05',
    label: 'Dewi — Eco & Wellness Advocate',
    gender: 'Female',
    ageRange: '25–32',
    skinTone: 'Warm golden (NC35)',
    hairStyle: 'Loose braids or natural curls, dark brown',
    facialFeatures: 'Freckles across nose bridge, natural radiant glow, warm earthy tones, eco-conscious energy',
    bodyType: 'Curvy, natural',
    ethnicity: 'Sundanese / mixed Indonesian',
    defaultStyle: '10_documentary_realism',
    bestFor: ['organic beauty', 'eco products', 'wellness supplements', 'herbal F&B'],
    appearanceAnchor: 'Dewi — 25–32 yo female, warm golden skin NC35, dark-brown loose braids or natural curls, freckles on nose bridge, natural radiant glow, curvy natural build, Sundanese / mixed Indonesian',
  },
  // ── Male Models ────────────────────────────────────────────────────────────
  {
    id: 'm_01',
    label: 'Raka — Confident Tech Professional',
    gender: 'Male',
    ageRange: '25–30',
    skinTone: 'Medium warm (NW30)',
    hairStyle: 'Short textured undercut, black',
    facialFeatures: 'Strong angular jaw, light stubble, sharp eyes, clean modern grooming',
    bodyType: 'Athletic / lean',
    ethnicity: 'Indonesian / Balinese',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['tech gadgets', 'grooming', 'menswear', 'fintech apps'],
    appearanceAnchor: 'Raka — 25–30 yo male, medium warm skin NW30, short black textured undercut, strong angular jaw, light stubble, sharp eyes, clean grooming, athletic lean build, Indonesian / Balinese',
  },
  {
    id: 'm_02',
    label: 'Faiz — Youthful Streetwear Creator',
    gender: 'Male',
    ageRange: '19–24',
    skinTone: 'Deep warm (NW40)',
    hairStyle: 'Medium curly fade, natural dark brown',
    facialFeatures: 'Wide smile, full cheeks, high energy expression, street-ready energy',
    bodyType: 'Slim casual',
    ethnicity: 'Sundanese / Betawi',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['streetwear', 'sneakers', 'electronics', 'TikTok Shop affiliate'],
    appearanceAnchor: 'Faiz — 19–24 yo male, deep warm skin NW40, medium natural dark-brown curly fade, wide smile, full cheeks, high energy, slim casual build, Sundanese / Betawi',
  },
  {
    id: 'm_03',
    label: 'Hendra — Premium Lifestyle',
    gender: 'Male',
    ageRange: '30–38',
    skinTone: 'Medium neutral (NW25)',
    hairStyle: 'Short side-part, dark charcoal',
    facialFeatures: 'Mature defined features, well-groomed beard, premium executive presence',
    bodyType: 'Broad-shouldered, fit',
    ethnicity: 'Indonesian / mixed',
    defaultStyle: '07_3d_product_commercial',
    bestFor: ['luxury watches', 'premium skincare', 'property', 'financial services'],
    appearanceAnchor: 'Hendra — 30–38 yo male, medium neutral skin NW25, short dark-charcoal side-part hair, defined mature features, well-groomed beard, premium executive presence, broad-shouldered fit build, Indonesian / mixed',
  },
];

/**
 * OUTFIT_3_QUARTER_VIEW prompt — from user-provided spec.
 * Merged into every storyboard panel where a human model appears.
 * Usage: insert into image_json.global_consistency.anchor_description
 * and each panel's description where model is featured.
 */
const OUTFIT_3QV_SYSTEM_PROMPT = `REFERENCE IMAGE FUSION RULE (OUTFIT_3_QUARTER_VIEW v1.0):
You are given two reference inputs:
  • IMAGE_A = The character's FACE reference (model photo OR selected AI model gallery entry)
  • IMAGE_B = The PRODUCT / OUTFIT reference (uploaded product photo)

For every storyboard panel where the model appears:
1. The face must be a 100% pixel-perfect match to IMAGE_A — no changes to facial features, bone structure, or skin tone.
2. The product/outfit in the panel must exactly match IMAGE_B — same color, texture, shape, label placement, and proportions.
3. The model wearing/holding the product must look like the exact same person in every panel.

CONTINUITY BIBLE LOCK:
  • Camera shot types vary across panels (medium close-up, full-body, macro product detail) but facial identity stays locked.
  • Background: clean, brand-appropriate studio or lifestyle setting — NEVER random.
  • Lighting: soft even cinematic studio lighting OR lifestyle natural key light, consistent across all panels.

QUALITY TARGET:
  • Shot on ARRI Alexa 65 equivalent quality
  • Resolution: exceeding 4K, native 8K RAW cinematic still
  • Ultra-High Definition, hyper-detailed, photorealistic, flawless skin texture, sharp focus, professional color grading.`;

/**
 * Build a 9-panel Product Advertisement storyboard JSON
 * incorporating the OUTFIT_3QV prompt and model reference.
 */
function buildProductAdStoryboard(args) {
  const {
    product_name,
    product_description,
    brand_name,
    target_audience,
    ad_objective,          // 'awareness' | 'conversion' | 'engagement' | 'affiliate'
    visual_style_code,     // '01'..'22'
    model_id,              // from AI_MODEL_GALLERY or null if user uploads own photo
    model_description,     // used when model_id is null (user describes or uploads own)
    product_key_features,  // string[] max 3
    color_palette,
    voiceover_language,    // 'EN' | 'ID' | 'NONE'
    duration_preset,       // '10s_standard' | '15s' | '30s' | '60s'
    include_model,         // boolean — whether a human model appears
    cta_text,              // e.g. 'Grab Yours Now'
    platform,              // 'tiktok' | 'instagram_reels' | 'youtube_shorts'
  } = args;

  // Resolve model
  const galleryModel = model_id ? AI_MODEL_GALLERY.find(m => m.id === model_id) : null;
  const modelAnchor = galleryModel
    ? galleryModel.appearanceAnchor
    : (model_description || 'Generic model — user to supply reference photo');

  // Visual style
  const styleEntry = VISUAL_STYLES[visual_style_code || '01'];
  const styleLabel = styleEntry ? styleEntry.label : 'Ultra Photorealistic Cinematic';
  const styleNeg = styleEntry ? styleEntry.negatives.join(', ') : '';

  // Timeline
  const tl = buildTimeline(DURATION_PRESETS[duration_preset || '10s_standard']);
  if (!tl.ok) return { ok: false, error: tl.error };

  // Anchor description — fuses model + product
  const anchorDescription = include_model !== false
    ? `${modelAnchor} | Product: ${product_name}${brand_name ? ` by ${brand_name}` : ''} — exact shape, color, packaging in every panel`
    : `Product: ${product_name}${brand_name ? ` by ${brand_name}` : ''} — exact shape, color, packaging in every panel`;

  // Build 9 commercial panels (arc v2.1)
  const panelSpecs = [
    {
      panel: 1,
      beat: 'HOOK — Pattern Interrupt',
      shot_type: 'Extreme Close-Up / Macro',
      camera: 'Static, tight macro, subject fills frame',
      description: `[Panel 1 — HOOK] ${anchorDescription}. ${include_model !== false ? `${modelAnchor} — reacts to relatable frustration or pain-point moment. Face shows genuine emotion.` : `Dramatic macro of ${product_name} texture or hero detail creates instant curiosity.`} Zero branding visible yet. 0–3s scroll-stopper.`,
    },
    {
      panel: 2,
      beat: 'AUDIENCE PAIN POINT — Desire Close-Up',
      shot_type: 'Medium Close-Up',
      camera: 'Eye-level, slight Dutch angle, shallow DOF',
      description: `[Panel 2 — PAIN] ${anchorDescription}. ${include_model !== false ? `${modelAnchor} — close-up expression of the problem or unmet desire. The absence of ${product_name} is felt.` : `Visual representation of the problem ${product_name} solves — clutter, dull surface, inefficiency.`} Mood: empathetic and relatable.`,
    },
    {
      panel: 3,
      beat: 'PRODUCT INTRODUCTION — Natural Hero Frame',
      shot_type: 'Medium Shot / Product Hero',
      camera: 'Slow push-in, golden ratio framing',
      description: `[Panel 3 — REVEAL] ${anchorDescription}. ${product_name}${brand_name ? ` by ${brand_name}` : ''} enters the frame naturally — ${include_model !== false ? `${modelAnchor} discovers or picks up the product with genuine curiosity.` : `product revealed on a pristine surface with controlled studio lighting.`} Product shape, color, and packaging: pixel-perfect match to reference IMAGE_B.`,
    },
    {
      panel: 4,
      beat: 'KEY FEATURE — Mechanism Macro Close-Up',
      shot_type: 'Extreme Macro / Detail Insert',
      camera: 'Top-down or 45-degree, ring-light macro',
      description: `[Panel 4 — FEATURE] ${anchorDescription}. Extreme macro close-up of ${product_key_features && product_key_features[0] ? product_key_features[0] : 'the product\'s signature feature or texture'}. High detail, crisp focus, tactile realism. No text, no overlays — pure visual proof.`,
    },
    {
      panel: 5,
      beat: 'PRODUCT IN ACTION — Demonstration',
      shot_type: 'Medium Close-Up / Action Shot',
      camera: 'Dynamic tracking or slow push with subtle sway',
      description: `[Panel 5 — DEMO] ${anchorDescription}. ${include_model !== false ? `${modelAnchor} uses ${product_name} naturally — genuine-use moment, authentic expression of ease or satisfaction.` : `${product_name} in active use — clear before-to-during transition showing function.`} ${product_key_features && product_key_features[1] ? `Feature highlight: ${product_key_features[1]}.` : ''}`,
    },
    {
      panel: 6,
      beat: 'BENEFIT PROOF — Tactile Result',
      shot_type: 'Before-After or Split-Frame Detail',
      camera: 'Static locked-off, symmetrical framing',
      description: `[Panel 6 — PROOF] ${anchorDescription}. Clear visual proof of ${product_name}'s benefit: ${product_key_features && product_key_features[2] ? product_key_features[2] : 'the tangible result or improvement'}. Honest, demonstrable — no exaggeration. Result speaks for itself.`,
    },
    {
      panel: 7,
      beat: 'OBJECTION HANDLING — Lifestyle Payoff',
      shot_type: 'Wide Lifestyle / Environmental',
      camera: 'Slight pull-back, environmental context',
      description: `[Panel 7 — LIFESTYLE] ${anchorDescription}. ${include_model !== false ? `${modelAnchor} — lifestyle payoff moment: relaxed, confident, satisfied. The product fits seamlessly into real life.` : `${product_name} placed in a real-life context (${target_audience || 'everyday user environment'}) — aspirational yet attainable.`} No hard sell. Pure payoff.`,
    },
    {
      panel: 8,
      beat: 'SOCIAL TRUST — Transformation Moment',
      shot_type: 'Medium Close-Up / Reaction or Comparison',
      camera: 'Eye-level, warm key light, shallow DOF',
      description: `[Panel 8 — TRUST] ${anchorDescription}. ${include_model !== false ? `${modelAnchor} — genuine emotional reaction after experiencing the product's benefit. Warmth, confidence, or relief.` : `Product comparison or social proof visual — before vs after, quantity sold indicator, or authentic testimonial context.`} No fake numbers or invented testimonials.`,
    },
    {
      panel: 9,
      beat: 'END CARD CTA — Brand Lock',
      shot_type: 'Full Product Shot / End Card',
      camera: 'Static, centered, clean background',
      description: `[Panel 9 — CTA] ${anchorDescription}. ${product_name}${brand_name ? ` — ${brand_name}` : ''} final hero shot on clean background (${color_palette || 'brand color palette'}). ${cta_text ? `On-screen text: "${cta_text}"` : 'CTA overlay added during editing — keep frame visually clean.'} ${include_model !== false ? `${modelAnchor} — confident final pose, direct eye contact.` : ''}`,
    },
  ];

  // On-screen text placements (max 3)
  const textPlacements = [
    { panel: 1, appears_at: tl.slots[0], text: brand_name ? `${brand_name}` : product_name, style: 'minimal sans-serif, bottom-left', animation: 'fade-in 0.3s' },
    { panel: 9, appears_at: tl.slots[8], text: cta_text || 'Shop Now', style: 'bold CTA, center bottom', animation: 'slide-up 0.4s' },
  ];

  // Voiceover
  const langNeg = LANG_NEGATIVES[voiceover_language || 'EN'] || LANG_NEGATIVES.EN;

  const image_json = {
    task: '9-panel PRODUCT ADVERTISEMENT storyboard grid, single image (3×3)',
    workflow: 'Product Advertisement — FlowStoryboard-Pro v2.2',
    outfit_3qv_rule: OUTFIT_3QV_SYSTEM_PROMPT,
    model_reference: {
      source: galleryModel ? 'ai_gallery' : 'user_upload',
      model_id: model_id || null,
      model_label: galleryModel ? galleryModel.label : 'User-provided photo',
      appearance_anchor: modelAnchor,
      instruction: 'Supply this model\'s reference photo as IMAGE_A to your image generation tool. The face must remain 100% consistent across all 9 panels.',
    },
    product_reference: {
      product_name,
      brand_name: brand_name || null,
      instruction: 'Supply the product photo as IMAGE_B to your image generation tool. Product shape, color, packaging must remain pixel-perfect across all 9 panels.',
    },
    style: styleLabel,
    aspect_ratio: '9:16',
    platform: platform || 'tiktok',
    target_audience: target_audience || 'General consumer',
    ad_objective: ad_objective || 'conversion',
    grid_layout: {
      total_panels: 9,
      rows: 3,
      columns: 3,
      reading_order: 'left to right, top to bottom, panels numbered 1-9',
      panel_borders: 'thin clean white gutters separating every panel',
      panel_numbers: 'small clear number badge in top-left corner of each panel',
    },
    global_consistency: {
      anchor_description: anchorDescription,
      color_palette: color_palette || 'Brand-consistent palette — match reference images',
      lighting: include_model !== false
        ? 'Soft even cinematic studio key light + natural lifestyle rim fill — consistent across all 9 panels'
        : 'Controlled studio softbox + subtle product reflections — consistent across all 9 panels',
      environment: 'Varies by panel (studio, lifestyle, macro) — see individual panel descriptions',
    },
    on_screen_text: {
      rule: 'MINIMAL premium typography — maximum 3 text placements across all 9 panels (3-6 words each). Keep product and model face unobstructed.',
      placements: textPlacements,
    },
    ingredients_references: [
      { id: 'IMAGE_A', description: `Model face reference: ${modelAnchor}`, used_in_panels: include_model !== false ? [1,2,3,5,7,8,9] : [] },
      { id: 'IMAGE_B', description: `Product reference: ${product_name}${brand_name ? ` by ${brand_name}` : ''}`, used_in_panels: [1,2,3,4,5,6,7,8,9] },
    ],
    panels: panelSpecs,
    negative_prompt: `${BASE_NEGATIVES.image}, ${styleNeg}, no fake logos or invented brand marks, no unverifiable claims inside frames, no text with prices or stock counts, no misleading before-after, no competitor brand references`,
  };

  const video_json = {
    task: 'image-to-video — continuous commercial video from 9-panel product ad storyboard',
    workflow: 'Product Advertisement — FlowStoryboard-Pro v2.2',
    source_image: 'the generated 9-panel product ad storyboard grid (IMAGE_A + IMAGE_B fused)',
    style: styleLabel,
    aspect_ratio: '9:16',
    duration_seconds: tl.total_seconds,
    ingredients_references: ['IMAGE_A (model face reference)', `IMAGE_B (${product_name} product reference)`],
    on_screen_text: {
      rule: 'Same 3 placements as image JSON. Each animates in during its panel time slot with soft fade/slide, then disappears.',
      placements: textPlacements,
    },
    timeline: tl.slots.map((slot, i) => ({
      frame_ref: `panel ${i + 1}`,
      time: slot,
      action: `${panelSpecs[i].beat} — ${anchorDescription}`,
      camera_move: ['Hold macro', 'Slow push-in', 'Gentle reveal pull', 'Ring-light macro hold', 'Smooth tracking', 'Static locked-off', 'Slight pull-back', 'Soft push-in', 'Static centered hold'][i],
      motion_intensity: ['high', 'medium', 'medium', 'low', 'medium', 'low', 'low', 'medium', 'low'][i],
      transition_to_next: i === 8 ? 'end' : ['cut', 'dissolve', 'cut', 'cut', 'dissolve', 'cut', 'dissolve', 'cut'][i],
      audio: i === 0 ? 'music intro + sfx product reveal' : i === 8 ? 'music swell + silence on CTA' : 'brand music bed',
    })),
    audio_design: {
      music_mood: `Premium brand feel — ${ad_objective === 'affiliate' ? 'upbeat energetic TikTok-ready' : 'aspirational cinematic with warmth'}`,
      sfx_layers: 'Tactile product interaction SFX (panel 3-6), ambient lifestyle ambience (panel 7)',
      voiceover: {
        language: voiceover_language === 'ID' ? 'Indonesian, natural warm accent' : 'English, neutral accent',
        coverage_rule: 'LIGHT background narration (~40% runtime). Music + SFX carry remaining 60%.',
        voice_match_rule: include_model !== false && galleryModel
          ? `Match ${galleryModel.gender === 'Female' ? 'female' : 'male'} voice tone matching the model's character`
          : 'Warm neutral commercial VO',
        lines: [
          { time: tl.voiceover_windows[0], line: `[VO 1 — panel 2-3] Describe the problem ${product_name} solves in max 6 words` },
          { time: tl.voiceover_windows[1], line: `[VO 2 — panel 7-8] Aspirational payoff line max 6 words` },
        ],
        total_word_limit: 'maximum 15 spoken words across entire video',
      },
    },
    consistency_lock: anchorDescription,
    negative_prompt: `${BASE_NEGATIVES.video}, ${styleNeg}, ${langNeg.join(', ')}, no morphing product shape, no changing model face, no extra hands or limbs, no competitor brand logos`,
  };

  return {
    ok: true,
    image_json,
    video_json,
    model_used: galleryModel || { id: 'custom', label: 'User-uploaded photo (IMAGE_A)', appearanceAnchor: modelAnchor },
    production_checklist: [
      '1. Prepare IMAGE_A: model reference photo (or use AI gallery model above — render a consistent reference first)',
      '2. Prepare IMAGE_B: product photo with clean background',
      `3. Apply OUTFIT_3QV rule: combine IMAGE_A + IMAGE_B in your image generation tool (Midjourney, DALL-E 3, Stable Diffusion with IP-Adapter)`,
      '4. Generate all 9 panels with the storyboard grid prompt above',
      '5. Validate JSON with flowstoryboard_validate tool',
      '6. Use video_json to animate the storyboard grid into a 9-panel continuous video',
      '7. Add on-screen text overlays in editing (CapCut / Premiere / DaVinci)',
    ],
  };
}

/**
 * Recommend the best-fit models from the gallery for a given product.
 */
function recommendModelsForProduct(args) {
  const { product_category, brand_vibe, gender_preference } = args;
  const cat = (product_category || '').toLowerCase();
  const vibe = (brand_vibe || '').toLowerCase();

  let candidates = [...AI_MODEL_GALLERY];

  // Filter by gender preference
  if (gender_preference === 'female') candidates = candidates.filter(m => m.gender === 'Female');
  if (gender_preference === 'male') candidates = candidates.filter(m => m.gender === 'Male');

  // Score each model by bestFor match
  const scored = candidates.map(m => {
    let score = 0;
    for (const keyword of m.bestFor) {
      if (cat.includes(keyword.toLowerCase()) || keyword.toLowerCase().includes(cat)) score += 2;
    }
    if (vibe.includes('luxury') && m.id === 'f_04') score += 3;
    if (vibe.includes('luxury') && m.id === 'm_03') score += 3;
    if (vibe.includes('natural') || vibe.includes('eco')) { if (m.id === 'f_05' || m.id === 'f_02') score += 3; }
    if (vibe.includes('street') || vibe.includes('youth')) { if (m.id === 'f_03' || m.id === 'm_02') score += 3; }
    if (vibe.includes('professional') || vibe.includes('tech')) { if (m.id === 'f_01' || m.id === 'm_01') score += 3; }
    return { model: m, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3);

  return {
    recommendations: top.map((entry, rank) => ({
      rank: rank + 1,
      model_id: entry.model.id,
      label: entry.model.label,
      gender: entry.model.gender,
      ageRange: entry.model.ageRange,
      skinTone: entry.model.skinTone,
      appearanceAnchor: entry.model.appearanceAnchor,
      bestFor: entry.model.bestFor,
      defaultStyle: entry.model.defaultStyle,
      relevanceScore: entry.score,
      instruction: `To use this model: set model_id="${entry.model.id}" in product_ad_build_storyboard, OR render this model in your AI image tool first using the appearanceAnchor as the reference prompt, then use that render as IMAGE_A.`,
    })),
    also_available: AI_MODEL_GALLERY.filter(m => !top.find(t => t.model.id === m.id)).map(m => ({ id: m.id, label: m.label, gender: m.gender })),
    custom_model_option: 'Upload your own model reference photo and pass it as IMAGE_A. Set model_id=null and describe the model in model_description parameter of product_ad_build_storyboard.',
  };
}

const BASE_NEGATIVES = {
  image: 'no more than 9 panels, no missing panels, no merged panels, no watermark, no text other than the specified on_screen_text placements, no long paragraphs of text, no misspelled brand names, no blurry panels, no inconsistent product design, no distorted characters',
  video: 'no morphing product shape, no style drift, no new panels appearing, no extra limbs, no watermark, no text artifacts beyond specified on_screen_text, no camera shake unless requested, no voiceover covering the full duration',
};

const LANG_NEGATIVES = {
  EN: ['no voiceover in any language other than English', 'no mixed-language voiceover', 'no Indonesian voiceover', 'no foreign accent', 'no mispronounced English words', 'no mispronounced brand names', 'no auto-generated subtitles or captions beyond the specified on_screen_text placements', 'no extra or altered voiceover lines'],
  ID: ['no voiceover in any language other than Indonesian', 'no mixed-language voiceover', 'no English voiceover', 'no foreign accent', 'no mispronounced Indonesian words', 'no mispronounced brand names', 'no auto-generated subtitles or captions beyond the specified on_screen_text placements', 'no extra or altered voiceover lines'],
  NONE: ['no voiceover', 'no spoken narration', 'no talking', 'no speech'],
};

const DURATION_PRESETS = {
  '10s_standard': [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2],
  '10s': [1.0, 1.0, 1.2, 1.2, 1.2, 1.2, 1.2, 1.0, 1.0],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
};

function buildTimeline(panelDurations) {
  const d = panelDurations || DURATION_PRESETS['10s_standard'];
  if (!Array.isArray(d) || d.length !== 9) {
    return { ok: false, error: 'panel_durations must be an array of 9 numbers (seconds per panel).' };
  }
  const tenths = [];
  for (let i = 0; i < d.length; i++) {
    const x = d[i];
    if (typeof x !== 'number' || !Number.isFinite(x) || x < 0.5 || x > 10) {
      return { ok: false, error: `panel_durations[${i}] must be between 0.5 and 10 seconds.` };
    }
    tenths.push(Math.round(x * 10));
  }
  const fmt = (t) => `${(t / 10).toFixed(1)}s`;
  let acc = 0;
  const starts = [];
  for (const t of tenths) {
    starts.push(acc);
    acc += t;
  }
  const slots = tenths.map((t, i) => `${fmt(starts[i])}-${fmt(starts[i] + t)}`);
  const voiceover_windows = [
    `${fmt(starts[1])}-${fmt(starts[2] + tenths[2])}`,
    `${fmt(starts[6])}-${fmt(starts[7] + tenths[7])}`,
  ];
  return {
    ok: true,
    panel_durations: tenths.map((t) => t / 10),
    total_seconds: acc / 10,
    slots,
    voiceover_windows,
  };
}

function getTemplates(kind = 'both') {
  const image_json = {
    task: '9-panel storyboard grid, single image',
    style: '',
    aspect_ratio: '9:16',
    grid_layout: {
      total_panels: 9,
      rows: 3,
      columns: 3,
      reading_order: 'left to right, top to bottom, panels numbered 1-9',
      panel_borders: 'thin clean white gutters separating every panel',
      panel_numbers: 'small clear number badge in top-left corner of each panel',
    },
    global_consistency: {
      anchor_description: '',
      color_palette: '',
      lighting: '',
      environment: '',
    },
    on_screen_text: {
      rule: 'MINIMAL premium typography — maximum 3 text placements across all 9 panels (3-6 words each, never covering subject).',
      placements: [],
    },
    ingredients_references: [],
    panels: Array.from({ length: 9 }, (_, i) => ({
      panel: i + 1,
      beat: '',
      shot_type: '',
      camera: '',
      description: '',
    })),
    negative_prompt: BASE_NEGATIVES.image,
  };

  const tl = buildTimeline(DURATION_PRESETS['10s_standard']);
  const video_json = {
    task: 'image-to-video, single continuous 10-second video built from the 9-panel storyboard grid, panels become sequential scenes',
    source_image: 'the generated 9-panel storyboard grid',
    style: '',
    aspect_ratio: '9:16',
    duration_seconds: 10,
    ingredients_references: [],
    on_screen_text: {
      rule: 'same minimal placements as the image JSON; each text animates in only during its panel time slot with a soft fade/slide, then disappears',
      placements: [],
    },
    timeline: tl.slots.map((slot, i) => ({
      frame_ref: `panel ${i + 1}`,
      time: slot,
      action: '',
      camera_move: '',
      motion_intensity: '',
      transition_to_next: i === 8 ? 'end' : '',
      audio: '',
    })),
    audio_design: {
      music_mood: '',
      sfx_layers: '',
      voiceover: {
        language: 'English, neutral accent',
        coverage_rule: 'LIGHT background narration (~50% runtime). Music + SFX carry the remaining half.',
        voice_match_rule: 'Match voice gender and age to visible character.',
        lines: [
          { time: tl.voiceover_windows[0], line: '' },
          { time: tl.voiceover_windows[1], line: '' },
        ],
        total_word_limit: 'maximum 15 spoken words across the whole 10s voiceover',
      },
    },
    consistency_lock: '',
    negative_prompt: BASE_NEGATIVES.video,
  };

  if (kind === 'image_json') return { image_json };
  if (kind === 'video_json') return { video_json };
  return { image_json, video_json };
}

function validateStoryboard(args) {
  const img = args?.image_json;
  const vid = args?.video_json;
  const issues = [];
  if (!img || typeof img !== 'object') issues.push('Missing image_json object.');
  if (!vid || typeof vid !== 'object') issues.push('Missing video_json object.');
  if (issues.length > 0) return { valid: false, issues };

  const anchor = img.global_consistency?.anchor_description || '';
  if (!anchor.trim()) issues.push('image_json.global_consistency.anchor_description is empty.');
  if (!Array.isArray(img.panels) || img.panels.length !== 9) {
    issues.push('image_json.panels must contain exactly 9 panels.');
  } else if (anchor) {
    img.panels.forEach((p, idx) => {
      if (!String(p?.description || '').includes(anchor)) {
        issues.push(`image_json.panels[${idx}].description is missing the exact verbatim anchor_description.`);
      }
    });
  }

  if (!Array.isArray(vid.timeline) || vid.timeline.length !== 9) {
    issues.push('video_json.timeline must contain exactly 9 entries.');
  } else if (anchor) {
    vid.timeline.forEach((t, idx) => {
      if (!String(t?.action || '').includes(anchor)) {
        issues.push(`video_json.timeline[${idx}].action is missing the exact verbatim anchor_description.`);
      }
    });
  }

  if (anchor && vid.consistency_lock !== anchor) {
    issues.push('video_json.consistency_lock must match image_json.global_consistency.anchor_description verbatim.');
  }
  if (img.aspect_ratio !== vid.aspect_ratio) {
    issues.push(`aspect_ratio mismatch: image (${img.aspect_ratio}) vs video (${vid.aspect_ratio}).`);
  }
  const placements = img.on_screen_text?.placements || [];
  if (placements.length > 3) {
    issues.push(`Too many on_screen_text placements (${placements.length}; max 3).`);
  }
  if (!String(img.negative_prompt || '').includes(BASE_NEGATIVES.image)) {
    issues.push('image_json.negative_prompt is missing the required base negative string.');
  }
  if (!String(vid.negative_prompt || '').includes(BASE_NEGATIVES.video)) {
    issues.push('video_json.negative_prompt is missing the required base negative string.');
  }

  return {
    valid: issues.length === 0,
    issues,
    disclaimer: 'Validates JSON structure and internal consistency; cannot verify pixels generated by external tools.',
  };
}

const TOOLS = [
  {
    name: 'start_flowstoryboard',
    description: 'Start an interactive FlowStoryboard-Pro session. Introduces the 3 core workflows: (1) Product Advertisement with Model, (2) Product Advertisement product-only, and (3) Cinematic Storyboard (31 viral categories).',
    inputSchema: { type: 'object', properties: {} },
  },
  // ── PRODUCT ADVERTISEMENT TOOLS ──────────────────────────────────────────
  {
    name: 'product_ad_list_models',
    description: 'List all AI model gallery entries available for Product Advertisement storyboards. Returns model IDs, descriptions, appearance anchors, and best-fit product categories. Use this before calling product_ad_recommend_models or product_ad_build_storyboard.',
    inputSchema: {
      type: 'object',
      properties: {
        gender_filter: { type: 'string', enum: ['all', 'female', 'male'], default: 'all', description: 'Filter by gender' },
      },
    },
  },
  {
    name: 'product_ad_recommend_models',
    description: 'Get AI-ranked model recommendations from the gallery for a specific product category and brand vibe. Returns top 3 best-fit models with relevance scores. User can also bypass with their own photo (custom upload).',
    inputSchema: {
      type: 'object',
      properties: {
        product_category: { type: 'string', description: 'Product category (e.g. "skincare", "fashion", "tech gadget", "food & beverage", "grooming")' },
        brand_vibe: { type: 'string', description: 'Brand personality / vibe (e.g. "luxury", "natural eco", "youthful street", "professional tech", "warm lifestyle")' },
        gender_preference: { type: 'string', enum: ['any', 'female', 'male'], default: 'any' },
      },
      required: ['product_category'],
    },
  },
  {
    name: 'product_ad_build_storyboard',
    description: `Build a complete 9-panel Product Advertisement storyboard JSON (image_json + video_json) for TikTok/Reels/Shorts. Applies the OUTFIT_3_QUARTER_VIEW prompt rule to fuse a model reference (IMAGE_A) with the product photo (IMAGE_B) across all 9 panels. Supports both "product-story" and "affiliate-marketing" category formats.

REQUIRED INPUTS:
  • product_name: the product being advertised
  • Either model_id (from AI gallery) OR model_description (for user-uploaded photo)
  • Product photo instructions are embedded in the JSON output as IMAGE_B.

OUTPUT:
  • image_json: 9-panel storyboard with OUTFIT_3QV rule, anchor lock, and production-ready panel descriptions
  • video_json: animated timeline with audio design
  • production_checklist: step-by-step guide to generate the actual images/video`,
    inputSchema: {
      type: 'object',
      properties: {
        product_name: { type: 'string', description: 'Name of the product being advertised (required)' },
        product_description: { type: 'string', description: 'Short product description (1-2 sentences)' },
        brand_name: { type: 'string', description: 'Brand name (optional)' },
        target_audience: { type: 'string', description: 'Target audience description (e.g. "Indonesian women 20-30, skincare enthusiasts")' },
        ad_objective: {
          type: 'string',
          enum: ['awareness', 'conversion', 'engagement', 'affiliate'],
          default: 'conversion',
          description: 'Primary advertising objective',
        },
        visual_style_code: {
          type: 'string',
          enum: Object.keys(VISUAL_STYLES),
          default: '01',
          description: 'Visual style code from list_visual_styles (01-22). Use 01 for photorealistic, 07 for glossy 3D commercial, 15 for UGC/TikTok style.',
        },
        model_id: {
          type: 'string',
          description: 'Model ID from AI gallery (use product_ad_list_models or product_ad_recommend_models). Set to null if using own photo.',
        },
        model_description: {
          type: 'string',
          description: 'Only if model_id is null: describe the model from the uploaded photo (appearance, skin tone, hair, etc.) OR write "user will supply IMAGE_A".',
        },
        include_model: {
          type: 'boolean',
          default: true,
          description: 'Set false for product-only storyboard (no human model needed — e.g. beauty shots, tech products).',
        },
        product_key_features: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 3,
          description: 'Up to 3 key product features or benefits to highlight across panels',
        },
        color_palette: { type: 'string', description: 'Brand color palette description (e.g. "muted sage green and cream" or "#2D6A4F, #FEFAE0")' },
        voiceover_language: { type: 'string', enum: ['EN', 'ID', 'NONE'], default: 'EN' },
        duration_preset: {
          type: 'string',
          enum: ['10s_standard', '10s', '15s', '30s', '60s'],
          default: '15s',
          description: 'Target video duration',
        },
        cta_text: { type: 'string', description: 'Call-to-action text for panel 9 (e.g. "Shop Now", "Link in Bio", "Grab Yours Today")' },
        platform: {
          type: 'string',
          enum: ['tiktok', 'instagram_reels', 'youtube_shorts'],
          default: 'tiktok',
        },
        category: {
          type: 'string',
          enum: ['product-story', 'affiliate-marketing'],
          default: 'product-story',
          description: 'Which commercial category format to follow',
        },
      },
      required: ['product_name'],
    },
  },
  {
    name: 'list_categories',
    description: 'Return all 31 human-behavior viral and commercial categories with default voiceover guidance and beat focus.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_visual_styles',
    description: 'Return all 22 official cinematic visual styles (01-22) with descriptions and style-specific negative prompts.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'flowstoryboard_get_templates',
    description: 'Get the official empty 9-panel Image JSON and/or Video JSON schemas with base negative prompts.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['image_json', 'video_json', 'both'], default: 'both' },
      },
    },
  },
  {
    name: 'flowstoryboard_build_timeline',
    description: 'Calculate exact 9-panel time slots and weighted voiceover windows for 10s, 15s, 30s, 60s presets or custom durations.',
    inputSchema: {
      type: 'object',
      properties: {
        duration_preset: { type: 'string', enum: ['10s_standard', '10s', '15s', '30s', '60s'], default: '10s_standard' },
        panel_durations: { type: 'array', items: { type: 'number' }, description: 'Optional 9 custom seconds per panel' },
      },
    },
  },
  {
    name: 'flowstoryboard_build_negative_prompts',
    description: 'Compose exact image_negative_prompt and video_negative_prompt for style_code (01-22) and voiceover_language (EN/ID/NONE).',
    inputSchema: {
      type: 'object',
      properties: {
        style_code: { type: 'string', enum: Object.keys(VISUAL_STYLES) },
        voiceover_language: { type: 'string', enum: ['EN', 'ID', 'NONE'], default: 'EN' },
      },
      required: ['style_code'],
    },
  },
  {
    name: 'flowstoryboard_validate',
    description: 'Validate generated image_json and video_json for verbatim anchor_description lock, 9 panels, matching aspect ratio, and base negatives.',
    inputSchema: {
      type: 'object',
      properties: {
        image_json: { type: 'object' },
        video_json: { type: 'object' },
      },
      required: ['image_json', 'video_json'],
    },
  },
];

function handleToolCall(name, args = {}) {
  if (name === 'start_flowstoryboard') {
    return {
      content: [{
        type: 'text',
        text: `# FlowStoryboard-Pro v2.2 (Standalone Edition)

## Choose a Workflow:

---

### 1. 🛍️ Product Advertisement WITH Model
**Best for:** Fashion, skincare, lifestyle, affiliate products where a human model showcases the product.

**How it works:**
- Upload your **product photo** (IMAGE_B) — required
- **Choose a model** from our AI gallery OR upload your own model reference photo (IMAGE_A) — optional
- AI fuses IMAGE_A + IMAGE_B using the **OUTFIT_3_QUARTER_VIEW** prompt rule across all 9 panels
- Output: production-ready 9-panel storyboard JSON (image + video)

**Start with:** \`product_ad_recommend_models\` → \`product_ad_build_storyboard\`

---

### 2. 📦 Product Advertisement WITHOUT Model
**Best for:** Tech gadgets, home appliances, food, beauty products shown without a human presenter.

**How it works:**
- Upload your **product photo** (IMAGE_B) — required
- Set \`include_model: false\` in \`product_ad_build_storyboard\`
- Output: 9-panel pure product storyboard focused on features, macro shots, and lifestyle context

**Start with:** \`product_ad_build_storyboard\` with \`include_model: false\`

---

### 3. 🎬 Cinematic Storyboard (31 Viral Categories)
**Best for:** Short films, microdramas, animations, POV, tutorials, educational content.

**Start with:** \`list_categories\` → describe your story idea → build storyboard manually using \`flowstoryboard_get_templates\`

---

*Tips:*
- Use \`product_ad_list_models\` to browse all 8 AI model gallery entries
- Use \`product_ad_recommend_models\` for AI-ranked model suggestions based on your product category
- Use \`list_visual_styles\` to pick the right visual style (01-22)
- Use \`flowstoryboard_validate\` to verify your final JSON before production`,
      }],
    };
  }

  if (name === 'list_categories') {
    const lines = CATEGORIES.map((c, i) => `${i + 1}. **${c.name}** (\`${c.id}\`) [${c.group}] — Default VO: \`${c.defaultVoiceover}\` — ${c.beatFocus}`);
    return { content: [{ type: 'text', text: `# 31 Official FlowStoryboard Categories\n\n${lines.join('\n')}` }] };
  }

  // ── PRODUCT ADVERTISEMENT HANDLERS ───────────────────────────────────────

  if (name === 'product_ad_list_models') {
    const filter = args.gender_filter || 'all';
    const list = filter === 'all'
      ? AI_MODEL_GALLERY
      : AI_MODEL_GALLERY.filter(m => m.gender.toLowerCase() === filter);
    const lines = list.map(m =>
      `### ${m.id} — ${m.label}\n` +
      `- **Gender:** ${m.gender} | **Age Range:** ${m.ageRange} | **Ethnicity:** ${m.ethnicity}\n` +
      `- **Skin Tone:** ${m.skinTone}\n` +
      `- **Hair:** ${m.hairStyle}\n` +
      `- **Face:** ${m.facialFeatures}\n` +
      `- **Body:** ${m.bodyType}\n` +
      `- **Best For:** ${m.bestFor.join(', ')}\n` +
      `- **Default Style:** ${m.defaultStyle}\n` +
      `- **Appearance Anchor (IMAGE_A prompt):** \`${m.appearanceAnchor}\`\n` +
      `- **To use:** Set \`model_id: "${m.id}"\` in \`product_ad_build_storyboard\``
    );
    return {
      content: [{
        type: 'text',
        text: `# AI Model Gallery — ${list.length} Models Available\n\n` +
          `> **Custom option:** Upload your own model photo and pass it as IMAGE_A. Set \`model_id: null\` and describe the model in \`model_description\`.\n\n` +
          lines.join('\n\n---\n\n'),
      }],
    };
  }

  if (name === 'product_ad_recommend_models') {
    if (!args.product_category) {
      return { isError: true, content: [{ type: 'text', text: 'product_category is required.' }] };
    }
    const result = recommendModelsForProduct(args);
    const lines = result.recommendations.map(r =>
      `### Rank ${r.rank} — ${r.label} (\`${r.model_id}\`)\n` +
      `- **Gender:** ${r.gender} | **Age:** ${r.ageRange} | **Skin:** ${r.skinTone}\n` +
      `- **Best For:** ${r.bestFor.join(', ')}\n` +
      `- **Relevance Score:** ${r.relevanceScore}/10\n` +
      `- **Appearance Anchor:** \`${r.appearanceAnchor}\`\n` +
      `- ${r.instruction}`
    );
    const others = result.also_available.map(m => `\`${m.id}\` — ${m.label} (${m.gender})`).join(', ');
    return {
      content: [{
        type: 'text',
        text: `# AI Model Recommendations for "${args.product_category}"\n\n` +
          `Brand Vibe: *${args.brand_vibe || 'not specified'}* | Gender Filter: *${args.gender_preference || 'any'}*\n\n` +
          lines.join('\n\n---\n\n') +
          `\n\n---\n\n**Other available models:** ${others}\n\n` +
          `**${result.custom_model_option}**`,
      }],
    };
  }

  if (name === 'product_ad_build_storyboard') {
    if (!args.product_name) {
      return { isError: true, content: [{ type: 'text', text: 'product_name is required.' }] };
    }
    const result = buildProductAdStoryboard(args);
    if (!result.ok) {
      return { isError: true, content: [{ type: 'text', text: `Error: ${result.error}` }] };
    }

    const checklistText = result.production_checklist.map(s => `- ${s}`).join('\n');
    const modelInfo = result.model_used.id === 'custom'
      ? `**Model:** Custom upload — supply your photo as IMAGE_A\n**Appearance Anchor:** ${result.model_used.appearanceAnchor}`
      : `**Model:** ${result.model_used.label} (\`${result.model_used.id}\`)\n**Appearance Anchor (IMAGE_A prompt):** \`${result.model_used.appearanceAnchor}\``;

    return {
      content: [{
        type: 'text',
        text: `# Product Advertisement Storyboard — ${args.product_name}${args.brand_name ? ` by ${args.brand_name}` : ''}\n\n` +
          `${modelInfo}\n\n` +
          `**Category:** ${args.category || 'product-story'} | **Objective:** ${args.ad_objective || 'conversion'} | **Platform:** ${args.platform || 'tiktok'}\n\n` +
          `---\n\n## Production Checklist\n${checklistText}\n\n` +
          `---\n\n## image_json (9-Panel Storyboard Grid)\n\`\`\`json\n${JSON.stringify(result.image_json, null, 2)}\n\`\`\`\n\n` +
          `---\n\n## video_json (Animation Timeline)\n\`\`\`json\n${JSON.stringify(result.video_json, null, 2)}\n\`\`\`\n\n` +
          `---\n\n*Validate this JSON with \`flowstoryboard_validate\` before production.*`,
      }],
    };
  }

  // ── EXISTING TOOLS ────────────────────────────────────────────────────────

  if (name === 'list_visual_styles') {
    const lines = Object.entries(VISUAL_STYLES).map(([code, s]) => `- **${code} — ${s.label}** (\`${s.id}\`): ${s.description}`);
    return { content: [{ type: 'text', text: `# 22 Cinematic Visual Styles\n\n${lines.join('\n')}` }] };
  }

  if (name === 'flowstoryboard_get_templates') {
    const tpl = getTemplates(args.kind || 'both');
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(tpl, null, 2)}\n\`\`\`` }] };
  }

  if (name === 'flowstoryboard_build_timeline') {
    const preset = args.panel_durations || DURATION_PRESETS[args.duration_preset || '10s_standard'];
    const result = buildTimeline(preset);
    if (!result.ok) return { isError: true, content: [{ type: 'text', text: result.error }] };
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\`` }] };
  }

  if (name === 'flowstoryboard_build_negative_prompts') {
    const style = VISUAL_STYLES[args.style_code];
    if (!style) return { isError: true, content: [{ type: 'text', text: `Unknown style_code: ${args.style_code}. Use 01..22.` }] };
    const lang = LANG_NEGATIVES[args.voiceover_language || 'EN'] || LANG_NEGATIVES.EN;
    const out = {
      style_label: style.label,
      image_negative_prompt: [BASE_NEGATIVES.image, ...style.negatives].join(', '),
      video_negative_prompt: [BASE_NEGATIVES.video, ...style.negatives, ...lang].join(', '),
    };
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(out, null, 2)}\n\`\`\`` }] };
  }

  if (name === 'flowstoryboard_validate') {
    const report = validateStoryboard(args);
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(report, null, 2)}\n\`\`\`` }] };
  }

  return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
}

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }

  const { id, method, params } = req;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }

  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    const result = handleToolCall(params?.name, params?.arguments || {});
    send({ jsonrpc: '2.0', id, result });
    return;
  }

  send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
});
