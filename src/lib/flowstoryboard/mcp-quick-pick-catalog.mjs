/**
 * Fixprom FlowStoryboard-Pro v2.7 — Shared 2-Level Category Groups, Auto-Recommended
 * Visual Styles (+2 Matched Alternatives), Smart Category Defaults, and Guided Step Menus
 * for ChatGPT, Claude, and Gemini Bridge Runner.
 */

import { SILENT_BY_DEFAULT_CATEGORIES } from './category-defaults.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from './visual-styles-registry.mjs';

export const MCP_ALL_31_CATEGORIES = [
  { id: 'product-story', name: 'Cerita Produk & Iklan AI', groupId: 'commercial_ad' },
  { id: 'affiliate-marketing', name: 'Affiliate & Review Produk TikTok/Shopee', groupId: 'commercial_ad' },
  { id: 'time-travel', name: 'Perjalanan Waktu & POV Sejarah', groupId: 'storytelling' },
  { id: 'stickman', name: 'Animasi Stickman', groupId: 'storytelling' },
  { id: 'pov-experience', name: 'Pengalaman POV', groupId: 'storytelling' },
  { id: 'relatable-animated', name: 'Cerita Animasi Relatable', groupId: 'storytelling' },
  { id: 'microdrama', name: 'Microdrama & Mini Seri', groupId: 'storytelling' },
  { id: 'what-if', name: 'Bagaimana Jika & Realitas Alternatif', groupId: 'storytelling' },
  { id: 'satisfying-restoration', name: 'Video Satisfying & Restorasi', groupId: 'visual_ai' },
  { id: 'miniature-giant', name: 'Dunia Miniatur & Raksasa', groupId: 'visual_ai' },
  { id: 'fantasy-mythology', name: 'Fantasi & Mitologi', groupId: 'visual_ai' },
  { id: 'ai-transformation', name: 'Transformasi AI & Before-After', groupId: 'visual_ai' },
  { id: 'scenic-aesthetic', name: 'Visual Scenic & Estetik', groupId: 'visual_ai' },
  { id: 'kids-animation', name: 'Animasi Edukasi & Cerita Anak', groupId: 'visual_ai' },
  { id: 'educational-facts', name: 'Fakta Edukatif & Rasa Ingin Tahu', groupId: 'education_mystery' },
  { id: 'mystery-horror', name: 'Misteri, Horor & Tak Terjelaskan', groupId: 'education_mystery' },
  { id: 'animal-pet', name: 'Hewan & POV Peliharaan', groupId: 'social_life' },
  { id: 'comedy-meme', name: 'Komedi, Meme & Reaksi', groupId: 'social_life' },
  { id: 'social-relationship', name: 'Kehidupan Sosial & Hubungan', groupId: 'social_life' },
  { id: 'challenges-journey', name: 'Tantangan & Perjalanan Pribadi', groupId: 'social_life' },
  { id: 'food-imagination', name: 'Makanan & Imajinasi', groupId: 'social_life' },
  { id: 'howto-cooking', name: 'Memasak & Resep Viral', groupId: 'howto' },
  { id: 'howto-diy', name: 'DIY & Kerajinan Kreatif', groupId: 'howto' },
  { id: 'howto-repair', name: 'Reparasi & Perawatan Mandiri', groupId: 'howto' },
  { id: 'howto-home-hacks', name: 'Home Hacks & Trik Rumah Tangga', groupId: 'howto' },
  { id: 'howto-gardening', name: 'Berkebun & Tanaman Hijau', groupId: 'howto' },
  { id: 'howto-survival', name: 'Survival & Alam Terbuka', groupId: 'howto' },
  { id: 'howto-outdoor', name: 'Keterampilan Outdoor & Petualangan', groupId: 'howto' },
  { id: 'howto-science', name: 'Sains & Eksperimen Visual', groupId: 'howto' },
  { id: 'howto-art', name: 'Seni, Ilustrasi & Gambar Kreatif', groupId: 'howto' },
  { id: 'howto-productivity', name: 'Produktivitas & Alur Kerja Efisien', groupId: 'howto' },
];

export const MCP_CATEGORY_GROUPS = [
  {
    id: 'commercial_ad',
    code: 'A',
    icon: '🛍️',
    title: 'Iklan Produk & Affiliate',
    shortDesc: '6 kategori produk komersial + review TikTok/Shopee',
    isCommercialGroup: true,
    categoryIds: ['product-story', 'affiliate-marketing'],
  },
  {
    id: 'storytelling',
    code: 'B',
    icon: '🎬',
    title: 'Storytelling & Hiburan Viral',
    shortDesc: 'Time Travel, Stickman, POV, Animasi Relatable, Microdrama, What-If',
    isCommercialGroup: false,
    categoryIds: [
      'time-travel',
      'stickman',
      'pov-experience',
      'relatable-animated',
      'microdrama',
      'what-if',
    ],
  },
  {
    id: 'visual_ai',
    code: 'C',
    icon: '✨',
    title: 'Visual AI, Restorasi & Animasi',
    shortDesc: 'Restorasi ASMR, Miniatur, Fantasi/Legenda, Transformasi AI, Scenic, Anak 3D',
    isCommercialGroup: false,
    categoryIds: [
      'satisfying-restoration',
      'miniature-giant',
      'fantasy-mythology',
      'ai-transformation',
      'scenic-aesthetic',
      'kids-animation',
    ],
  },
  {
    id: 'education_mystery',
    code: 'D',
    icon: '🔬',
    title: 'Edukasi, Fakta & Misteri',
    shortDesc: 'Fakta Sains Unik & Kisah Misteri / Horor Psikologis',
    isCommercialGroup: false,
    categoryIds: ['educational-facts', 'mystery-horror'],
  },
  {
    id: 'social_life',
    code: 'E',
    icon: '🐾',
    title: 'Sosial, Komedi, Hewan & Kuliner',
    shortDesc: 'POV Hewan, Komedi/Meme, Hubungan Sosial, Tantangan, Kuliner',
    isCommercialGroup: false,
    categoryIds: [
      'animal-pet',
      'comedy-meme',
      'social-relationship',
      'challenges-journey',
      'food-imagination',
    ],
  },
  {
    id: 'howto',
    code: 'F',
    icon: '🛠️',
    title: 'Tutorial & How-To Praktis',
    shortDesc: 'Masak, DIY, Reparasi, Home Hacks, Kebun, Outdoor, Sains, Seni, Produktivitas',
    isCommercialGroup: false,
    categoryIds: [
      'howto-cooking',
      'howto-diy',
      'howto-repair',
      'howto-home-hacks',
      'howto-gardening',
      'howto-survival',
      'howto-outdoor',
      'howto-science',
      'howto-art',
      'howto-productivity',
    ],
  },
];

export const MCP_PRODUCT_AD_SUBCATEGORIES = [
  {
    id: '1',
    slug: 'skincare',
    name: 'Skincare & Beauty',
    desc: 'Serum, moisturizer, kosmetik & perawatan kulit',
    styleId: '24_quiet_luxury_editorial',
    alternatives: ['01_cinematic_realistic', '23_macro_asmr_culinary'],
    reason: 'Cahaya editorial lembut menonjolkan tekstur kulit sehat & kemewahan kemasan.',
  },
  {
    id: '2',
    slug: 'fnb',
    name: 'Food & Beverage (F&B)',
    desc: 'Kopi, kuliner kemasan, minuman segar & snack',
    styleId: '23_macro_asmr_culinary',
    alternatives: ['01_cinematic_realistic', '15_ugc_handheld'],
    reason: 'Lensa makro 100mm menangkap uap, embun dingin, & tekstur menggugah selera.',
  },
  {
    id: '3',
    slug: 'gadget',
    name: 'Gadget & Elektronik',
    desc: 'Smartphone, audio, aksesoris kerja & smart home',
    styleId: '07_3d_product_commercial',
    alternatives: ['18_dark_editorial_3d', '01_cinematic_realistic'],
    reason: 'Pencahayaan studio presisi menampilkan material metal, kaca, & fitur produk.',
  },
  {
    id: '4',
    slug: 'fashion',
    name: 'Fashion & Apparel',
    desc: 'Busana, hijab, sepatu & tas (otomatis OUTFIT 3 QUARTER VIEW jika pakai model)',
    styleId: '24_quiet_luxury_editorial',
    alternatives: ['01_cinematic_realistic', '15_ugc_handheld'],
    reason: 'Editorial Quiet Luxury menjaga jatuhnya kain, warna busana, & proporsi outfit.',
  },
  {
    id: '5',
    slug: 'luxury',
    name: 'Parfum, Jam & Luxury',
    desc: 'Wewangian, perhiasan, jam tangan & koleksi eksklusif',
    styleId: '18_dark_editorial_3d',
    alternatives: ['24_quiet_luxury_editorial', '07_3d_product_commercial'],
    reason: 'Rim light dramatis menonjolkan pantulan botol kaca, kristal, dan aura mewah.',
  },
  {
    id: '6',
    slug: 'saas',
    name: 'SaaS, Aplikasi & Produk Digital',
    desc: 'Platform web, aplikasi mobile, kursus & layanan produktivitas',
    styleId: '21_motion_explainer',
    alternatives: ['24_quiet_luxury_editorial', '01_cinematic_realistic'],
    reason: 'Visual bersih modern memperjelas solusi masalah kerja & alur manfaat produk digital.',
  },
];

/**
 * Mirrors Web Studio's 31-category `CATEGORY_STYLE_MAP` using MCP `01_..26_` style IDs.
 */
export const MCP_CATEGORY_STYLE_MAP = {
  'time-travel': {
    styleId: '25_imax_epic_historical',
    alternatives: ['01_cinematic_realistic', '08_vintage_35mm'],
    reason: 'Skala kolosal IMAX 65mm menghadirkan arsitektur & atmosfer sejarah paling autentik.',
  },
  stickman: {
    styleId: '11_stickman',
    alternatives: ['04_2d_cartoon', '21_motion_explainer'],
    reason: 'Figur stik kontras tinggi memaksimalkan kecepatan komedi & retensi medsos.',
  },
  'pov-experience': {
    styleId: '15_ugc_handheld',
    alternatives: ['01_cinematic_realistic', '22_dark_noir_mystery'],
    reason: 'Kamera POV handheld natural membuat penonton merasa langsung di dalam adegan.',
  },
  'relatable-animated': {
    styleId: '03_3d_animation',
    alternatives: ['26_korean_webtoon', '04_2d_cartoon'],
    reason: 'Karakter animasi 3D ekspresif kuat menangkap kebiasaan & ekspresi harian.',
  },
  microdrama: {
    styleId: '01_cinematic_realistic',
    alternatives: ['26_korean_webtoon', '22_dark_noir_mystery'],
    reason: 'Sinematografi 35mm mengunci emosi mikro & ketegangan drama vertikal.',
  },
  'what-if': {
    styleId: '25_imax_epic_historical',
    alternatives: ['01_cinematic_realistic', '21_motion_explainer'],
    reason: 'Visual IMAX skala besar menyimulasikan skenario sebab-akibat secara dramatis.',
  },
  'ai-transformation': {
    styleId: '01_cinematic_realistic',
    alternatives: ['18_dark_editorial_3d', '25_imax_epic_historical'],
    reason: 'Fotorealisme terkunci menjaga transisi Before-vs-After tetap tajam.',
  },
  'miniature-giant': {
    styleId: '19_isometric_diorama',
    alternatives: ['23_macro_asmr_culinary', '25_imax_epic_historical'],
    reason: 'Optik tilt-shift miniatur menonjolkan kontras skala mikro vs raksasa.',
  },
  'fantasy-mythology': {
    styleId: '13_surreal_fantasy',
    alternatives: ['25_imax_epic_historical', '05_modern_anime'],
    reason: 'Cahaya volumetrik epik menghidupkan legenda Nusantara & mitologi.',
  },
  'satisfying-restoration': {
    styleId: '23_macro_asmr_culinary',
    alternatives: ['10_documentary_realism', '01_cinematic_realistic'],
    reason: 'Lensa makro 100mm menangkap pengelupasan karat, busa, & kilap restorasi ASMR.',
  },
  'scenic-aesthetic': {
    styleId: '24_quiet_luxury_editorial',
    alternatives: ['01_cinematic_realistic', '02_anime_ghibli'],
    reason: 'Cahaya lembut editorial menciptakan suasana visual tenang & healing.',
  },
  'kids-animation': {
    styleId: '12_stylized_pixar',
    alternatives: ['03_3d_animation', '20_paper_felt_craft'],
    reason: 'Karakter 3D ala Pixar bermata ekspresif hangat & disukai anak-anak.',
  },
  'educational-facts': {
    styleId: '21_motion_explainer',
    alternatives: ['23_macro_asmr_culinary', '01_cinematic_realistic'],
    reason: 'Visualisasi 2.5D membedah mekanisme sains & fakta unik dengan jernih.',
  },
  'mystery-horror': {
    styleId: '22_dark_noir_mystery',
    alternatives: ['01_cinematic_realistic', '15_ugc_handheld'],
    reason: 'Bayangan chiaroscuro low-key membangun ketegangan malam yang organik.',
  },
  'animal-pet': {
    styleId: '01_cinematic_realistic',
    alternatives: ['12_stylized_pixar', '10_documentary_realism'],
    reason: 'Fotorealisme sejajar mata hewan menangkap ekspresi & tekstur bulu alami.',
  },
  'comedy-meme': {
    styleId: '15_ugc_handheld',
    alternatives: ['04_2d_cartoon', '01_cinematic_realistic'],
    reason: 'Kamera smartphone spontan membuat sketsa komedi harian langsung relate.',
  },
  'social-relationship': {
    styleId: '01_cinematic_realistic',
    alternatives: ['26_korean_webtoon', '15_ugc_handheld'],
    reason: 'Lensa humanis hangat memperdalam bahasa mata & emosi hubungan.',
  },
  'challenges-journey': {
    styleId: '10_documentary_realism',
    alternatives: ['15_ugc_handheld', '01_cinematic_realistic'],
    reason: 'Realisme dokumenter menjaga kejujuran progres Hari ke-1 hingga berhasil.',
  },
  'food-imagination': {
    styleId: '23_macro_asmr_culinary',
    alternatives: ['01_cinematic_realistic', '02_anime_ghibli'],
    reason: 'Makro kuliner 100mm menonjolkan uap panas, kilau saus, & tekstur renyah.',
  },
  'product-story': {
    styleId: '24_quiet_luxury_editorial',
    alternatives: ['07_3d_product_commercial', '01_cinematic_realistic'],
    reason: 'Estetika Quiet Luxury menampilkan produk brand secara modern & meyakinkan.',
  },
  'affiliate-marketing': {
    styleId: '15_ugc_handheld',
    alternatives: ['24_quiet_luxury_editorial', '07_3d_product_commercial'],
    reason: 'Format review tangan pertama kamera HP memicu kepercayaan & konversi tertinggi.',
  },
  'howto-cooking': {
    styleId: '23_macro_asmr_culinary',
    alternatives: ['15_ugc_handheld', '10_documentary_realism'],
    reason: 'Sudut makro dapur memperjelas takaran bahan, desis wajan, & hasil matang.',
  },
  'howto-diy': {
    styleId: '10_documentary_realism',
    alternatives: ['01_cinematic_realistic', '20_paper_felt_craft'],
    reason: 'Realisme meja kerja jernih memperlihatkan tangan asli & sambungan DIY.',
  },
  'howto-survival': {
    styleId: '10_documentary_realism',
    alternatives: ['01_cinematic_realistic', '15_ugc_handheld'],
    reason: 'Cahaya alam terbuka autentik menjaga kredibilitas teknik survival.',
  },
  'howto-repair': {
    styleId: '10_documentary_realism',
    alternatives: ['23_macro_asmr_culinary', '15_ugc_handheld'],
    reason: 'Pencahayaan tekstur jujur memperlihatkan kondisi rusak hingga mulus kembali.',
  },
  'howto-home-hacks': {
    styleId: '15_ugc_handheld',
    alternatives: ['24_quiet_luxury_editorial', '10_documentary_realism'],
    reason: 'Sudut pandang rumah nyata membuat trik praktis mudah langsung ditiru.',
  },
  'howto-gardening': {
    styleId: '10_documentary_realism',
    alternatives: ['23_macro_asmr_culinary', '24_quiet_luxury_editorial'],
    reason: 'Cahaya pagi alami menampilkan tanah, akar, & daun segar secara nyata.',
  },
  'howto-outdoor': {
    styleId: '10_documentary_realism',
    alternatives: ['01_cinematic_realistic', '23_macro_asmr_culinary'],
    reason: 'Fokus lapangan tajam memastikan simpul tali & peralatan terbaca jelas.',
  },
  'howto-science': {
    styleId: '23_macro_asmr_culinary',
    alternatives: ['01_cinematic_realistic', '21_motion_explainer'],
    reason: 'Makro kecepatan tinggi menangkap reaksi fluida & eksperimen sains.',
  },
  'howto-art': {
    styleId: '10_documentary_realism',
    alternatives: ['24_quiet_luxury_editorial', '20_paper_felt_craft'],
    reason: 'Sudut meja studio menangkap goresan kuas, tekstur kertas, & pigmen asli.',
  },
  'howto-productivity': {
    styleId: '24_quiet_luxury_editorial',
    alternatives: ['21_motion_explainer', '15_ugc_handheld'],
    reason: 'Meja kerja minimalis bersih membangun fokus sistem produktivitas modern.',
  },
};

export const MCP_TARGET_VIDEO_MODELS = [
  { id: 'universal-neutral', label: 'Universal AI Prompt (Default)' },
  { id: 'google-veo-3-1', label: 'Google Veo 3.1' },
  { id: 'kling-3-0', label: 'Kling 3.0' },
  { id: 'runway-gen4-5', label: 'Runway Gen-4.5' },
  { id: 'seedance-2-5', label: 'Seedance 2.5' },
  { id: 'luma-ray3-2', label: 'Luma Ray 3.2' },
  { id: 'wan-2-2', label: 'Alibaba Wan 2.2' },
  { id: 'minimax-hailuo-2-3', label: 'MiniMax Hailuo 2.3' },
  { id: 'openai-sora-2', label: 'OpenAI Sora 2' },
  { id: 'pika-2-2', label: 'Pika 2.2' },
  { id: 'pixverse-v4', label: 'PixVerse v4' },
  { id: 'hunyuan-turbo', label: 'HunyuanVideo Turbo' },
];

export function resolveMcpCategorySmartDefaults(categoryId = 'time-travel', productCategory = '') {
  const cleanCat = String(categoryId || 'time-travel').trim();
  const prodSub = productCategory
    ? MCP_PRODUCT_AD_SUBCATEGORIES.find(
        (p) => p.id === String(productCategory).trim() || p.slug === String(productCategory).trim().toLowerCase()
      )
    : null;

  const rec = prodSub || MCP_CATEGORY_STYLE_MAP[cleanCat] || MCP_CATEGORY_STYLE_MAP['time-travel'];
  const isSilentDefault = !prodSub && SILENT_BY_DEFAULT_CATEGORIES.has(cleanCat);
  const isAd = Boolean(prodSub || cleanCat === 'product-story' || cleanCat === 'affiliate-marketing');

  const findStyleName = (id) =>
    FLOWSTORYBOARD_STYLES_REGISTRY.find((s) => s.id === id)?.name || id;

  return {
    categoryId: cleanCat,
    projectType: isAd ? 'ad' : 'cinematic',
    visualStyleId: rec.styleId,
    visualStyleName: findStyleName(rec.styleId),
    alternatives: (rec.alternatives || []).map((altId) => ({
      id: altId,
      name: findStyleName(altId),
    })),
    styleReason: rec.reason,
    duration: '15s',
    aspectRatio: '9:16',
    cameraMode: 'auto',
    voiceoverLanguage: isSilentDefault ? 'NONE' : 'ID',
    dialogueMode: 'auto',
    targetModel: 'universal-neutral',
    useReferenceBundle: false,
  };
}

export function buildGrouped31CategoriesCatalog(categories = []) {
  const catLookup = new Map();
  for (const base of MCP_ALL_31_CATEGORIES) {
    catLookup.set(base.id, base);
  }
  for (const dynamicCat of Array.isArray(categories) ? categories : []) {
    if (dynamicCat?.id) {
      catLookup.set(dynamicCat.id, { ...catLookup.get(dynamicCat.id), ...dynamicCat });
    }
  }

  let runningNumber = 1;
  return MCP_CATEGORY_GROUPS.map((grp) => ({
    id: grp.id,
    code: grp.code,
    icon: grp.icon,
    title: grp.title,
    shortDesc: grp.shortDesc,
    isCommercialGroup: grp.isCommercialGroup,
    productSubcategories: grp.isCommercialGroup ? MCP_PRODUCT_AD_SUBCATEGORIES : [],
    categories: grp.categoryIds.map((cid) => {
      const meta = catLookup.get(cid);
      const smart = resolveMcpCategorySmartDefaults(cid);
      const num = runningNumber++;
      return {
        number: num,
        id: cid,
        name: meta?.name || cid,
        autoVisualStyleId: smart.visualStyleId,
        autoVisualStyleName: smart.visualStyleName,
        highlight: meta?.highlight || null,
      };
    }),
  }));
}

/**
 * Builds structured grouped 31-category quick-choice menu for chat & Generative UI hosts (ChatGPT, Claude, Gemini).
 * NEVER hides the 31 categories and NEVER auto-selects a category before the user explicitly picks one!
 */
export function buildGuidedQuickPickStepText({
  groupId = '',
  categoryId = '',
  productCategory = '',
  categories = [],
} = {}) {
  const catLookup = new Map(MCP_ALL_31_CATEGORIES.map((c) => [c.id, c]));
  for (const c of Array.isArray(categories) ? categories : []) {
    if (c?.id) catLookup.set(c.id, { ...catLookup.get(c.id), ...c });
  }

  // STEP 2 (Confirmation & Execute): User has explicitly selected 1 of the 31 categories (or 1-6 product ad subcategory)!
  if (categoryId || productCategory) {
    const defaults = resolveMcpCategorySmartDefaults(
      categoryId || 'product-story',
      productCategory
    );
    const catMeta = catLookup.get(defaults.categoryId);
    const prodMeta = productCategory
      ? MCP_PRODUCT_AD_SUBCATEGORIES.find((p) => p.id === String(productCategory))
      : null;
    const displayCatName = prodMeta
      ? `Iklan Produk — ${prodMeta.name}`
      : catMeta?.name || defaults.categoryId;

    return (
      `# ✅ Kategori Terpilih: **${displayCatName}** (\`${defaults.categoryId}\`)\n\n` +
      `Seluruh parameter teknis sudah **diatur otomatis paling optimal** untuk kategori ini:\n` +
      `- 🎨 **Gaya Visual Otomatis:** \`${defaults.visualStyleId}\` — **${defaults.visualStyleName}** *(${defaults.styleReason})*\n` +
      `  - *Alternatif cocok (1-klik):* ${defaults.alternatives.map((a) => `\`${a.id}\` (${a.name})`).join(' • ')}\n` +
      `- 🎥 **Kamera & Rasio:** Kamera \`Otomatis Sesuai Kategori\` • Durasi \`15s\` • Rasio \`9:16\`\n` +
      `- 🎙️ **Suara & Engine:** Voiceover \`${defaults.voiceoverLanguage}\` • Engine Video \`Universal AI\`\n\n` +
      `### Pilih 1 Aksi Cepat Berikut:\n` +
      `1. **⚡ Langsung Buat Storyboard (3 Kredit — Prompt JSON Cepat)** *(atau sertakan topik singkat Anda)*\n` +
      `2. **🖼️ Aktifkan Foto Referensi + Model & Render Visual (15 Kredit)** *(lampirkan foto \`IMAGE_B\` / \`IMAGE_A\` di chat atau pilih model \`f_01..f_07, m_01..m_02\`)*\n` +
      `3. **💡 Carikan 3 Ide Konten Viral Dulu (3 Kredit)**\n` +
      `4. **⚙️ Ubah Parameter** *(Ganti Gaya Visual ke alternatif/26 gaya, ubah Durasi \`5s/10s/15s/30s/60s\`, Rasio \`16:9/1:1/4:5\`, Mode Kamera \`VLOG/POV/Sinematik\`, Bahasa \`EN/Jawa/Sunda/Campuran/NONE\`, atau 12 Engine Video AI)*\n` +
      `5. **🔄 Ganti ke Salah Satu dari 31 Kategori Lainnya**\n\n` +
      `*(Panduan Asisten: Tampilkan 5 aksi cepat di atas sebagai tombol 1-klik. Jangan menanyakan parameter panjang secara manual.)*`
    );
  }

  // STEP 1 (Category Selection): ALWAYS show ALL 31 categories grouped cleanly by their 6 groups!
  // If `groupId` was clicked (e.g. user clicked "Storytelling"), highlight that group at the very top AND keep all remaining groups visible right below so all 31 categories remain accessible!
  const groupedCatalog = buildGrouped31CategoriesCatalog(categories);
  const cleanGroup = String(groupId || '').trim().toLowerCase();
  const focusedGroup = cleanGroup
    ? groupedCatalog.find(
        (g) => g.id.toLowerCase() === cleanGroup || g.code.toLowerCase() === cleanGroup
      )
    : null;

  const orderedGroups = focusedGroup
    ? [focusedGroup, ...groupedCatalog.filter((g) => g.id !== focusedGroup.id)]
    : groupedCatalog;

  const highlightedFlat = [];
  for (const grp of orderedGroups) {
    for (const c of grp.categories) {
      if (c.highlight?.enabled) {
        highlightedFlat.push(c);
      }
    }
  }
  highlightedFlat.sort((a, b) => Number(Boolean(b.highlight?.pinToTop)) - Number(Boolean(a.highlight?.pinToTop)));

  const highlightBannerMd =
    highlightedFlat.length > 0 && !focusedGroup
      ? `### 🔥 Kategori Sedang Viral / Highlight Admin (${highlightedFlat.length})\n` +
        highlightedFlat
          .map(
            (c) =>
              `  - 🔥 **[${c.highlight.badgeText}] ${c.number}. ${c.name}** (\`${c.id}\`) — *Gaya otomatis: ${c.autoVisualStyleName.replace(/^\d+\s*—\s*/, '')}*`
          )
          .join('\n') +
        '\n\n'
      : '';

  const sectionsMd = orderedGroups
    .map((grp) => {
      const isFocused = focusedGroup && grp.id === focusedGroup.id;
      const focusBadge = isFocused ? ' ⭐ *(Grup yang Anda Klik — Pilih 1 Kategori di Bawah)*' : '';
      const sortedCats = [...grp.categories].sort(
        (a, b) => Number(Boolean(b.highlight?.enabled && b.highlight?.pinToTop)) - Number(Boolean(a.highlight?.enabled && a.highlight?.pinToTop))
      );
      const catBullets = sortedCats
        .map(
          (c) =>
            `  - ${c.highlight?.enabled ? `🔥 **[${c.highlight.badgeText}]** ` : ''}**${c.number}. ${c.name}** (\`${c.id}\`) — *Gaya otomatis: ${c.autoVisualStyleName.replace(/^\d+\s*—\s*/, '')}*`
        )
        .join('\n');
      const prodSubNote = grp.isCommercialGroup
        ? `\n  - *Sub-fokus Iklan Produk (\`product-story\`):* ${MCP_PRODUCT_AD_SUBCATEGORIES.map((p) => `\`${p.id}\` ${p.name}`).join(' • ')}`
        : '';
      return `### ${grp.code}. ${grp.icon} ${grp.title} (${grp.categories.length} Kategori)${focusBadge}\n${catBullets}${prodSubNote}`;
    })
    .join('\n\n');

  const headingTitle = focusedGroup
    ? `# ${focusedGroup.icon} Pilih 1 Kategori Spesifik (${focusedGroup.title} + Seluruh 31 Kategori Fixprom)`
    : `# ⚡ FlowStoryboard-Pro — Pilih 1 dari 31 Kategori Konten (Dikelompokkan per Grup)`;

  return (
    `${headingTitle}\n\n` +
    `Klik atau sebutkan **1 kategori** dari **31 kategori resmi** di bawah ini *(begitu dipilih, Gaya Visual terbaik, Kamera, Durasi 15s, & Rasio 9:16 langsung terisi otomatis)*:\n\n` +
    `${highlightBannerMd}${sectionsMd}\n\n` +
    `---\n` +
    `*(⛔ ATURAN WAJIB ASISTEN — DILARANG KERAS AUTO-SKIP KATEGORI: User **BELUM** memilih \`categoryId\` spesifik! Walaupun user baru mengeklik nama grup seperti "Storytelling", Anda **DILARANG** menebak/memilihkan 1 kategori sendiri (seperti \`time-travel\` atau \`relatable-animated\`), dan **DILARANG** langsung memanggil \`generate_viral_ideas\` atau \`flowstoryboard_pro\`. Tampilkan **seluruh 31 kategori yang dikelompokkan dalam 6 grup di atas** sebagai kartu/tombol pilihan klik yang rapi dan TUNGGU sampai user memilih 1 kategori spesifik!)*`
  );
}
