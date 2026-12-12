import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import {
  getAiImageToolDisplay,
  getAiImageToolPreview,
} from '@/data/ai-image-tools-meta';
import type { BridgeTargetSlot } from '@/stores/studio-bridge-store';

export type StudioToolTabTarget = 'fashion_3qv' | 'packshot_studio' | 'character_turnaround' | 'nano_banana_studio';

export interface RecommendedStudioTool {
  key: string;
  studioTab: StudioToolTabTarget;
  toolId?: string; // Defined when studioTab === 'nano_banana_studio'
  title: string;
  badge: string;
  reason: string;
  previewUrl: string;
  fallbackPreviewUrl: string;
  targetSlot: BridgeTargetSlot;
  inputMode: 'image_required' | 'image_optional' | 'text_only' | 'multi_ref';
  creditLabel: string;
  isFashion3qv?: boolean;
  commercialTrack?: 'fashion' | 'non_fashion';
}

export interface CategoryToolBundle {
  categoryId: string;
  isCommercial: boolean;
  headline: string;
  subheadline: string;
  fashionPrimary?: RecommendedStudioTool;
  nonFashionPrimary?: RecommendedStudioTool;
  featuredStudios: RecommendedStudioTool[];
  tools: RecommendedStudioTool[];
}

interface RawToolSpec {
  toolId: string;
  targetSlot: BridgeTargetSlot;
  reasonId: string;
  reasonEn: string;
}

const RAW_TOOLS_BY_ID = new Map<
  string,
  {
    id: string;
    title: string;
    description: string;
    category: string;
    inputMode: 'image_required' | 'image_optional' | 'text_only';
    primaryContentCategory?: string;
    relatedContentCategories?: string[];
    inputSlots?: Array<{ id: string }>;
  }
>(
  (NANO_BANANA_TOOLS as Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    inputMode: 'image_required' | 'image_optional' | 'text_only';
    primaryContentCategory?: string;
    relatedContentCategories?: string[];
    inputSlots?: Array<{ id: string }>;
  }>).map((t) => [t.id, t])
);

function buildAiImageToolRecommendation(
  spec: RawToolSpec,
  lang: 'id' | 'en'
): RecommendedStudioTool | null {
  const raw = RAW_TOOLS_BY_ID.get(spec.toolId);
  if (!raw) return null;
  const display = getAiImageToolDisplay(raw, lang);
  const preview = getAiImageToolPreview(raw.id, raw.category);
  return {
    key: raw.id,
    studioTab: 'nano_banana_studio',
    toolId: raw.id,
    title: display.title,
    badge: display.functionBadge,
    reason: lang === 'id' ? spec.reasonId : spec.reasonEn,
    previewUrl: preview.url,
    fallbackPreviewUrl: preview.fallbackUrl,
    targetSlot: spec.targetSlot,
    inputMode: raw.inputMode,
    creditLabel: '15–40 Kredit',
  };
}

function buildFashion3qvPrimary(lang: 'id' | 'en'): RecommendedStudioTool {
  return {
    key: 'fashion_3qv',
    studioTab: 'fashion_3qv',
    title: 'Outfit 3 Quarter View Studio',
    badge: lang === 'id' ? 'Khusus Produk Fashion & Busana' : 'Fashion & Apparel Exclusive',
    reason:
      lang === 'id'
        ? 'Gabungkan foto wajah model + baju/gamis/blazer menjadi lembar 3 sudut (Kiri, Depan, Kanan) yang otomatis masuk ke struktur OUTFIT 3 QUARTER VIEW pada CODE BLOCK 1.'
        : 'Combine a model face + garment into a 3-angle sheet that automatically feeds OUTFIT 3 QUARTER VIEW in CODE BLOCK 1.',
    previewUrl: '/previews/fashion-3qv/outfit-3-quarter-view.jpg',
    fallbackPreviewUrl: '/previews/ai-image-tools/photography.jpg',
    targetSlot: 'product',
    inputMode: 'multi_ref',
    creditLabel: '15 Kredit',
    isFashion3qv: true,
    commercialTrack: 'fashion',
  };
}

function buildPackshotPrimary(lang: 'id' | 'en'): RecommendedStudioTool {
  return {
    key: 'packshot_studio',
    studioTab: 'packshot_studio',
    title: 'Product Packshot Studio v3',
    badge: lang === 'id' ? 'Khusus Produk Fisik Non-Fashion' : 'Non-Fashion Physical Products',
    reason:
      lang === 'id'
        ? 'Untuk skincare, botol minuman, gadget, kemasan & produk fisik: buat foto studio komersial presisi + Vision QA siap masuk referensi CODE BLOCK 1.'
        : 'For skincare, bottles, gadgets & packaging: render precision studio packshots + Vision QA ready for CODE BLOCK 1.',
    previewUrl: '/previews/packshot/luxury_dark.jpg',
    fallbackPreviewUrl: '/previews/ai-image-tools/product-brand.jpg',
    targetSlot: 'product',
    inputMode: 'multi_ref',
    creditLabel: '15–40 Kredit',
    isFashion3qv: false,
    commercialTrack: 'non_fashion',
  };
}

/**
 * Exact hand-curated AI Image Tools mapping for all 31 Fixprom Content Categories.
 */
const CATEGORY_TOOL_MAP: Record<string, RawToolSpec[]> = {
  'time-travel': [
    { toolId: 'vintage-character-fashion-editorial', targetSlot: 'model', reasonId: 'Buat tampilan karakter sesuai nuansa era atau nostalgia.', reasonEn: 'Create an era-appropriate or nostalgic character look.' },
    { toolId: '3d-country-travel-guide', targetSlot: 'cover', reasonId: 'Tampilkan lokasi sejarah atau destinasi dalam peta visual 3D.', reasonEn: 'Show a historic location or destination in a 3D visual map.' },
    { toolId: 'futuristic-civilization-worldbuilding', targetSlot: 'cover', reasonId: 'Bangun referensi kota dan peradaban masa depan.', reasonEn: 'Build a visual reference for a future city or civilization.' },
  ],
  'stickman': [
    { toolId: 'minimalist-black-white-illustration', targetSlot: 'cover', reasonId: 'Siapkan referensi ilustrasi sederhana untuk konsep stickman 2D.', reasonEn: 'Prepare a simple illustration reference for a 2D stickman concept.' },
    { toolId: 'object-meets-hand-drawn-doodle-ad', targetSlot: 'cover', reasonId: 'Gunakan gaya coretan tangan sebagai referensi visual pendukung.', reasonEn: 'Use a hand-drawn doodle look as supporting visual inspiration.' },
    { toolId: 'notebook-breakout-3d-illusion', targetSlot: 'cover', reasonId: 'Buat konsep karakter yang muncul dari media gambar.', reasonEn: 'Create a character concept emerging from a drawing surface.' },
  ],
  'pov-experience': [
    { toolId: 'cinematic-selfie-identity-lock', targetSlot: 'model', reasonId: 'Jaga konsistensi wajah kreator atau tokoh yang tampil di kamera.', reasonEn: 'Keep the on-camera creator or character visually consistent.' },
    { toolId: 'extreme-wide-angle-portrait', targetSlot: 'cover', reasonId: 'Buat perspektif kamera lebar yang terasa dekat dengan penonton.', reasonEn: 'Create a wide-angle perspective that feels close to the viewer.' },
    { toolId: 'transparent-floor-perspective-shot', targetSlot: 'cover', reasonId: 'Hadirkan sudut pandang unik dari bawah objek atau permukaan.', reasonEn: 'Create an unusual upward point of view beneath a surface.' },
  ],
  'relatable-animated': [
    { toolId: '3d-character-caricature', targetSlot: 'model', reasonId: 'Ubah tokoh menjadi karikatur 3D yang ekspresif.', reasonEn: 'Turn a character into an expressive 3D caricature.' },
    { toolId: '3d-character-sticker-generator', targetSlot: 'model', reasonId: 'Buat lembar ekspresi karakter untuk momen sehari-hari.', reasonEn: 'Create a character expression sheet for everyday moments.' },
    { toolId: 'photo-to-3d-character-transfer', targetSlot: 'model', reasonId: 'Siapkan versi karakter 3D dari foto referensi.', reasonEn: 'Create a 3D character version from a reference photo.' },
  ],
  'microdrama': [
    { toolId: '9-panel-consistent-photoshoot', targetSlot: 'model', reasonId: 'Siapkan beberapa pose tokoh dengan tampilan yang konsisten.', reasonEn: 'Prepare multiple character poses with consistent appearance.' },
    { toolId: 'multi-expression-portrait-grid', targetSlot: 'model', reasonId: 'Buat referensi ekspresi untuk emosi dan dialog karakter.', reasonEn: 'Create expression references for character emotions and dialogue.' },
    { toolId: 'rainy-window-cinematic-photography', targetSlot: 'cover', reasonId: 'Bangun suasana sinematik untuk adegan drama emosional.', reasonEn: 'Set a cinematic mood for emotional drama scenes.' },
  ],
  'what-if': [
    { toolId: 'futuristic-civilization-worldbuilding', targetSlot: 'cover', reasonId: 'Rancang dunia alternatif atau peradaban masa depan.', reasonEn: 'Design an alternate world or future civilization.' },
    { toolId: 'fictional-world-3d-map-generator', targetSlot: 'cover', reasonId: 'Buat peta untuk dunia imajinatif dan skenario What If.', reasonEn: 'Create a map for an imagined world or What If scenario.' },
    { toolId: 'smartphone-surreal-portrait-composite', targetSlot: 'model', reasonId: 'Visualisasikan kejadian tidak biasa melalui komposit surealis.', reasonEn: 'Visualize an unusual event through a surreal composite.' },
  ],
  'ai-transformation': [
    { toolId: 'photo-to-3d-character-transfer', targetSlot: 'model', reasonId: 'Ubah foto menjadi karakter 3D dengan ciri utama tetap dikenali.', reasonEn: 'Transform a photo into a 3D character with recognizable features.' },
    { toolId: 'smartphone-surreal-portrait-composite', targetSlot: 'model', reasonId: 'Buat efek transformasi seolah subjek keluar dari layar.', reasonEn: 'Create a transformation effect with the subject emerging from a screen.' },
    { toolId: 'notebook-breakout-3d-illusion', targetSlot: 'model', reasonId: 'Tampilkan perubahan dari gambar datar menjadi objek tiga dimensi.', reasonEn: 'Show a flat drawing turning into a three-dimensional scene.' },
  ],
  'miniature-giant': [
    { toolId: 'palm-sized-chibi-character', targetSlot: 'model', reasonId: 'Buat tokoh mini dengan perbandingan ukuran yang jelas.', reasonEn: 'Create a miniature character with clear scale contrast.' },
    { toolId: 'giant-fountain-pen-fantasy-artwork', targetSlot: 'cover', reasonId: 'Ciptakan objek raksasa dengan dunia mini yang imajinatif.', reasonEn: 'Create a giant object with an imaginative miniature world.' },
    { toolId: 'notebook-breakout-3d-illusion', targetSlot: 'cover', reasonId: 'Buat ilusi objek atau karakter keluar dari bidang gambar.', reasonEn: 'Create an illusion of an object or character breaking out of a page.' },
  ],
  'fantasy-mythology': [
    { toolId: 'fictional-world-3d-map-generator', targetSlot: 'cover', reasonId: 'Buat peta dunia fantasi untuk menjaga konsistensi lokasi.', reasonEn: 'Create a fantasy-world map to keep locations consistent.' },
    { toolId: 'giant-fountain-pen-fantasy-artwork', targetSlot: 'cover', reasonId: 'Bangun visual fantasi dengan skala dan objek yang tidak biasa.', reasonEn: 'Build fantasy visuals with unusual scale and objects.' },
    { toolId: '3d-plush-character-generator', targetSlot: 'model', reasonId: 'Desain tokoh fantasi bergaya boneka 3D.', reasonEn: 'Design a fantasy character in a 3D plush style.' },
  ],
  'satisfying-restoration': [
    { toolId: 'industrial-packaging-reference-sheet', targetSlot: 'product', reasonId: 'Buat lembar referensi bentuk dan bagian objek sebelum proses.', reasonEn: 'Create a reference sheet of an object before the process.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Tunjukkan komponen dan bagian objek secara visual.', reasonEn: 'Show an object’s components and parts visually.' },
    { toolId: 'minimal-warm-studio-product-photography', targetSlot: 'product', reasonId: 'Siapkan foto objek yang bersih untuk perbandingan sebelum-sesudah.', reasonEn: 'Prepare a clean object photo for before-and-after comparison.' },
  ],
  'scenic-aesthetic': [
    { toolId: 'rainy-window-cinematic-photography', targetSlot: 'cover', reasonId: 'Buat suasana tempat yang sinematik dan atmosferik.', reasonEn: 'Create a cinematic and atmospheric location mood.' },
    { toolId: '3d-country-travel-guide', targetSlot: 'cover', reasonId: 'Tampilkan destinasi dan lokasi secara informatif.', reasonEn: 'Present a destination or location in an informative visual.' },
    { toolId: 'character-and-background-composite', targetSlot: 'model', reasonId: 'Tempatkan tokoh ke latar lokasi yang sesuai.', reasonEn: 'Place a character into a matching location background.' },
  ],
  'kids-animation': [
    { toolId: 'photo-to-3d-character-transfer', targetSlot: 'model', reasonId: 'Buat tokoh animasi 3D dari foto referensi.', reasonEn: 'Create a 3D animated character from a reference photo.' },
    { toolId: '3d-plush-character-generator', targetSlot: 'model', reasonId: 'Desain karakter anak bergaya boneka yang lembut.', reasonEn: 'Design a child-friendly soft plush character.' },
    { toolId: 'palm-sized-chibi-character', targetSlot: 'model', reasonId: 'Buat karakter mini yang lucu untuk konten anak.', reasonEn: 'Create a cute miniature character for kids content.' },
  ],
  'educational-facts': [
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Jelaskan bagian atau cara kerja suatu objek lewat visual isometrik.', reasonEn: 'Explain an object’s parts or operation with an isometric visual.' },
    { toolId: '3d-translucent-anatomy-visualization', targetSlot: 'cover', reasonId: 'Visualisasikan struktur anatomi atau organ secara 3D.', reasonEn: 'Visualize anatomy or organs in 3D.' },
    { toolId: 'minimalist-black-white-illustration', targetSlot: 'cover', reasonId: 'Buat ilustrasi pendamping materi yang sederhana dan mudah dibaca.', reasonEn: 'Create simple supporting illustrations for learning material.' },
  ],
  'mystery-horror': [
    { toolId: 'motion-blur-silhouette-photography', targetSlot: 'cover', reasonId: 'Bangun siluet dan kesan misterius untuk adegan pembuka.', reasonEn: 'Create a mysterious silhouette for an opening scene.' },
    { toolId: 'rainy-window-cinematic-photography', targetSlot: 'cover', reasonId: 'Ciptakan suasana gelap dan menegangkan melalui pencahayaan.', reasonEn: 'Build a dark, suspenseful mood through lighting.' },
    { toolId: 'fragmented-paper-portrait-poster', targetSlot: 'model', reasonId: 'Buat potret karakter dengan komposisi visual yang tidak biasa.', reasonEn: 'Create a character portrait with an unusual visual composition.' },
  ],
  'animal-pet': [
    { toolId: 'anthropomorphic-streetwear-pet', targetSlot: 'model', reasonId: 'Ubah hewan menjadi karakter antropomorfik bergaya streetwear.', reasonEn: 'Turn a pet into a streetwear-inspired anthropomorphic character.' },
    { toolId: '3d-plush-character-generator', targetSlot: 'model', reasonId: 'Buat versi boneka 3D dari karakter hewan.', reasonEn: 'Create a 3D plush version of an animal character.' },
    { toolId: 'palm-sized-chibi-character', targetSlot: 'model', reasonId: 'Buat karakter hewan versi mini dengan skala yang lucu.', reasonEn: 'Create a cute miniature version of an animal character.' },
  ],
  'comedy-meme': [
    { toolId: '3d-character-caricature', targetSlot: 'model', reasonId: 'Buat karikatur dengan ekspresi yang kuat untuk punchline.', reasonEn: 'Create an expressive caricature for a punchline.' },
    { toolId: 'multi-expression-portrait-grid', targetSlot: 'model', reasonId: 'Siapkan banyak ekspresi untuk meme dan reaksi.', reasonEn: 'Prepare multiple expressions for memes and reactions.' },
    { toolId: 'bobblehead-collectible-character', targetSlot: 'model', reasonId: 'Buat figur kepala besar yang unik dan menghibur.', reasonEn: 'Create a distinctive and humorous oversized-head figure.' },
  ],
  'social-relationship': [
    { toolId: 'multi-expression-portrait-grid', targetSlot: 'model', reasonId: 'Rancang ekspresi tokoh untuk momen hubungan dan percakapan.', reasonEn: 'Design character expressions for relationship moments and conversations.' },
    { toolId: 'gen-z-photo-collage-generator', targetSlot: 'cover', reasonId: 'Buat kolase suasana pertemanan dan kehidupan sosial.', reasonEn: 'Create a collage of friendship and social-life moments.' },
    { toolId: '9-panel-consistent-photoshoot', targetSlot: 'model', reasonId: 'Siapkan variasi pose tokoh dengan penampilan konsisten.', reasonEn: 'Prepare consistent character poses from different angles.' },
  ],
  'challenges-journey': [
    { toolId: 'sports-tribute-double-exposure-poster', targetSlot: 'model', reasonId: 'Buat poster perjalanan, perjuangan, atau pencapaian.', reasonEn: 'Create a poster about a journey, struggle, or achievement.' },
    { toolId: 'extreme-wide-angle-portrait', targetSlot: 'model', reasonId: 'Buat visual perspektif lebar yang terasa dinamis.', reasonEn: 'Create a dynamic wide-perspective visual.' },
    { toolId: '3d-country-travel-guide', targetSlot: 'cover', reasonId: 'Tampilkan rute atau tujuan perjalanan secara visual.', reasonEn: 'Show a journey route or destination visually.' },
  ],
  'food-imagination': [
    { toolId: 'food-identity-preservation-ad', targetSlot: 'product', reasonId: 'Pertahankan bentuk hidangan saat membuat visual promosi.', reasonEn: 'Preserve the dish while creating a promotional visual.' },
    { toolId: 'food-commercial-hero-studio', targetSlot: 'product', reasonId: 'Buat foto utama makanan dengan gaya sinematik atau komersial.', reasonEn: 'Create a food hero image in cinematic or commercial style.' },
    { toolId: 'pizza-cheese-pull-macro', targetSlot: 'product', reasonId: 'Tonjolkan detail tekstur makanan sebagai visual pembuka.', reasonEn: 'Highlight food texture for an attention-grabbing opener.' },
  ],
  'product-story': [
    { toolId: 'product-9-panel-campaign-storyboard', targetSlot: 'product', reasonId: 'Buat rangkaian kampanye atau storyboard produk 9 panel.', reasonEn: 'Create a nine-panel product campaign or storyboard.' },
    { toolId: 'product-identity-protection-ad', targetSlot: 'product', reasonId: 'Pertahankan bentuk, warna, dan label produk pada visual iklan.', reasonEn: 'Preserve product shape, color, and label in ad visuals.' },
    { toolId: 'brand-semantic-editorial-campaign', targetSlot: 'product', reasonId: 'Bangun visual kampanye yang mengikuti karakter brand.', reasonEn: 'Build a campaign visual that reflects the brand identity.' },
  ],
  'affiliate-marketing': [
    { toolId: 'pov-retail-advertisement-poster', targetSlot: 'product', reasonId: 'Buat visual review produk dari sudut pandang pembeli.', reasonEn: 'Create a buyer-perspective product review visual.' },
    { toolId: 'luxury-skincare-campaign', targetSlot: 'product', reasonId: 'Buat visual promosi produk kecantikan yang rapi dan premium.', reasonEn: 'Create a polished premium beauty-product visual.' },
    { toolId: 'low-angle-hero-product-campaign', targetSlot: 'product', reasonId: 'Tonjolkan produk sebagai fokus utama dalam frame.', reasonEn: 'Make the product the dominant subject in the frame.' },
  ],
  'howto-cooking': [
    { toolId: 'step-by-step-recipe-visual', targetSlot: 'cover', reasonId: 'Jelaskan proses resep melalui tahapan visual.', reasonEn: 'Explain a recipe through visual steps.' },
    { toolId: 'indonesian-food-explainer-infographic', targetSlot: 'cover', reasonId: 'Perlihatkan bahan dan komponen hidangan Nusantara.', reasonEn: 'Show ingredients and components of Indonesian dishes.' },
    { toolId: 'technical-food-infographic', targetSlot: 'cover', reasonId: 'Beri keterangan visual pada bahan atau bagian hidangan.', reasonEn: 'Add visual annotations to ingredients or dish components.' },
  ],
  'howto-diy': [
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Tampilkan komponen dan susunan objek secara jelas.', reasonEn: 'Show an object’s components and layout clearly.' },
    { toolId: 'notebook-breakout-3d-illusion', targetSlot: 'cover', reasonId: 'Buat ilustrasi proses kreatif yang muncul dari buku kerja.', reasonEn: 'Create a creative process illustration emerging from a notebook.' },
    { toolId: 'object-meets-hand-drawn-doodle-ad', targetSlot: 'cover', reasonId: 'Gabungkan objek praktik dengan ilustrasi coretan tangan.', reasonEn: 'Combine a practical object with hand-drawn illustrations.' },
  ],
  'howto-survival': [
    { toolId: '3d-country-travel-guide', targetSlot: 'cover', reasonId: 'Buat peta lokasi dan area perjalanan alam terbuka.', reasonEn: 'Create a location map for outdoor travel.' },
    { toolId: 'extreme-wide-angle-portrait', targetSlot: 'cover', reasonId: 'Buat visual sudut lebar untuk konteks petualangan.', reasonEn: 'Create a wide-angle visual for an adventure setting.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Jelaskan peralatan atau bagian perlengkapan secara visual.', reasonEn: 'Explain equipment or gear components visually.' },
  ],
  'howto-repair': [
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Tunjukkan bagian dan komponen yang perlu diperiksa.', reasonEn: 'Show the parts and components to inspect.' },
    { toolId: 'multi-view-product-reference-sheet', targetSlot: 'product', reasonId: 'Buat referensi beberapa sisi objek sebelum diperbaiki.', reasonEn: 'Create a multi-view reference before repair.' },
    { toolId: 'industrial-packaging-reference-sheet', targetSlot: 'product', reasonId: 'Perlihatkan bentuk dan detail perangkat secara terstruktur.', reasonEn: 'Present device shape and details in a structured sheet.' },
  ],
  'howto-home-hacks': [
    { toolId: 'product-flat-lay-studio', targetSlot: 'product', reasonId: 'Susun alat dan bahan rumah tangga secara jelas dari atas.', reasonEn: 'Arrange household tools and materials in a clear top-down view.' },
    { toolId: 'minimal-warm-studio-product-photography', targetSlot: 'product', reasonId: 'Buat foto benda rumah tangga dengan latar sederhana.', reasonEn: 'Create a clean photo of a household object.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Jelaskan susunan atau cara kerja alat rumah tangga.', reasonEn: 'Explain the layout or operation of a household tool.' },
  ],
  'howto-gardening': [
    { toolId: 'product-flat-lay-studio', targetSlot: 'product', reasonId: 'Tata benih, media tanam, dan perlengkapan berkebun dari atas.', reasonEn: 'Arrange seeds, growing media, and gardening supplies from above.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Tunjukkan bagian tanaman atau susunan alat berkebun.', reasonEn: 'Show plant parts or the layout of gardening tools.' },
    { toolId: 'minimal-warm-studio-product-photography', targetSlot: 'product', reasonId: 'Buat foto tanaman atau produk berkebun dengan latar bersih.', reasonEn: 'Create a clean visual of a plant or gardening product.' },
  ],
  'howto-outdoor': [
    { toolId: '3d-country-travel-guide', targetSlot: 'cover', reasonId: 'Buat peta destinasi dan area petualangan.', reasonEn: 'Create a map of an outdoor destination or adventure area.' },
    { toolId: 'character-and-background-composite', targetSlot: 'model', reasonId: 'Tempatkan karakter di lingkungan alam yang sesuai.', reasonEn: 'Place a character in a matching outdoor environment.' },
    { toolId: 'extreme-wide-angle-portrait', targetSlot: 'model', reasonId: 'Buat perspektif action-camera yang dinamis.', reasonEn: 'Create a dynamic action-camera perspective.' },
  ],
  'howto-science': [
    { toolId: '3d-translucent-anatomy-visualization', targetSlot: 'cover', reasonId: 'Visualisasikan organ dan struktur tubuh secara tiga dimensi.', reasonEn: 'Visualize organs and body structures in 3D.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Jelaskan mekanisme atau komponen eksperimen.', reasonEn: 'Explain the mechanism or components of an experiment.' },
    { toolId: 'minimalist-black-white-illustration', targetSlot: 'cover', reasonId: 'Buat ilustrasi sederhana untuk membantu pemahaman konsep.', reasonEn: 'Create a simple illustration to explain a concept.' },
  ],
  'howto-art': [
    { toolId: 'notebook-breakout-3d-illusion', targetSlot: 'cover', reasonId: 'Buat konsep gambar yang seolah keluar dari buku sketsa.', reasonEn: 'Create an illustration that appears to emerge from a sketchbook.' },
    { toolId: 'fragmented-paper-portrait-poster', targetSlot: 'cover', reasonId: 'Eksplorasi teknik kolase dan tekstur kertas.', reasonEn: 'Explore collage techniques and paper textures.' },
    { toolId: 'object-meets-hand-drawn-doodle-ad', targetSlot: 'cover', reasonId: 'Gabungkan objek nyata dengan gambar doodle kreatif.', reasonEn: 'Combine a real object with creative doodle artwork.' },
  ],
  'howto-productivity': [
    { toolId: 'glassmorphism-ui-mockup-generator', targetSlot: 'cover', reasonId: 'Buat mockup dashboard, aplikasi, atau alur kerja digital.', reasonEn: 'Create a dashboard, app, or digital-workflow mockup.' },
    { toolId: 'isometric-technical-infographic', targetSlot: 'cover', reasonId: 'Jelaskan alur dan hubungan antarbagian secara visual.', reasonEn: 'Explain a workflow and its components visually.' },
    { toolId: '3d-kinetic-brand-typography', targetSlot: 'cover', reasonId: 'Buat judul visual yang menonjol untuk materi produktivitas.', reasonEn: 'Create a bold visual title for productivity content.' },
  ],
};

function buildCharacterTurnaroundPrimary(lang: 'id' | 'en'): RecommendedStudioTool {
  return {
    key: 'character_turnaround',
    studioTab: 'character_turnaround',
    title: 'Character Turnaround Studio v3',
    badge: lang === 'id' ? 'Studio Referensi Karakter' : 'Character Reference Studio',
    reason: lang === 'id'
      ? 'Buat lembar karakter dengan beberapa sudut tubuh dan ekspresi untuk menjaga tokoh tetap konsisten.'
      : 'Create a multi-angle character sheet and expressions to keep a character consistent.',
    previewUrl: '/previews/character-turnaround/character-turnaround-v3.jpg',
    fallbackPreviewUrl: '/previews/ai-image-tools/illustration-3d.jpg',
    targetSlot: 'model',
    inputMode: 'image_required',
    creditLabel: 'Kredit sesuai kualitas',
  };
}

const CHARACTER_STUDIO_CATEGORIES = new Set([
  'microdrama', 'relatable-animated', 'ai-transformation', 'kids-animation',
  'fantasy-mythology', 'social-relationship', 'mystery-horror',
]);

export function getCategoryToolRecommendations(
  categoryId: string,
  lang: 'id' | 'en' = 'id'
): CategoryToolBundle {
  const id = String(categoryId || '').trim();
  const prioritySpecs = CATEGORY_TOOL_MAP[id] || [];
  const priorityIds = new Set(prioritySpecs.map((spec) => spec.toolId));
  const additionalSpecs: RawToolSpec[] = [...RAW_TOOLS_BY_ID.values()]
    .filter((tool) =>
      !priorityIds.has(tool.id) &&
      (tool.primaryContentCategory === id || tool.relatedContentCategories?.includes(id))
    )
    .map((tool) => ({
      toolId: tool.id,
      targetSlot: tool.inputSlots?.[0]?.id === 'product' || tool.inputSlots?.[0]?.id === 'package'
        ? 'product'
        : tool.inputSlots?.[0]?.id === 'person' || tool.inputSlots?.[0]?.id === 'character' || tool.inputSlots?.[0]?.id === 'pet'
          ? 'model'
          : 'cover',
      reasonId: tool.primaryContentCategory === id
        ? 'Tool utama yang paling sesuai dengan kategori konten ini.'
        : 'Pilihan tambahan yang dapat mendukung visual kategori ini.',
      reasonEn: tool.primaryContentCategory === id
        ? 'A primary visual tool matched to this content category.'
        : 'An additional tool that can support this content category.',
    }));
  const tools = [...prioritySpecs, ...additionalSpecs]
    .map((spec) => buildAiImageToolRecommendation(spec, lang))
    .filter((item): item is RecommendedStudioTool => Boolean(item));
  const isCommercial = id === 'product-story' || id === 'affiliate-marketing';
  const fashionPrimary = isCommercial ? buildFashion3qvPrimary(lang) : undefined;
  const nonFashionPrimary = isCommercial ? buildPackshotPrimary(lang) : undefined;
  const featuredStudios = isCommercial
    ? [fashionPrimary!, nonFashionPrimary!]
    : CHARACTER_STUDIO_CATEGORIES.has(id)
      ? [buildCharacterTurnaroundPrimary(lang)]
      : [];

  return {
    categoryId: id,
    isCommercial,
    headline: lang === 'id' ? 'Peralatan visual yang cocok untuk kategori ini' : 'Visual tools matched to this category',
    subheadline: lang === 'id'
      ? 'Pilih alat bantu visual yang sesuai. Hasil gambar dapat digunakan sebagai referensi saat menyusun storyboard.'
      : 'Choose a matching visual tool. Generated images can be used as references when building a storyboard.',
    fashionPrimary,
    nonFashionPrimary,
    featuredStudios,
    tools,
  };
}

export function getCategoryToolRecommendations(
  categoryId: string,
  lang: 'id' | 'en' = 'id'
): CategoryToolBundle {
  const id = String(categoryId || 'time-travel').trim();
  const isCommercial = id === 'product-story' || id === 'affiliate-marketing';
  const specs = CATEGORY_TOOL_MAP[id] || CATEGORY_TOOL_MAP['time-travel'];
  const mappedTools = specs
    .map((s) => buildAiImageToolRecommendation(s, lang))
    .filter((item): item is RecommendedStudioTool => Boolean(item));

  if (isCommercial) {
    return {
      categoryId: id,
      isCommercial: true,
      headline:
        lang === 'id'
          ? 'Persiapan Aset Iklan Otomatis ke CODE BLOCK 1 (Pilih Jenis Produk)'
          : 'Prepare Ad Reference Assets Directly for CODE BLOCK 1',
      subheadline:
        lang === 'id'
          ? 'Buat foto referensi yang bersih terlebih dahulu — hasil generate akan langsung terpasang ke slot Produk / Model tanpa perlu download-upload ulang.'
          : 'Generate clean product or fashion sheets first — outputs attach directly to your Storyboard reference slots in 1 click.',
      fashionPrimary: buildFashion3qvPrimary(lang),
      nonFashionPrimary: buildPackshotPrimary(lang),
      tools: mappedTools,
    };
  }

  return {
    categoryId: id,
    isCommercial: false,
    headline:
      lang === 'id'
        ? 'AI Visual Tools Pendukung Kategori Ini'
        : 'Recommended AI Visual Tools for This Category',
    subheadline:
      lang === 'id'
        ? 'Siapkan kunci wajah pemeran, karakter 3D, atau gambar konsep pembuka — hasilnya dapat dikirim 1-klik langsung ke Storyboard ini.'
        : 'Create character face locks, 3D avatars, or concept visuals and send them straight into this Storyboard in 1 click.',
    tools: mappedTools,
  };
}

export interface LandingShowcaseItem {
  id: string;
  group: 'catalog' | 'fashion' | 'character3d' | 'culinary' | 'poster_ui';
  groupLabelId: string;
  groupLabelEn: string;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  badgeId: string;
  badgeEn: string;
  imageUrl: string;
  studioTab: StudioToolTabTarget;
  toolId?: string;
}

/**
 * Curated high-impact real output gallery for the Landing Page visual showcase.
 */
export const LANDING_SHOWCASE_ITEMS: LandingShowcaseItem[] = [
  {
    id: 'showcase-fashion-3qv',
    group: 'fashion',
    groupLabelId: 'Fashion & Potret',
    groupLabelEn: 'Fashion & Portrait',
    titleId: 'Outfit 3 Quarter View Studio',
    titleEn: 'Outfit 3 Quarter View Studio',
    descId: 'Gabungkan foto wajah model + pakaian menjadi lembar katalog 3 sudut (Kiri, Depan, Kanan) siap iklan video.',
    descEn: 'Combine model face + garment into a 3-angle catalog reference sheet ready for video ads.',
    badgeId: 'Fashion Studio · 3 Sudut',
    badgeEn: 'Fashion Studio · 3 Angles',
    imageUrl: '/previews/fashion-3qv/outfit-3-quarter-view.jpg',
    studioTab: 'fashion_3qv',
  },
  {
    id: 'showcase-packshot-luxury',
    group: 'catalog',
    groupLabelId: 'Katalog & Packshot',
    groupLabelEn: 'Product & Packshot',
    titleId: 'Product Packshot Studio v3 (Luxury Dark)',
    titleEn: 'Product Packshot Studio v3 (Luxury Dark)',
    descId: 'Ubah foto produk biasa menjadi foto katalog komersial dengan 10 material pencahayaan & inspeksi Vision QA.',
    descEn: 'Turn raw product photos into commercial studio packshots with material lighting & Vision QA.',
    badgeId: 'Packshot v3 · Vision QA',
    badgeEn: 'Packshot v3 · Vision QA',
    imageUrl: '/previews/packshot/luxury_dark.jpg',
    studioTab: 'packshot_studio',
  },
  {
    id: 'showcase-9panel-product',
    group: 'catalog',
    groupLabelId: 'Katalog & Packshot',
    groupLabelEn: 'Product & Packshot',
    titleId: 'Kampanye Produk 9 Panel Konsisten',
    titleEn: '9-Panel Product Campaign Grid',
    descId: 'Hasilkan 9 variasi sudut komersial dari satu foto referensi produk dengan bentuk & logo tetap utuh.',
    descEn: 'Generate a cohesive 9-panel commercial grid from a single product reference photo.',
    badgeId: 'AI Image Tool · 9 Panel',
    badgeEn: 'AI Image Tool · 9 Panels',
    imageUrl: '/previews/ai-image-tools/tools/9-panel-product-campaign-generator.jpg',
    studioTab: 'nano_banana_studio',
    toolId: '9-panel-product-campaign-generator',
  },
  {
    id: 'showcase-3d-transfer',
    group: 'character3d',
    groupLabelId: 'Karakter 3D & Animasi',
    groupLabelEn: '3D & Animation',
    titleId: 'Transfer Foto Wajah ke Karakter 3D',
    titleEn: 'Photo-to-3D Character Transfer',
    descId: 'Ubah selfie menjadi karakter animasi 3D bergaya sinematik untuk cerita anak, komedi & animasi relatable.',
    descEn: 'Transform an uploaded portrait into a stylized 3D animated character while keeping key traits.',
    badgeId: 'Foto ke 3D · Kunci Karakter',
    badgeEn: 'Photo-to-3D · Character Lock',
    imageUrl: '/previews/ai-image-tools/tools/photo-to-3d-character-transfer.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'photo-to-3d-character-transfer',
  },
  {
    id: 'showcase-culinary-nusantara',
    group: 'culinary',
    groupLabelId: 'Kuliner & Minuman',
    groupLabelEn: 'Food & Culinary',
    titleId: 'Infografis Kuliner Nusantara',
    titleEn: 'Indonesian Culinary Infographic',
    descId: 'Visualisasi hidangan Indonesia lengkap dengan bedah komponen bahan, rempah & tata letak editorial rapi.',
    descEn: 'Editorial food explainer showcasing authentic Indonesian dish ingredients and plating.',
    badgeId: 'Kuliner · Infografis Menu',
    badgeEn: 'Culinary · Dish Explainer',
    imageUrl: '/previews/ai-image-tools/tools/indonesian-food-explainer-infographic.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'indonesian-food-explainer-infographic',
  },
  {
    id: 'showcase-selfie-lock',
    group: 'fashion',
    groupLabelId: 'Fashion & Potret',
    groupLabelEn: 'Fashion & Portrait',
    titleId: 'Potret Sinematik Kunci Identitas Wajah',
    titleEn: 'Identity-Locked Cinematic Portrait',
    descId: 'Pertahankan 100% struktur wajah asli untuk kebutuhan pemeran utama microdrama, POV & editorial.',
    descEn: 'Preserve exact facial identity in dramatic cinematic lighting for drama & POV leads.',
    badgeId: 'Fotografi · Kunci Wajah',
    badgeEn: 'Photography · Face Lock',
    imageUrl: '/previews/ai-image-tools/tools/cinematic-selfie-identity-lock.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'cinematic-selfie-identity-lock',
  },
  {
    id: 'showcase-skincare-luxury',
    group: 'catalog',
    groupLabelId: 'Katalog & Packshot',
    groupLabelEn: 'Product & Packshot',
    titleId: 'Kampanye Skincare & Kosmetik Premium',
    titleEn: 'Luxury Skincare Campaign',
    descId: 'Visual iklan botol serum & kosmetik berkelas tinggi dengan pantulan kaca lembut siap marketplace & Reels.',
    descEn: 'High-end skincare bottle campaign with soft caustic reflections for beauty brands.',
    badgeId: 'Produk · Kecantikan',
    badgeEn: 'Product · Beauty Ad',
    imageUrl: '/previews/ai-image-tools/tools/luxury-skincare-campaign.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'luxury-skincare-campaign',
  },
  {
    id: 'showcase-expression-grid',
    group: 'fashion',
    groupLabelId: 'Fashion & Potret',
    groupLabelEn: 'Fashion & Portrait',
    titleId: 'Grid Multi-Ekspresi Pemeran Cerita',
    titleEn: 'Multi-Expression Actor Grid',
    descId: 'Buat lembar ekspresi emosi karakter yang konsisten untuk acuan akting di semua adegan storyboard.',
    descEn: 'Generate a multi-emotion actor reference sheet for consistent scene-by-scene storytelling.',
    badgeId: 'Fotografi · 9 Ekspresi',
    badgeEn: 'Photography · Expression Sheet',
    imageUrl: '/previews/ai-image-tools/tools/multi-expression-portrait-grid.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'multi-expression-portrait-grid',
  },
  {
    id: 'showcase-3d-worldmap',
    group: 'character3d',
    groupLabelId: 'Karakter 3D & Animasi',
    groupLabelEn: '3D & Animation',
    titleId: 'Generator Peta Dunia & Kerajaan 3D',
    titleEn: '3D World & Fantasy Map Generator',
    descId: 'Bangun peta pulau diorama 3D mendetail untuk cerita sejarah, petualangan survival, fantasi & What-If.',
    descEn: 'Build miniature isometric 3D world maps for fantasy, history, and adventure videos.',
    badgeId: '3D Diorama · Worldbuilding',
    badgeEn: '3D Diorama · Worldbuilding',
    imageUrl: '/previews/ai-image-tools/tools/fictional-world-3d-map-generator.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'fictional-world-3d-map-generator',
  },
  {
    id: 'showcase-food-macro',
    group: 'culinary',
    groupLabelId: 'Kuliner & Minuman',
    groupLabelEn: 'Food & Culinary',
    titleId: 'Fotografi Makro Kuliner Komersial',
    titleEn: 'Commercial Culinary Macro Shot',
    descId: 'Tangkap detail keju meleleh, uap hangat & tekstur makanan tajam untuk iklan F&B berkonversi tinggi.',
    descEn: 'Capture mouthwatering cheese-pull, steam, and crisp culinary textures for F&B ads.',
    badgeId: 'Kuliner · Iklan F&B',
    badgeEn: 'Culinary · F&B Hero',
    imageUrl: '/previews/ai-image-tools/tools/pizza-cheese-pull-macro.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'pizza-cheese-pull-macro',
  },
  {
    id: 'showcase-isometric-info',
    group: 'poster_ui',
    groupLabelId: 'Poster, Sains & UI',
    groupLabelEn: 'Poster, Science & UI',
    titleId: 'Infografis Teknis Isometrik 3D',
    titleEn: '3D Isometric Technical Infographic',
    descId: 'Jelaskan cara kerja mesin, DIY, restorasi & fakta edukasi lewat diagram potongan 3D yang jernih.',
    descEn: 'Explain mechanics, DIY builds, and science facts through crisp 3D cutaway diagrams.',
    badgeId: 'Edukasi & DIY · 3D Diagram',
    badgeEn: 'Education & DIY · 3D Cutaway',
    imageUrl: '/previews/ai-image-tools/tools/isometric-technical-infographic.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'isometric-technical-infographic',
  },
  {
    id: 'showcase-high-fashion-poster',
    group: 'poster_ui',
    groupLabelId: 'Poster, Sains & UI',
    groupLabelEn: 'Poster, Science & UI',
    titleId: 'Poster Editorial High-Fashion & Cover',
    titleEn: 'High-Fashion Editorial Poster',
    descId: 'Susun poster cover kampanye dan sampul episode Reels/TikTok dengan tipografi majalah modern.',
    descEn: 'Compose magazine-grade campaign posters and Reels/TikTok episode covers.',
    badgeId: 'Poster · Sampul Kampanye',
    badgeEn: 'Poster · Campaign Cover',
    imageUrl: '/previews/ai-image-tools/tools/personal-high-fashion-poster.jpg',
    studioTab: 'nano_banana_studio',
    toolId: 'personal-high-fashion-poster',
  },
];
