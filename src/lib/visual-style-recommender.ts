import type { VisualStyle } from '@/types';

export interface VisualStyleRecommendation {
  styleId: VisualStyle;
  source: 'topic' | 'subcategory' | 'category';
  reasonId: string;
  reasonEn: string;
}

interface CategoryRecommendationRule {
  styleId: VisualStyle;
  reasonId: string;
  reasonEn: string;
}

const CATEGORY_STYLE_MAP: Record<string, CategoryRecommendationRule> = {
  'time-travel': {
    styleId: 'cinematic_realistic',
    reasonId: 'Realisme sinematik 35mm memberi bobot sejarah yang meyakinkan untuk perjalanan lintas era.',
    reasonEn: '35mm cinematic realism gives historical weight and immersion across eras.',
  },
  stickman: {
    styleId: 'stickman',
    reasonId: 'Format figur stik kontras tinggi memaksimalkan komedi cepat & retensi penonton medsos.',
    reasonEn: 'High-contrast minimalist stickman maximizes punchy pacing and short-form retention.',
  },
  'pov-experience': {
    styleId: 'ugc_handheld',
    reasonId: 'Kamera handheld POV terasa autentik seperti rekaman langsung dari sudut pandang orang pertama.',
    reasonEn: 'Raw handheld POV feels authentic and immediate from a first-person perspective.',
  },
  'relatable-animated': {
    styleId: '3d_animation',
    reasonId: 'Karakter 3D ekspresif paling kuat menangkap emosi canggung & momen relatable sehari-hari.',
    reasonEn: 'Expressive 3D characters capture awkward everyday emotions with high engagement.',
  },
  microdrama: {
    styleId: 'cinematic_realistic',
    reasonId: 'Pencahayaan sinematik & depth-of-field dangkal memperkuat konflik emosional microdrama.',
    reasonEn: 'Cinematic lighting and shallow depth of field elevate emotional microdrama tension.',
  },
  'what-if': {
    styleId: 'motion_explainer',
    reasonId: 'Motion-graphic explainer 2.5D ideal untuk membedah sebab-akibat spekulatif ala Kurzgesagt.',
    reasonEn: '2.5D motion-graphic explainer clearly visualizes speculative cause-and-effect chains.',
  },
  'ai-transformation': {
    styleId: 'dark_editorial_3d',
    reasonId: 'Kontras gelap editorial 3D menonjolkan efek transformasi before-after AI secara futuristik.',
    reasonEn: 'Dark editorial 3D contrast spotlights futuristic AI before-after transformations.',
  },
  'miniature-giant': {
    styleId: 'isometric_diorama',
    reasonId: 'Efek tilt-shift miniatur isometrik membuat skala mikro-makro terlihat nyata dan memukau.',
    reasonEn: 'Isometric tilt-shift miniature optics make micro-macro scale shifts feel tangible.',
  },
  'fantasy-mythology': {
    styleId: 'surreal_fantasy',
    reasonId: 'Atmosfer fantasi ethereal & cahaya magis menghidupkan legenda serta mitologi epik.',
    reasonEn: 'Ethereal fantasy lighting and bioluminescent depth bring legends and myths to life.',
  },
  'satisfying-restoration': {
    styleId: 'documentary_realism',
    reasonId: 'Detail tekstur alami tanpa filter memperlihatkan proses restorasi & pembersihan secara memuaskan.',
    reasonEn: 'Unfiltered natural textures showcase satisfying restoration and deep-clean details.',
  },
  'scenic-aesthetic': {
    styleId: 'anime_ghibli',
    reasonId: 'Palet cat air lembut dan cahaya hangat memberi efek relaksasi visual yang kuat.',
    reasonEn: 'Soft watercolor palettes and dappled sunlight create calming scenic aesthetics.',
  },
  'kids-animation': {
    styleId: 'stylized',
    reasonId: 'Desain karakter 3D ramah & mata ekspresif paling disukai audiens anak dan keluarga.',
    reasonEn: 'Friendly stylized 3D characters with expressive eyes appeal best to kids and families.',
  },
  'educational-facts': {
    styleId: 'motion_explainer',
    reasonId: 'Infografis motion 2.5D memudahkan penyampaian fakta, angka, dan konsep sains secara cepat.',
    reasonEn: '2.5D infographic motion delivers facts, data, and science concepts with high clarity.',
  },
  'mystery-horror': {
    styleId: 'dark_noir_mystery',
    reasonId: 'Bayangan chiaroscuro neo-noir & kabut malam membangun ketegangan misteri secara instan.',
    reasonEn: 'Neo-noir chiaroscuro shadows and night mist build instant mystery suspense.',
  },
  'animal-pet': {
    styleId: '3d_animation',
    reasonId: 'Animasi 3D ekspresif ideal untuk menampilkan POV dan tingkah lucu hewan peliharaan.',
    reasonEn: 'Expressive 3D animation brings adorable pet POVs and reactions to life.',
  },
  'comedy-meme': {
    styleId: '2d_cartoon',
    reasonId: 'Garis tegas & ekspresi kartun 2D yang dilebih-lebihkan memaksimalkan punchline komedi.',
    reasonEn: 'Bold 2D cartoon outlines and exaggerated expressions amplify comedic punchlines.',
  },
  'social-relationship': {
    styleId: 'ugc_handheld',
    reasonId: 'Gaya kamera natural handheld membuat cerita hubungan & curhat terasa dekat dan jujur.',
    reasonEn: 'Natural handheld framing makes relationship stories feel intimate and honest.',
  },
  'challenges-journey': {
    styleId: 'documentary_realism',
    reasonId: 'Visual dokumenter lapangan menjaga kredibilitas perjalanan & tantangan nyata kreator.',
    reasonEn: 'Field documentary realism keeps creator challenges and progress credible.',
  },
  'food-imagination': {
    styleId: '3d_product_commercial',
    reasonId: 'Pencahayaan studio komersial menonjolkan tekstur mengkilap, uap, dan detail kuliner menggoda.',
    reasonEn: 'Studio commercial lighting highlights glossy textures, steam, and appetizing food detail.',
  },
  'product-story': {
    styleId: '3d_product_commercial',
    reasonId: 'Look studio 3D komersial memberi kesan premium dan elegan untuk narasi produk & brand.',
    reasonEn: 'Glossy 3D commercial studio lighting gives brand and product stories a premium look.',
  },
  'affiliate-marketing': {
    styleId: 'ugc_handheld',
    reasonId: 'Format UGC kamera HP alami terbukti paling tinggi konversinya untuk review & keranjang kuning.',
    reasonEn: 'Raw smartphone UGC look drives the highest trust and conversion for affiliate reviews.',
  },
  'howto-cooking': {
    styleId: 'ugc_handheld',
    reasonId: 'Sudut kamera natural ala dapur rumah membuat resep viral terasa mudah diikuti penonton.',
    reasonEn: 'Natural home-kitchen handheld framing makes viral recipes feel effortless to follow.',
  },
  'howto-diy': {
    styleId: 'paper_felt_craft',
    reasonId: 'Estetika kerajinan tangan taktil cocok untuk proyek DIY, upcycling, dan dekorasi kreatif.',
    reasonEn: 'Tactile craft aesthetics fit DIY builds, upcycling, and creative handmade projects.',
  },
  'howto-survival': {
    styleId: 'documentary_realism',
    reasonId: 'Cahaya alam apa adanya menjaga keaslian tutorial bushcraft dan survival di alam terbuka.',
    reasonEn: 'Unpolished natural daylight keeps outdoor survival and bushcraft tutorials authentic.',
  },
  'howto-repair': {
    styleId: 'documentary_realism',
    reasonId: 'Fokus tajam dokumenter memperlihatkan langkah perbaikan dan detailing secara jelas.',
    reasonEn: 'Crisp documentary realism keeps repair and detailing steps clear and practical.',
  },
  'howto-home-hacks': {
    styleId: 'ugc_handheld',
    reasonId: 'Gaya rekaman rumah tangga sehari-hari terasa praktis dan langsung relevan bagi penonton.',
    reasonEn: 'Everyday smartphone home framing makes household hacks feel immediately relatable.',
  },
  'howto-gardening': {
    styleId: 'anime_ghibli',
    reasonId: 'Nuansa hijau subur dan cahaya matahari lembut membuat konten tanaman terasa menenangkan.',
    reasonEn: 'Lush botanical palettes and soft sunlight make gardening tutorials feel soothing.',
  },
  'howto-outdoor': {
    styleId: 'documentary_realism',
    reasonId: 'Visual dokumenter lapangan paling pas untuk simpul kemping, hiking, dan petualangan.',
    reasonEn: 'Field documentary realism fits camping knots, trailcraft, and outdoor adventures.',
  },
  'howto-science': {
    styleId: 'isometric_diorama',
    reasonId: 'Diorama isometrik & visual eksperimen bersih mempermudah penonton memahami fenomena sains.',
    reasonEn: 'Clean isometric diorama visuals make physics and chemistry experiments easy to grasp.',
  },
  'howto-art': {
    styleId: 'paper_felt_craft',
    reasonId: 'Tekstur kertas & bahan seni fisik memberi inspirasi taktil untuk tutorial gambar & kerajinan.',
    reasonEn: 'Physical paper and craft textures inspire tactile art and drawing tutorials.',
  },
  'howto-productivity': {
    styleId: 'dark_editorial_3d',
    reasonId: 'Estetika editorial gelap 3D glassmorphism sangat populer untuk konten produktivitas & tech 2026.',
    reasonEn: 'Dark editorial 3D glassmorphism matches 2026 productivity and workflow aesthetics.',
  },
};

const SUBCATEGORY_STYLE_MAP: Record<string, CategoryRecommendationRule> = {
  'time-travel-nostalgia': {
    styleId: 'y2k_minidv',
    reasonId: 'MiniDV / kamera 2000-an menghadirkan nostalgia era 90an–2000an secara otentik.',
    reasonEn: 'MiniDV camcorder aesthetics authentically capture 90s–2000s nostalgia.',
  },
  'time-travel-future': {
    styleId: 'dark_editorial_3d',
    reasonId: 'Visual 3D editorial gelap futuristik pas untuk skenario masa depan & sci-fi.',
    reasonEn: 'Futuristic dark editorial 3D fits sci-fi and future-era scenarios.',
  },
  'stickman-action': {
    styleId: 'spiderverse_halftone',
    reasonId: 'Efek komik 2.5D halftone memberi energi aksi dinamis pada pertarungan epik.',
    reasonEn: '2.5D comic halftone shading injects kinetic energy into action sequences.',
  },
  'microdrama-thriller': {
    styleId: 'dark_noir_mystery',
    reasonId: 'Pencahayaan neo-noir kontras tinggi memperkuat tensi thriller psikologis.',
    reasonEn: 'High-contrast neo-noir lighting intensifies psychological thriller suspense.',
  },
  'what-if-technology': {
    styleId: 'dark_editorial_3d',
    reasonId: 'Visual 3D glassmorphism cocok membahas dominasi AI, robotik, dan teknologi masa depan.',
    reasonEn: '3D glassmorphism fits future AI, robotics, and technology simulations.',
  },
  'food-fantasy': {
    styleId: 'anime_ghibli',
    reasonId: 'Gaya Ghibli membuat makanan anime terlihat hangat, berkilau, dan menggugah selera.',
    reasonEn: 'Studio Ghibli warmth makes fictional anime food look iconic and appetizing.',
  },
  'product-unboxing-dynamic': {
    styleId: 'dark_editorial_3d',
    reasonId: 'Latar gelap 3D glassmorphism membuat unboxing gadget & produk modern tampak premium.',
    reasonEn: 'Dark 3D glassmorphism elevates futuristic and gadget unboxing shots.',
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
    keywords: /\b(ugc|tiktok\s*shop|shopee|keranjang\s*kuning|affiliate|review\s*jujur|skincare|serum|unboxing|testimoni)\b/i,
    styleId: 'ugc_handheld',
    reasonId: 'Topik mengarah ke review/UGC — gaya kamera HP handheld memaksimalkan kepercayaan audiens.',
    reasonEn: 'Topic signals UGC/review — raw smartphone handheld look maximizes viewer trust.',
  },
  {
    keywords: /\b(horor|horror|misteri|mystery|hantu|kriminal|true\s*crime|detektif|thriller|pembunuhan|seram|angker)\b/i,
    styleId: 'dark_noir_mystery',
    reasonId: 'Topik bernuansa misteri/thriller — gaya Dark Atmospheric Noir membangun ketegangan visual.',
    reasonEn: 'Topic signals mystery/thriller — Dark Atmospheric Noir builds suspense.',
  },
  {
    keywords: /\b(infografis|data|statistik|saham|investasi|keuangan|finansial|ekonomi|bisnis|saas|ai\s*agent|produktivitas|kurzgesagt)\b/i,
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
    keywords: /\b(spiderverse|spider-verse|komik|comic|halftone|superhero|multiverse|cyberpunk\s*action)\b/i,
    styleId: 'spiderverse_halftone',
    reasonId: 'Topik bergaya komik/aksi dinamis — Spider-Verse 2.5D Halftone memberi energi visual maksimal.',
    reasonEn: 'Topic signals stylized comic action — Spider-Verse 2.5D Halftone pops on screen.',
  },
  {
    keywords: /\b(miniatur|isometrik|isometric|diorama|tilt-shift|liliput|kamar\s*estetik|setup\s*meja)\b/i,
    styleId: 'isometric_diorama',
    reasonId: 'Topik skala miniatur/ruang isometrik — Cozy Isometric Diorama terasa hangat dan memikat.',
    reasonEn: 'Topic signals miniature/room scale — Cozy Isometric Diorama creates instant charm.',
  },
  {
    keywords: /\b(paper|kertas|origami|felt|flanel|kerajinan|craft|storybook|dongeng\s*anak)\b/i,
    styleId: 'paper_felt_craft',
    reasonId: 'Topik kerajinan/storybook — Paper Cutout & Felt Craft memberi tekstur buatan tangan yang unik.',
    reasonEn: 'Topic signals craft/storybook — Paper Cutout & Felt Craft adds tactile handmade appeal.',
  },
  {
    keywords: /\b(ghibli|anime\s*klasik|desa\s*tenang|alam\s*damai|makanan\s*anime)\b/i,
    styleId: 'anime_ghibli',
    reasonId: 'Topik puitis/alam/kuliner anime — Studio Ghibli Anime menghadirkan kehangatan cat air klasik.',
    reasonEn: 'Topic signals serene nature/anime food — Studio Ghibli Anime brings classic warmth.',
  },
  {
    keywords: /\b(shonen|anime|pertarungan|pedang|jurus|isekai)\b/i,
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
    keywords: /\b(parfum|skincare\s*mewah|botol|iklan\s*produk|commercial|kopi\s*premium|jam\s*tangan)\b/i,
    styleId: '3d_product_commercial',
    reasonId: 'Topik iklan produk — Glossy 3D Product Commercial menampilkan refleksi studio berkelas.',
    reasonEn: 'Topic signals product ad — Glossy 3D Product Commercial delivers studio luxury.',
  },
];

export function recommendVisualStyle(params: {
  categoryId: string;
  subcategoryId?: string;
  topic?: string;
}): VisualStyleRecommendation {
  const trimmedTopic = (params.topic || '').trim();
  if (trimmedTopic.length >= 4) {
    for (const rule of TOPIC_KEYWORD_RULES) {
      if (rule.keywords.test(trimmedTopic)) {
        return {
          styleId: rule.styleId,
          source: 'topic',
          reasonId: rule.reasonId,
          reasonEn: rule.reasonEn,
        };
      }
    }
  }

  if (params.subcategoryId && SUBCATEGORY_STYLE_MAP[params.subcategoryId]) {
    const subRule = SUBCATEGORY_STYLE_MAP[params.subcategoryId];
    return {
      styleId: subRule.styleId,
      source: 'subcategory',
      reasonId: subRule.reasonId,
      reasonEn: subRule.reasonEn,
    };
  }

  const catRule = CATEGORY_STYLE_MAP[params.categoryId];
  if (catRule) {
    return {
      styleId: catRule.styleId,
      source: 'category',
      reasonId: catRule.reasonId,
      reasonEn: catRule.reasonEn,
    };
  }

  return {
    styleId: 'cinematic_realistic',
    source: 'category',
    reasonId: 'Gaya sinematik realistis 35mm menjadi standar serbaguna dengan retensi visual tinggi.',
    reasonEn: '35mm cinematic realism is a versatile baseline with strong visual retention.',
  };
}
