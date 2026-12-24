import { webSubcategories } from './flowstoryboard/web-subcategories.mjs';
import type { VisualStyle } from '@/types';
import { normalizeCategoryId } from '@/lib/flowstoryboard/category-aliases.mjs';

export interface VisualStyleRecommendation {
  styleId: VisualStyle;
  alternatives: VisualStyle[];
  source: 'topic' | 'subcategory' | 'category';
  reasonId: string;
  reasonEn: string;
}

interface CategoryRecommendationRule {
  styleId: VisualStyle;
  alternatives: [VisualStyle, VisualStyle];
  reasonId: string;
  reasonEn: string;
}

/** New style dedicated to microdrama; every older Fixprom style stays selectable. */
const MICRODRAMA_STYLE_RECOMMENDATION: CategoryRecommendationRule = {
  styleId: 'microdrama_vertical',
  alternatives: ['cinematic_realistic', 'korean_webtoon'],
  reasonId:
    'Gaya baru khusus microdrama: drama vertikal 9:16 dengan wajah natural, dua-shot intim, dan cahaya praktis yang terkendali. Gaya lama tetap bisa dipilih manual.',
  reasonEn:
    'A new microdrama-only style: vertical 9:16 drama with natural faces, intimate two-shots and restrained practical light. Older styles remain selectable.',
};

/**
 * Hand-Calibrated 24-Category Visual Style Matrix (December 2026)
 * Fixes all legacy mismatches (e.g. Gardening/DIY/Art no longer default to Ghibli/Felt cartoon,
 * Food no longer defaults to plastic 3D CGI podium, What-If & Pet use crisp photorealism,
 * Productivity uses Warm Quiet Luxury Editorial).
 */
const CATEGORY_STYLE_MAP: Record<string, CategoryRecommendationRule> = {
  'time-travel': {
    styleId: 'imax_epic_historical',
    alternatives: ['cinematic_realistic', 'vintage_35mm'],
    reasonId: 'Skala kolosal IMAX 65mm menghadirkan detail arsitektur, kostum era, dan atmosfer sejarah paling autentik.',
    reasonEn: 'IMAX 65mm large-format scale delivers authentic historical eras, period textiles, and grand atmosphere.',
  },
  stickman: {
    styleId: 'stickman',
    alternatives: ['2d_cartoon', 'motion_explainer'],
    reasonId: 'Figur stik kontras tinggi memaksimalkan kecepatan komedi & retensi penonton medsos.',
    reasonEn: 'High-contrast minimalist stickman maximizes punchy comedic pacing and short-form retention.',
  },
  'relatable-animated': {
    styleId: '3d_animation',
    alternatives: ['korean_webtoon', '2d_cartoon'],
    reasonId: 'Karakter animasi 3D ekspresif sangat kuat menangkap kebiasaan & ekspresi canggung sehari-hari.',
    reasonEn: 'Expressive 3D characters capture relatable daily habits and awkward reactions vividly.',
  },
  microdrama: MICRODRAMA_STYLE_RECOMMENDATION,
  'what-if': {
    styleId: 'imax_epic_historical',
    alternatives: ['cinematic_realistic', 'motion_explainer'],
    reasonId: 'Sinema skala besar IMAX 65mm memvisualisasikan simulasi sebab-akibat peradaban & planet tanpa teks grafik rusak.',
    reasonEn: 'Monumental IMAX 65mm visuals simulate planetary and civilizational cascades without garbled chart text.',
  },
  'ai-transformation': {
    styleId: 'cinematic_realistic',
    alternatives: ['dark_editorial_3d', 'imax_epic_historical'],
    reasonId: 'Fotorealisme terkunci menjaga detail tekstur Before-vs-After AI 4K tetap tajam dan meyakinkan.',
    reasonEn: 'Locked photorealistic framing keeps 4K AI before-and-after transformations crisp and seamless.',
  },
  'miniature-giant': {
    styleId: 'isometric_diorama',
    alternatives: ['macro_asmr_culinary', 'imax_epic_historical'],
    reasonId: 'Optik tilt-shift miniatur & kedalaman makro menonjolkan kontras skala mikro-raksasa secara nyata.',
    reasonEn: 'Tilt-shift miniature optics emphasize dramatic micro-vs-giant scale contrasts.',
  },
  'fantasy-mythology': {
    styleId: 'surreal_fantasy',
    alternatives: ['imax_epic_historical', 'anime'],
    reasonId: 'Cahaya volumetrik sakral & atmosfer fantasi menghidupkan legenda Nusantara serta mitologi dunia.',
    reasonEn: 'Mythic volumetric lighting and ethereal atmosphere bring folklore and legends to life.',
  },
  'satisfying-restoration': {
    styleId: 'macro_asmr_culinary',
    alternatives: ['documentary_realism', 'cinematic_realistic'],
    reasonId: 'Lensa makro 100mm berkecepatan tinggi menangkap pengelupasan karat, busa, dan kilap restorasi ASMR.',
    reasonEn: '100mm high-speed macro optics capture crisp rust removal, foam, and tactile ASMR restoration.',
  },
  'scenic-aesthetic': {
    styleId: 'quiet_luxury_editorial',
    alternatives: ['cinematic_realistic', 'anime_ghibli'],
    reasonId: 'Cahaya pagi lembut & komposisi editorial tenang menciptakan visual healing berkelas tinggi.',
    reasonEn: 'Soft diffused morning light and serene editorial framing craft calming aesthetic visuals.',
  },
  'kids-animation': {
    styleId: 'stylized',
    alternatives: ['3d_animation', 'paper_felt_craft'],
    reasonId: 'Karakter 3D bergaya Pixar bermata ekspresif paling aman, hangat, dan disukai anak-anak.',
    reasonEn: 'Pixar-style 3D characters with warm lighting appeal best to kids and family audiences.',
  },
  'educational-facts': {
    styleId: 'motion_explainer',
    alternatives: ['macro_asmr_culinary', 'cinematic_realistic'],
    reasonId: 'Visualisasi 2.5D ala Kurzgesagt membedah mekanisme sains & fakta mencengangkan dengan jernih.',
    reasonEn: 'Clean 2.5D visual metaphors clarify counter-intuitive science and educational facts.',
  },
  'mystery-horror': {
    styleId: 'dark_noir_mystery',
    alternatives: ['cinematic_realistic', 'ugc_handheld'],
    reasonId: 'Bayangan chiaroscuro low-key & kabut malam membangun ketegangan psikologis tanpa jumpscare murahan.',
    reasonEn: 'Low-key chiaroscuro shadows and mist build psychological suspense organically.',
  },
  'animal-pet': {
    styleId: 'cinematic_realistic',
    alternatives: ['stylized', 'documentary_realism'],
    reasonId: 'Fotorealisme sejajar mata hewan menangkap ekspresi alami & detail bulu peliharaan secara hidup.',
    reasonEn: 'Eye-level photorealism captures authentic pet expressions and lifelike fur textures.',
  },
  'comedy-meme': {
    styleId: 'ugc_handheld',
    alternatives: ['2d_cartoon', 'cinematic_realistic'],
    reasonId: 'Kamera smartphone spontan membuat ekspresi deadpan & sketsa komedi harian langsung terasa relate.',
    reasonEn: 'Candid smartphone framing makes deadpan comedy and relatable sketches hit harder.',
  },
  'food-imagination': {
    styleId: 'macro_asmr_culinary',
    alternatives: ['cinematic_realistic', 'anime_ghibli'],
    reasonId: 'Makro kuliner 100mm menonjolkan uap panas, kilau saus, dan tekstur renyah tanpa kesan plastik CGI.',
    reasonEn: '100mm culinary macro highlights rising steam, rich glaze, and organic crunch without plastic CGI.',
  },
  'product-story': {
    styleId: 'quiet_luxury_editorial',
    alternatives: ['3d_product_commercial', 'cinematic_realistic'],
    reasonId: 'Estetika Quiet Luxury Editorial menampilkan busana & produk brand secara premium dan modern.',
    reasonEn: 'Quiet Luxury Editorial showcases fashion and brand products with refined modern taste.',
  },
  'affiliate-marketing': {
    styleId: 'ugc_handheld',
    alternatives: ['quiet_luxury_editorial', '3d_product_commercial'],
    reasonId: 'Format review tangan pertama kamera HP terbukti menghasilkan kepercayaan & konversi keranjang tertinggi.',
    reasonEn: 'First-person smartphone UGC drives the highest buyer trust and checkout conversion.',
  },
  'howto-cooking': {
    styleId: 'macro_asmr_culinary',
    alternatives: ['ugc_handheld', 'documentary_realism'],
    reasonId: 'Sudut makro dapur bersih memperjelas takaran bahan, desis wajan, dan tekstur matang anti-gagal.',
    reasonEn: 'Crisp culinary macro clarifies ingredients, pan sizzle, and appetizing finished textures.',
  },
  'howto-diy': {
    styleId: 'documentary_realism',
    alternatives: ['cinematic_realistic', 'paper_felt_craft'],
    reasonId: 'Realisme meja kerja jernih memperlihatkan tangan asli, perkakas, dan sambungan DIY secara akurat.',
    reasonEn: 'Crisp workbench realism shows real hands, tools, and functional DIY joints clearly.',
  },
  'howto-survival': {
    styleId: 'documentary_realism',
    alternatives: ['cinematic_realistic', 'ugc_handheld'],
    reasonId: 'Cahaya alam terbuka autentik menjaga kredibilitas teknik survival dan kesiapsiagaan lapangan.',
    reasonEn: 'Natural outdoor daylight preserves authentic field survival and bushcraft clarity.',
  },
  'howto-gardening': {
    styleId: 'documentary_realism',
    alternatives: ['macro_asmr_culinary', 'quiet_luxury_editorial'],
    reasonId: 'Cahaya matahari pagi alami menampilkan tekstur tanah, akar stek, dan daun segar secara nyata (bukan kartun).',
    reasonEn: 'Natural morning daylight renders real soil, healthy roots, and fresh leaves accurately.',
  },
  'howto-science': {
    styleId: 'macro_asmr_culinary',
    alternatives: ['cinematic_realistic', 'motion_explainer'],
    reasonId: 'Lensa makro slow-motion menangkap reaksi fluida, tekanan udara, dan pembiasan optik secara memukau.',
    reasonEn: 'High-speed macro optics capture fluid physics, refraction, and experiments vividly.',
  },
  'howto-productivity': {
    styleId: 'quiet_luxury_editorial',
    alternatives: ['minimalist_faceless', 'dark_editorial_3d'],
    reasonId: 'Desk-setup hangat minimalis menciptakan atmosfer fokus kerja tenang yang memicu tombol Save.',
    reasonEn: 'Warm minimalist desk editorial evokes calm deep-work focus that drives bookmarks.',
  },
};

const SUBCATEGORY_STYLE_MAP: Record<string, Omit<CategoryRecommendationRule, 'alternatives'> & { alternatives?: [VisualStyle, VisualStyle] }> = {
  'time-travel-nostalgia': {
    styleId: 'y2k_minidv',
    alternatives: ['vintage_35mm', 'cinematic_realistic'],
    reasonId: 'MiniDV / digicam awal 2000-an menghadirkan nostalgia era 90an–2000an secara otentik.',
    reasonEn: 'MiniDV camcorder aesthetics authentically capture 90s–2000s pop nostalgia.',
  },
  'time-travel-future': {
    styleId: 'dark_editorial_3d',
    alternatives: ['cinematic_realistic', 'imax_epic_historical'],
    reasonId: 'Visual 3D editorial gelap futuristik pas untuk skenario peradaban masa depan & sci-fi.',
    reasonEn: 'Futuristic dark editorial 3D fits sci-fi and future-era scenarios.',
  },
  'stickman-action': {
    styleId: 'stickman',
    alternatives: ['2d_cartoon', 'anime'],
    reasonId: 'Figur stik 2D kontras tinggi dengan garis kecepatan menjaga identitas Stickman tetap autentik pada adegan aksi non-grafis.',
    reasonEn: 'High-contrast 2D stick figures with clean speedlines preserve authentic Stickman identity during non-graphic action.',
  },
  'microdrama-thriller': {
    styleId: 'dark_noir_mystery',
    alternatives: ['cinematic_realistic', 'korean_webtoon'],
    reasonId: 'Pencahayaan neo-noir kontras tinggi memperkuat tensi thriller psikologis.',
    reasonEn: 'High-contrast neo-noir lighting intensifies psychological thriller suspense.',
  },
  'microdrama-romance': {
    styleId: 'korean_webtoon',
    alternatives: ['cinematic_realistic', 'quiet_luxury_editorial'],
    reasonId: 'Ilustrasi Korean Webtoon modern sangat populer untuk drama romansa & dilema baper di medsos.',
    reasonEn: 'Modern Korean Webtoon aesthetics excel at emotional romance microdramas.',
  },
  'what-if-technology': {
    styleId: 'dark_editorial_3d',
    alternatives: ['motion_explainer', 'cinematic_realistic'],
    reasonId: 'Visual 3D glassmorphism cocok membahas masa depan AI, robotik, dan teknologi.',
    reasonEn: '3D glassmorphism fits future AI, robotics, and technology simulations.',
  },
  'food-fantasy': {
    styleId: 'anime_ghibli',
    alternatives: ['macro_asmr_culinary', 'surreal_fantasy'],
    reasonId: 'Gaya Ghibli membuat kreasi makanan imajinatif terlihat hangat, berkilau, dan ikonik.',
    reasonEn: 'Studio Ghibli warmth makes imaginative fantasy food look iconic and appetizing.',
  },
  'product-unboxing-dynamic': {
    styleId: 'dark_editorial_3d',
    alternatives: ['3d_product_commercial', 'ugc_handheld'],
    reasonId: 'Latar gelap 3D glassmorphism membuat unboxing gadget & produk modern tampak premium.',
    reasonEn: 'Dark 3D glassmorphism elevates gadget and tech unboxing shots.',
  },
  'product-fashion-lookbook': {
    styleId: 'quiet_luxury_editorial',
    alternatives: ['cinematic_realistic', 'vintage_35mm'],
    reasonId: 'Quiet Luxury Editorial menjaga warna kain & potongan busana OUTFIT 3QV tampil berkelas.',
    reasonEn: 'Quiet Luxury Editorial preserves authentic fabric drape and lookbook elegance.',
  },
};

interface TopicRule {
  keywords: RegExp;
  styleId: VisualStyle;
  reasonId: string;
  reasonEn: string;
}

const TOPIC_KEYWORD_RULES: TopicRule[] = [
  {
    keywords: /\b(ugc|tiktok\s*shop|shopee|keranjang\s*kuning|affiliate|review\s*jujur|testimoni)\b/i,
    styleId: 'ugc_handheld',
    reasonId: 'Topik mengarah ke review/UGC — gaya kamera HP handheld memaksimalkan kepercayaan audiens.',
    reasonEn: 'Topic signals UGC/review — raw smartphone handheld look maximizes viewer trust.',
  },
  {
    keywords: /\b(webtoon|manhwa|drakor|romansa\s*kantor|oppa|komik\s*korea)\b/i,
    styleId: 'korean_webtoon',
    reasonId: 'Topik bernuansa romansa/cerita Webtoon — Korean Webtoon Illustration sangat digemari di Reels & TikTok.',
    reasonEn: 'Topic matches Korean Webtoon / Manhwa digital storytelling aesthetics.',
  },
  {
    keywords: /\b(asmr|lelehan|renyah|crispy|sizzle|kuliner\s*makro|karat|restorasi\s*detail)\b/i,
    styleId: 'macro_asmr_culinary',
    reasonId: 'Topik menonjolkan detail sensorik dekat — Macro ASMR & Culinary 100mm memperkuat tekstur & uap.',
    reasonEn: 'Topic emphasizes sensory detail — 100mm Macro ASMR maximizes tactile realism.',
  },
  {
    keywords: /\b(quiet\s*luxury|minimalis\s*elegan|editorial\s*fashion|lookbook|linen|kinfolk|ootd\s*premium)\b/i,
    styleId: 'quiet_luxury_editorial',
    reasonId: 'Topik bergaya lifestyle/fashion berkelas — Quiet Luxury Editorial memberi tampilan bersih & mahal.',
    reasonEn: 'Topic signals refined fashion/lifestyle — Quiet Luxury Editorial delivers clean elegance.',
  },
  {
    keywords: /\b(majapahit|sunda\s*kelapa|kerajaan\s*kuno|kolosal|peradaban\s*kuno|imax|sejarah\s*epik)\b/i,
    styleId: 'imax_epic_historical',
    reasonId: 'Topik sejarah/peradaban kolosal — IMAX 65mm Epic menghadirkan skala sinema paling megah.',
    reasonEn: 'Topic signals epic history — IMAX 65mm cinematography delivers monumental scale.',
  },
  {
    keywords: /\b(horor|horror|misteri|mystery|hantu|kriminal|true\s*crime|detektif|thriller|pembunuhan|seram|angker)\b/i,
    styleId: 'dark_noir_mystery',
    reasonId: 'Topik bernuansa misteri/thriller — gaya Dark Atmospheric Noir membangun ketegangan visual.',
    reasonEn: 'Topic signals mystery/thriller — Dark Atmospheric Noir builds suspense.',
  },
  {
    keywords: /\b(infografis|data|statistik|saham|investasi|keuangan|finansial|ekonomi|saas|kurzgesagt)\b/i,
    styleId: 'motion_explainer',
    reasonId: 'Topik berbasis data/edukasi/bisnis — Motion Graphic Explainer paling efektif menjelaskan konsep.',
    reasonEn: 'Topic involves data/business/explainer — Motion Graphic Explainer maximizes clarity.',
  },
  {
    keywords: /\b(y2k|2000an|90an|jadul|nostalgia|vhs|minidv|camcorder|digicam)\b/i,
    styleId: 'y2k_minidv',
    reasonId: 'Topik bernuansa nostalgia 2000-an — gaya Y2K MiniDV Camcorder paling otentik.',
    reasonEn: 'Topic signals 2000s nostalgia — Y2K MiniDV Camcorder delivers authentic retro vibes.',
  },
  {
    keywords: /\b(spiderverse|spider-verse|komik\s*aksi|halftone|superhero|multiverse|cyberpunk\s*action)\b/i,
    styleId: 'spiderverse_halftone',
    reasonId: 'Topik bergaya komik/aksi dinamis — Spider-Verse 2.5D Halftone memberi energi visual maksimal.',
    reasonEn: 'Topic signals stylized comic action — Spider-Verse 2.5D Halftone pops on screen.',
  },
  {
    keywords: /\b(miniatur|isometrik|isometric|diorama|tilt-shift|liliput)\b/i,
    styleId: 'isometric_diorama',
    reasonId: 'Topik skala miniatur/ruang isometrik — Cozy Isometric Diorama terasa hangat dan memikat.',
    reasonEn: 'Topic signals miniature/room scale — Cozy Isometric Diorama creates instant charm.',
  },
  {
    keywords: /\b(origami|felt|flanel|papercraft|potongan\s*kertas|dongeng\s*kertas)\b/i,
    styleId: 'paper_felt_craft',
    reasonId: 'Topik kerajinan kertas/flanel — Paper Cutout & Felt Craft memberi tekstur buatan tangan yang unik.',
    reasonEn: 'Topic signals papercraft/felt — Paper Cutout & Felt Craft adds tactile handmade appeal.',
  },
  {
    keywords: /\b(ghibli|anime\s*klasik|makanan\s*anime)\b/i,
    styleId: 'anime_ghibli',
    reasonId: 'Topik puitis/kuliner anime — Studio Ghibli Anime menghadirkan kehangatan cat air klasik.',
    reasonEn: 'Topic signals serene anime aesthetics — Studio Ghibli Anime brings classic warmth.',
  },
  {
    keywords: /\b(shonen|anime\s*aksi|pertarungan\s*pedang|jurus|isekai)\b/i,
    styleId: 'anime',
    reasonId: 'Topik aksi anime — Modern Shonen Anime memberi garis tajam dan dinamika kamera tinggi.',
    reasonEn: 'Topic signals anime action — Modern Shonen Anime brings sharp cel-shaded dynamics.',
  },
  {
    keywords: /\b(clay|claymation|plastisin|stop-motion|stop\s*motion)\b/i,
    styleId: 'claymation',
    reasonId: 'Topik stop-motion/clay — tekstur plastisin handmade memberi ciri khas unik di feed.',
    reasonEn: 'Topic signals stop-motion — tactile plasticine claymation stands out immediately.',
  },
  {
    keywords: /\b(stickman|figur\s*stik)\b/i,
    styleId: 'stickman',
    reasonId: 'Topik stickman — gaya Stickman Minimalist menjaga fokus cerita cepat dan lucu.',
    reasonEn: 'Topic signals stickman — Stickman Minimalist keeps comedic pacing sharp.',
  },
  {
    keywords: /\b(parfum|botol\s*mewah|iklan\s*3d|commercial\s*podium|jam\s*tangan\s*mewah)\b/i,
    styleId: '3d_product_commercial',
    reasonId: 'Topik iklan produk studio — Glossy 3D Product Commercial menampilkan refleksi studio berkelas.',
    reasonEn: 'Topic signals luxury studio product ad — Glossy 3D Product Commercial delivers studio polish.',
  },
];

function dedupeAlternatives(primary: VisualStyle, candidates: VisualStyle[]): VisualStyle[] {
  const out: VisualStyle[] = [];
  for (const c of candidates) {
    if (c !== primary && !out.includes(c)) {
      out.push(c);
    }
    if (out.length >= 2) break;
  }
  if (out.length < 2 && primary !== 'cinematic_realistic' && !out.includes('cinematic_realistic')) {
    out.push('cinematic_realistic');
  }
  if (out.length < 2 && primary !== 'ugc_handheld' && !out.includes('ugc_handheld')) {
    out.push('ugc_handheld');
  }
  return out.slice(0, 2);
}

export function recommendVisualStyle(params: {
  categoryId: string;
  subcategoryId?: string;
  topic?: string;
}): VisualStyleRecommendation {
  const normalizedCategoryId = normalizeCategoryId(params.categoryId);
  // Microdrama always recommends its dedicated style; older styles and the previous
  // subcategory-specific picks stay available when the creator chooses them manually.
  if (normalizedCategoryId === 'microdrama') {
    return {
      ...MICRODRAMA_STYLE_RECOMMENDATION,
      source: 'category',
    };
  }
  const catRule = CATEGORY_STYLE_MAP[normalizedCategoryId];
  const baseAlts: VisualStyle[] = catRule
    ? [catRule.styleId, ...catRule.alternatives]
    : ['cinematic_realistic', 'quiet_luxury_editorial', 'ugc_handheld'];

  const trimmedTopic = (params.topic || '').trim();
  if (trimmedTopic.length >= 4) {
    for (const rule of TOPIC_KEYWORD_RULES) {
      if (rule.keywords.test(trimmedTopic) && rule.styleId === catRule?.styleId) {
        return {
          styleId: rule.styleId,
          alternatives: dedupeAlternatives(rule.styleId, baseAlts),
          source: 'topic',
          reasonId: rule.reasonId,
          reasonEn: rule.reasonEn,
        };
      }
    }
  }

  if (params.subcategoryId && Object.hasOwn(webSubcategories[normalizedCategoryId] || {},params.subcategoryId) && SUBCATEGORY_STYLE_MAP[params.subcategoryId]) {
    const subRule = SUBCATEGORY_STYLE_MAP[params.subcategoryId];
    return {
      styleId: subRule.styleId,
      alternatives: dedupeAlternatives(
        subRule.styleId,
        subRule.alternatives ? [...subRule.alternatives, ...baseAlts] : baseAlts
      ),
      source: 'subcategory',
      reasonId: subRule.reasonId,
      reasonEn: subRule.reasonEn,
    };
  }

  if (catRule) {
    return {
      styleId: catRule.styleId,
      alternatives: dedupeAlternatives(catRule.styleId, catRule.alternatives),
      source: 'category',
      reasonId: catRule.reasonId,
      reasonEn: catRule.reasonEn,
    };
  }

  return {
    styleId: 'cinematic_realistic',
    alternatives: ['quiet_luxury_editorial', 'ugc_handheld'],
    source: 'category',
    reasonId: 'Gaya sinematik realistis 35mm menjadi standar serbaguna dengan retensi visual tinggi.',
    reasonEn: '35mm cinematic realism is a versatile baseline with strong visual retention.',
  };
}
