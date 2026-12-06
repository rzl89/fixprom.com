/**
 * Fixprom FlowStoryboard-Pro v2.7 — Shared 2-Level Category Groups, Auto-Recommended
 * Visual Styles (+2 Matched Alternatives), Smart Category Defaults, and Guided Step Menus
 * for ChatGPT, Claude, and Gemini Bridge Runner.
 */

import { SILENT_BY_DEFAULT_CATEGORIES } from './category-defaults.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from './visual-styles-registry.mjs';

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

/**
 * Builds concise, non-overwhelming guided step-by-step quick-choice text for chat environments
 * where iframe widgets are not rendered (or when an AI assistant uses native AskUserQuestion buttons).
 */
export function buildGuidedQuickPickStepText({
  groupId = '',
  categoryId = '',
  productCategory = '',
  categories = [],
} = {}) {
  const catLookup = new Map(
    (Array.isArray(categories) ? categories : []).map((c) => [c.id, c])
  );

  // STEP 3: Category already picked -> Show Auto-Defaults + 1-Click Execute / Optional Customize!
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
      `# ✅ Kategori Terpilih: **${displayCatName}**\n\n` +
      `Seluruh parameter teknis sudah **diatur otomatis paling optimal** untuk kategori ini:\n` +
      `- 🎨 **Gaya Visual Otomatis:** \`${defaults.visualStyleId}\` — **${defaults.visualStyleName}** *(${defaults.styleReason})*\n` +
      `  - *Alternatif cocok:* ${defaults.alternatives.map((a) => `\`${a.id}\` (${a.name})`).join(' • ')}\n` +
      `- 🎥 **Kamera & Rasio:** Kamera \`Otomatis Sesuai Kategori\` • Durasi \`15s\` • Rasio \`9:16\`\n` +
      `- 🎙️ **Suara & Engine:** Voiceover \`${defaults.voiceoverLanguage}\` • Engine Video \`Universal AI\`\n\n` +
      `### Pilih 1 Aksi Cepat Berikut:\n` +
      `1. **⚡ Langsung Buat Storyboard (3 Kredit — Prompt JSON Cepat)** *(atau sertakan topik singkat Anda)*\n` +
      `2. **🖼️ Aktifkan Foto Referensi + Model & Render Visual (15 Kredit)** *(lampirkan foto \`IMAGE_B\` / \`IMAGE_A\` di chat atau pilih model \`f_01..f_07, m_01..m_02\`)*\n` +
      `3. **💡 Carikan 3 Ide Konten Viral Dulu (3 Kredit)**\n` +
      `4. **⚙️ Ubah Parameter** *(Ganti Gaya Visual ke alternatif, ubah Durasi \`10s/30s/60s\`, Rasio \`16:9/1:1/4:5\`, Mode Kamera \`VLOG/POV/Sinematik\`, Bahasa \`EN/Jawa/Sunda/Campuran/NONE\`, atau Engine Video AI)*\n\n` +
      `*(Panduan Asisten: Jika platform mendukung tombol pilihan cepat / AskUserQuestion, tampilkan 4 opsi di atas sebagai tombol 1-klik.)*`
    );
  }

  // STEP 2: Group picked -> Show ONLY the 5-10 categories inside that group!
  const matchedGroup = MCP_CATEGORY_GROUPS.find(
    (g) =>
      g.id === String(groupId).toLowerCase() ||
      g.code.toLowerCase() === String(groupId).toLowerCase()
  );

  if (matchedGroup) {
    if (matchedGroup.isCommercialGroup) {
      const prodLines = MCP_PRODUCT_AD_SUBCATEGORIES.map(
        (p) => `- **\`${p.id}\` ${p.name}** — *${p.desc}* (Gaya otomatis: *${p.styleId.slice(3).replace(/_/g, ' ')}*)`
      ).join('\n');
      return (
        `# ${matchedGroup.icon} ${matchedGroup.title} — Pilih Kategori Produk\n\n` +
        `Pilih **1 kategori produk** di bawah ini *(dan pilih apakah **Dengan Model** atau **Tanpa Model**)*:\n\n` +
        `${prodLines}\n` +
        `- **\`affiliate-marketing\` Affiliate & Review Jujur TikTok/Shopee** — *Format UGC spill tangan pertama*\n\n` +
        `**Mode Kredit:** Default **3 Kredit** (Prompt JSON) • atau lampirkan foto produk \`IMAGE_B\` + model \`IMAGE_A\` untuk **15 Kredit** (Kunci Referensi + Render Visual, termasuk *OUTFIT 3 QUARTER VIEW* otomatis di CODE BLOCK 1 khusus Fashion dengan Model).\n\n` +
        `*(Panduan Asisten: Sajikan pilihan kategori di atas sebagai tombol klik singkat; begitu user memilih 1 kategori, Gaya Visual, Durasi 15s, Rasio 9:16, & VO ID otomatis terisi tanpa menanyakan ulang semua parameter.)*`
      );
    }

    const catLines = matchedGroup.categoryIds
      .map((cid, idx) => {
        const meta = catLookup.get(cid);
        const smart = resolveMcpCategorySmartDefaults(cid);
        return `- **\`${idx + 1}\` ${meta?.name || cid}** (\`${cid}\`) — *Gaya otomatis: ${smart.visualStyleName.replace(/^\d+\s*—\s*/, '')}*`;
      })
      .join('\n');

    return (
      `# ${matchedGroup.icon} ${matchedGroup.title} — Pilih Kategori\n\n` +
      `Pilih **1 kategori** di bawah ini *(Gaya Visual terbaik, Kamera, Durasi 15s, & Rasio 9:16 akan langsung terisi otomatis)*:\n\n` +
      `${catLines}\n\n` +
      `*(Panduan Asisten: Tampilkan daftar ringkas ${matchedGroup.categoryIds.length} kategori ini saja sebagai tombol pilihan 1-klik. Setelah user memilih kategori, panggil \`start_flowstoryboard\` dengan \`categoryId\` tersebut atau langsung proses sesuai instruksi user.)*`
    );
  }

  // STEP 1 (Initial Home): Show ONLY 6 clean Top-Level Group Buttons (never dump 31 categories + 26 styles at once!)
  const groupLines = MCP_CATEGORY_GROUPS.map(
    (g) => `- **\`${g.code}\` ${g.icon} ${g.title}** — *${g.shortDesc}*`
  ).join('\n');

  return (
    `# ⚡ FlowStoryboard-Pro Studio — Mulai dalam 3 Klik\n\n` +
    `Pilih **1 kelompok konten** yang ingin Anda buat sekarang:\n\n` +
    `${groupLines}\n\n` +
    `💡 *Atau langsung ketik 1 kalimat ide / unggah foto produk di chat—AI akan otomatis memilihkan kategori & gaya visual terbaik untuk Anda!*\n\n` +
    `*(Panduan untuk Asisten di ChatGPT, Claude & Gemini: Jika widget interaktif \`ui://widget/flowstoryboard-quick-studio.html\` tampil di layar, biarkan user mengklik tombol langsung di dalam widget tanpa mengulang daftar panjang di teks. Jika di lingkungan teks tanpa widget, tampilkan HANYA 6 pilihan kelompok di atas menggunakan fitur tombol pilihan cepat / AskUserQuestion agar user tinggal 1 kali klik — DILARANG menumpuk 31 kategori dan 26 gaya visual sekaligus dalam satu pesan teks.)*`
  );
}
