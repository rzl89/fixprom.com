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
  version: '2.1.0',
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
    description: 'Start an interactive FlowStoryboard-Pro session with the 2 core workflows (Product Advertisement & Cinematic Storyboard).',
    inputSchema: { type: 'object', properties: {} },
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
        text: `# FlowStoryboard-Pro (Standalone Edition)\n\nChoose a workflow to begin:\n1. **Product Advertisement** — Commercial 9-panel storyboard for e-commerce, apps, or physical products (supports reference photo uploads).\n2. **Cinematic Storyboard (31 Viral Categories)** — Short films, microdramas, animations, POV, or tutorials grounded in 31 human-behavior categories.\n\n*Tip: Users can also paste their own story idea or attach a visual style reference anytime.*`,
      }],
    };
  }

  if (name === 'list_categories') {
    const lines = CATEGORIES.map((c, i) => `${i + 1}. **${c.name}** (\`${c.id}\`) [${c.group}] — Default VO: \`${c.defaultVoiceover}\` — ${c.beatFocus}`);
    return { content: [{ type: 'text', text: `# 31 Official FlowStoryboard Categories\n\n${lines.join('\n')}` }] };
  }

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
