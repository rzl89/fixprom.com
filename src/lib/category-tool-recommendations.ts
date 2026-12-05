import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import {
  getAiImageToolDisplay,
  getAiImageToolPreview,
} from '@/data/ai-image-tools-meta';
import type { BridgeTargetSlot } from '@/stores/studio-bridge-store';

export type StudioToolTabTarget = 'fashion_3qv' | 'packshot_studio' | 'nano_banana_studio';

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
  }
>(
  (NANO_BANANA_TOOLS as Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    inputMode: 'image_required' | 'image_optional' | 'text_only';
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
    previewUrl: '/previews/ai-image-tools/tools/model-reference-fashion-campaign.jpg',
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
  // ── 1. Commercial & Affiliate (2) ──
  'product-story': [
    {
      toolId: '9-panel-product-campaign-generator',
      targetSlot: 'product',
      reasonId: 'Buat contact sheet kampanye produk 9 panel dari 1 foto produk',
      reasonEn: 'Generate a 9-panel product campaign sheet from 1 product photo',
    },
    {
      toolId: 'product-identity-protection-ad',
      targetSlot: 'product',
      reasonId: 'Foto iklan hero dengan kunci bentuk & label kemasan asli',
      reasonEn: 'Hero ad visual preserving exact packaging shape and label',
    },
    {
      toolId: 'face-preserved-fashion-editorial',
      targetSlot: 'model',
      reasonId: 'Siapkan foto model brand dengan wajah terkunci presisi',
      reasonEn: 'Prepare a brand model portrait with locked facial identity',
    },
  ],
  'affiliate-marketing': [
    {
      toolId: 'product-reference-9-panel-storyboard',
      targetSlot: 'product',
      reasonId: 'Susun grid visual 9 panel review produk siap keranjang kuning',
      reasonEn: 'Build a 9-panel product showcase grid for affiliate reviews',
    },
    {
      toolId: 'pov-retail-advertisement-poster',
      targetSlot: 'product',
      reasonId: 'Visual POV tangan memegang produk yang natural untuk hook 3 detik',
      reasonEn: 'First-person POV retail visual for high-converting 3s hooks',
    },
    {
      toolId: 'luxury-skincare-campaign',
      targetSlot: 'product',
      reasonId: 'Visual kosmetik & produk kecantikan berkelas studio',
      reasonEn: 'Studio-grade beauty and skincare product campaign visual',
    },
  ],

  // ── 2. Culinary & Food (2) ──
  'howto-cooking': [
    {
      toolId: 'step-by-step-recipe-visual',
      targetSlot: 'cover',
      reasonId: 'Visual tahapan resep memasak yang rapi untuk panduan & cover',
      reasonEn: 'Clean step-by-step recipe visual for tutorial covers',
    },
    {
      toolId: 'indonesian-food-explainer-infographic',
      targetSlot: 'cover',
      reasonId: 'Infografis komponen hidangan & rempah kuliner Nusantara',
      reasonEn: 'Explainer infographic highlighting Indonesian dish ingredients',
    },
    {
      toolId: 'cinematic-selfie-identity-lock',
      targetSlot: 'model',
      reasonId: 'Kunci wajah host / chef agar konsisten di seluruh panel masak',
      reasonEn: 'Lock chef / presenter face identity across cooking scenes',
    },
  ],
  'food-imagination': [
    {
      toolId: 'cinematic-food-advertising',
      targetSlot: 'cover',
      reasonId: 'Visual makanan dramatis sinematik dengan efek uap & pencahayaan',
      reasonEn: 'Dramatic cinematic food visual with steam and studio lighting',
    },
    {
      toolId: 'pizza-cheese-pull-macro',
      targetSlot: 'cover',
      reasonId: 'Close-up tekstur makanan super lezat untuk hook pembuka',
      reasonEn: 'Mouthwatering macro food texture shot for opening hooks',
    },
    {
      toolId: 'food-photo-to-poster-generator',
      targetSlot: 'model',
      reasonId: 'Ubah foto makanan biasa menjadi visual sinematik memukau',
      reasonEn: 'Transform a casual dish photo into a cinematic hero visual',
    },
  ],

  // ── 3. Animation, 3D, Stickman, Pets & Miniature (6) ──
  'kids-animation': [
    {
      toolId: 'photo-to-3d-character-transfer',
      targetSlot: 'model',
      reasonId: 'Ubah foto wajah asli jadi karakter animasi 3D ramah anak',
      reasonEn: 'Turn a real face photo into a Pixar-style 3D character anchor',
    },
    {
      toolId: '3d-plush-character-generator',
      targetSlot: 'model',
      reasonId: 'Buat tokoh dongeng bertekstur boneka 3D lembut & konsisten',
      reasonEn: 'Create a cute 3D plush storybook character reference',
    },
    {
      toolId: 'palm-sized-chibi-character',
      targetSlot: 'model',
      reasonId: 'Desain karakter chibi imut untuk tokoh utama cerita anak',
      reasonEn: 'Design an adorable chibi character anchor for kids stories',
    },
  ],
  'relatable-animated': [
    {
      toolId: '3d-character-caricature',
      targetSlot: 'model',
      reasonId: 'Ubah foto wajah jadi karikatur 3D ekspresif untuk cerita keseharian',
      reasonEn: 'Turn a portrait into an expressive 3D caricature character',
    },
    {
      toolId: '3d-character-sticker-generator',
      targetSlot: 'model',
      reasonId: 'Buat lembar ekspresi karakter 3D (kaget, lelah, senang) dari 1 foto',
      reasonEn: 'Create a multi-expression 3D character sheet from 1 photo',
    },
    {
      toolId: 'photo-to-3d-character-transfer',
      targetSlot: 'model',
      reasonId: 'Konversi foto selfie menjadi karakter animasi 3D konsisten',
      reasonEn: 'Convert a selfie into a consistent 3D animated protagonist',
    },
  ],
  'ai-transformation': [
    {
      toolId: 'photo-to-3d-character-transfer',
      targetSlot: 'model',
      reasonId: 'Transformasikan foto subjek nyata ke wujud karakter 3D baru',
      reasonEn: 'Transform a real subject photo into a stylized 3D form',
    },
    {
      toolId: 'smartphone-surreal-portrait-composite',
      targetSlot: 'model',
      reasonId: 'Efek visual subjek menembus dimensi layar smartphone',
      reasonEn: 'Surreal composite of your subject breaking out of a screen',
    },
    {
      toolId: 'vintage-character-fashion-editorial',
      targetSlot: 'model',
      reasonId: 'Transformasi gaya & era karakter dengan wajah tetap terkunci',
      reasonEn: 'Transform era and styling while locking facial identity',
    },
  ],
  stickman: [
    {
      toolId: 'minimalist-black-white-illustration',
      targetSlot: 'cover',
      reasonId: 'Ilustrasi garis hitam-putih minimalis selaras estetika Stickman',
      reasonEn: 'Clean black-and-white line illustration matching Stickman style',
    },
    {
      toolId: 'object-meets-hand-drawn-doodle-ad',
      targetSlot: 'cover',
      reasonId: 'Perpaduan objek nyata dengan coretan karakter gambar tangan',
      reasonEn: 'Playful blend of real objects with hand-drawn line characters',
    },
    {
      toolId: 'notebook-breakout-3d-illusion',
      targetSlot: 'cover',
      reasonId: 'Ilusi karakter sketsa buku tulis yang hidup keluar kertas',
      reasonEn: 'Notebook sketch character coming to life off the page',
    },
  ],
  'animal-pet': [
    {
      toolId: 'anthropomorphic-streetwear-pet',
      targetSlot: 'cover',
      reasonId: 'Buat karakter hewan penuh kepribadian & ekspresi menggemaskan',
      reasonEn: 'Create an expressive, personality-packed pet character',
    },
    {
      toolId: '3d-plush-character-generator',
      targetSlot: 'cover',
      reasonId: 'Visualisasi karakter hewan 3D berbulu lembut siap animasi',
      reasonEn: 'Soft 3D stylized animal character concept for animation',
    },
    {
      toolId: 'palm-sized-chibi-character',
      targetSlot: 'cover',
      reasonId: 'Konsep hewan mungil lucu di telapak tangan untuk hook viral',
      reasonEn: 'Tiny palm-sized cute creature concept for viral hooks',
    },
  ],
  'miniature-giant': [
    {
      toolId: 'palm-sized-chibi-character',
      targetSlot: 'model',
      reasonId: 'Ubah karakter menjadi figur skala miniatur di telapak tangan',
      reasonEn: 'Scale your character down to a miniature palm-sized figure',
    },
    {
      toolId: 'giant-fountain-pen-fantasy-artwork',
      targetSlot: 'cover',
      reasonId: 'Komposisi kontras objek raksasa vs manusia mikro yang epik',
      reasonEn: 'Surreal giant-object vs tiny-human scale contrast artwork',
    },
    {
      toolId: 'monumental-3d-brand-sculpture',
      targetSlot: 'cover',
      reasonId: 'Visualisasi struktur skala raksasa di tengah kota/lanskap',
      reasonEn: 'Monumental giant-scale structure towering over a landscape',
    },
  ],

  // ── 4. Drama, POV, Social, Comedy, Mystery & Scenic (7) ──
  microdrama: [
    {
      toolId: 'multi-expression-portrait-grid',
      targetSlot: 'model',
      reasonId: 'Buat lembar ekspresi emosi pemeran drama agar akting konsisten',
      reasonEn: 'Generate an emotional expression sheet for your lead actor',
    },
    {
      toolId: 'cinematic-selfie-identity-lock',
      targetSlot: 'model',
      reasonId: 'Kunci wajah pemeran utama dari foto selfie untuk 8 panel drama',
      reasonEn: 'Lock lead character facial identity from a single selfie',
    },
    {
      toolId: '9-panel-consistent-photoshoot',
      targetSlot: 'model',
      reasonId: '9 variasi sudut kamera & pose karakter yang 100% seragam',
      reasonEn: '9 consistent camera angles and poses for the same character',
    },
  ],
  'social-relationship': [
    {
      toolId: 'multi-expression-portrait-grid',
      targetSlot: 'model',
      reasonId: 'Referensi ekspresi hangat, haru & konflik hubungan keluarga/sosial',
      reasonEn: 'Character expression grid for emotional relationship beats',
    },
    {
      toolId: 'cinematic-selfie-identity-lock',
      targetSlot: 'model',
      reasonId: 'Pertahankan kemiripan wajah pemeran di setiap adegan dialog',
      reasonEn: 'Keep actor facial likeness consistent across dialogue scenes',
    },
    {
      toolId: 'rainy-window-cinematic-photography',
      targetSlot: 'cover',
      reasonId: 'Visual melankolis sinematik untuk cover cerita romansa/keluarga',
      reasonEn: 'Moody window-light portrait for heartfelt story covers',
    },
  ],
  'pov-experience': [
    {
      toolId: 'extreme-wide-angle-portrait',
      targetSlot: 'model',
      reasonId: 'Perspektif lensa lebar dinamis khas sudut pandang POV aksi',
      reasonEn: 'Dynamic ultra-wide lens perspective ideal for POV storytelling',
    },
    {
      toolId: 'transparent-floor-perspective-shot',
      targetSlot: 'cover',
      reasonId: 'Sudut kamera ekstrem memicu adrenalin di 3 detik pertama',
      reasonEn: 'Vertigo-inducing camera angle for high-retention 3s hooks',
    },
    {
      toolId: 'cinematic-selfie-identity-lock',
      targetSlot: 'model',
      reasonId: 'Kunci wajah tokoh POV saat kamera berbalik ke arah karakter',
      reasonEn: 'Lock protagonist face for reverse-angle POV reaction shots',
    },
  ],
  'challenges-journey': [
    {
      toolId: 'character-and-background-composite',
      targetSlot: 'model',
      reasonId: 'Gabungkan foto tokoh utama dengan lokasi medan perjuangan',
      reasonEn: 'Composite your protagonist seamlessly into the journey setting',
    },
    {
      toolId: 'sports-tribute-double-exposure-poster',
      targetSlot: 'cover',
      reasonId: 'Poster heroik perjalanan & transformasi perjuangan tokoh',
      reasonEn: 'Heroic double-exposure poster for challenge & grit stories',
    },
    {
      toolId: 'cinematic-selfie-identity-lock',
      targetSlot: 'model',
      reasonId: 'Kunci identitas wajah tokoh dari awal hingga garis akhir',
      reasonEn: 'Preserve protagonist identity from start to finish line',
    },
  ],
  'comedy-meme': [
    {
      toolId: '3d-character-caricature',
      targetSlot: 'model',
      reasonId: 'Ubah wajah pemeran jadi karikatur ekspresif untuk sketsa komedi',
      reasonEn: 'Create an expressive stylized caricature for comedy skits',
    },
    {
      toolId: 'multi-expression-portrait-grid',
      targetSlot: 'model',
      reasonId: 'Grid wajah reaksi konyol, panik & punchline komedi',
      reasonEn: 'Reaction face grid for deadpan and punchline moments',
    },
    {
      toolId: 'gen-z-photo-collage-generator',
      targetSlot: 'cover',
      reasonId: 'Thumbnail kolase enerjik bergaya sosial media viral',
      reasonEn: 'Playful Gen-Z collage thumbnail for viral comedy clips',
    },
  ],
  'mystery-horror': [
    {
      toolId: 'motion-blur-silhouette-photography',
      targetSlot: 'cover',
      reasonId: 'Visual siluet misterius & atmosfer tegang penuh tanda tanya',
      reasonEn: 'Eerie motion-blur silhouette for suspenseful horror hooks',
    },
    {
      toolId: 'rainy-window-cinematic-photography',
      targetSlot: 'cover',
      reasonId: 'Suasana malam hujan remang sinematik untuk cerita urban legend',
      reasonEn: 'Dark moody rain-soaked atmosphere for mystery stories',
    },
    {
      toolId: 'black-white-fashion-portrait',
      targetSlot: 'model',
      reasonId: 'Potret kontras bayangan tajam (chiaroscuro) untuk pemeran misteri',
      reasonEn: 'High-contrast dramatic shadow portrait for thriller leads',
    },
  ],
  'scenic-aesthetic': [
    {
      toolId: 'rainy-window-cinematic-photography',
      targetSlot: 'cover',
      reasonId: 'Atmosfer tenang hujan & bokeh lampu kota bergaya sinematik',
      reasonEn: 'Calm cinematic rain and warm city bokeh mood piece',
    },
    {
      toolId: '3d-country-travel-guide',
      targetSlot: 'cover',
      reasonId: 'Visual lanskap & ikon destinasi estetik penuh detail',
      reasonEn: 'Detailed scenic destination landmark visual',
    },
    {
      toolId: 'futuristic-civilization-worldbuilding',
      targetSlot: 'cover',
      reasonId: 'Panorama arsitektur & alam imajinatif beresolusi tinggi',
      reasonEn: 'Breathtaking architectural and natural panorama concept',
    },
  ],

  // ── 5. History, What-If, Education, Fantasy & How-To/DIY (14) ──
  'time-travel': [
    {
      toolId: 'vintage-character-fashion-editorial',
      targetSlot: 'model',
      reasonId: 'Ubah foto pemeran ke busana & nuansa era tempo dulu',
      reasonEn: 'Place your character into authentic period attire & film tone',
    },
    {
      toolId: 'futuristic-civilization-worldbuilding',
      targetSlot: 'cover',
      reasonId: 'Visualisasi kota masa depan untuk lompatan waktu sci-fi',
      reasonEn: 'Futuristic civilization concept for sci-fi time jumps',
    },
    {
      toolId: '3d-country-travel-guide',
      targetSlot: 'cover',
      reasonId: 'Peta & landmark ikonik lintas sejarah peradaban',
      reasonEn: 'Historical landmark diorama for era-jumping stories',
    },
  ],
  'what-if': [
    {
      toolId: 'futuristic-civilization-worldbuilding',
      targetSlot: 'cover',
      reasonId: 'Visualisasi skenario dunia alternatif "Bagaimana Jika..."',
      reasonEn: 'Visualize alternate-reality "What If" world scenarios',
    },
    {
      toolId: 'fictional-world-3d-map-generator',
      targetSlot: 'cover',
      reasonId: 'Peta 3D perubahan geografi atau peradaban alternatif',
      reasonEn: '3D world map illustrating alternate history or geography',
    },
    {
      toolId: 'smartphone-surreal-portrait-composite',
      targetSlot: 'model',
      reasonId: 'Komposit surealis eksperimen pikiran penarik rasa penasaran',
      reasonEn: 'Mind-bending surreal composite for thought experiments',
    },
  ],
  'educational-facts': [
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Infografis potongan 3D isometrik untuk menjelaskan cara kerja',
      reasonEn: '3D isometric cutaway infographic explaining how things work',
    },
    {
      toolId: '3d-translucent-anatomy-visualization',
      targetSlot: 'cover',
      reasonId: 'Visualisasi struktur anatomi / bagian dalam objek secara transparan',
      reasonEn: 'Translucent 3D internal structure & science visualization',
    },
    {
      toolId: 'monochrome-studio-headshot',
      targetSlot: 'model',
      reasonId: 'Potret bersih narator / edukator untuk karakter pembawa fakta',
      reasonEn: 'Clean studio portrait for your educational presenter',
    },
  ],
  'fantasy-mythology': [
    {
      toolId: 'fictional-world-3d-map-generator',
      targetSlot: 'cover',
      reasonId: 'Peta kerajaan, pulau legenda & dunia mitologi Nusantara 3D',
      reasonEn: '3D realm map for Nusantara legends and fantasy worlds',
    },
    {
      toolId: 'giant-fountain-pen-fantasy-artwork',
      targetSlot: 'cover',
      reasonId: 'Seni konsep fantasi epik dengan pencahayaan magis',
      reasonEn: 'Epic fantasy concept artwork with magical lighting',
    },
    {
      toolId: 'character-and-background-composite',
      targetSlot: 'model',
      reasonId: 'Tempatkan foto pemeran langsung ke latar dunia legenda',
      reasonEn: 'Composite your character reference into a mythic realm',
    },
  ],
  'satisfying-restoration': [
    {
      toolId: 'industrial-packaging-reference-sheet',
      targetSlot: 'cover',
      reasonId: 'Lembar referensi objek multi-sudut agar bentuk barang konsisten',
      reasonEn: 'Multi-angle object sheet keeping restored item geometry locked',
    },
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Diagram komponen dalam objek sebelum dibongkar & dibersihkan',
      reasonEn: 'Internal parts breakdown diagram for restoration steps',
    },
    {
      toolId: 'minimal-warm-studio-product-photography',
      targetSlot: 'cover',
      reasonId: 'Visual hasil akhir restorasi berkilau seperti baru di meja kerja',
      reasonEn: 'Pristine "after restoration" hero reveal shot',
    },
  ],
  'howto-science': [
    {
      toolId: '3d-translucent-anatomy-visualization',
      targetSlot: 'cover',
      reasonId: 'Visualisasi reaksi & struktur sains transparan berdetail tinggi',
      reasonEn: 'High-detail translucent 3D scientific mechanism render',
    },
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Skema alat & tahapan eksperimen sains yang mudah dipahami',
      reasonEn: 'Clear 3D apparatus diagram for science experiments',
    },
    {
      toolId: 'brand-logo-ice-sculpture',
      targetSlot: 'cover',
      reasonId: 'Visual material fisik es, kristal & pembiasan cahaya',
      reasonEn: 'Physical ice, crystal & optical refraction experiment visual',
    },
  ],
  'howto-diy': [
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Blueprint perakitan proyek DIY & kerajinan tangan langkah demi langkah',
      reasonEn: 'Step-by-step isometric DIY assembly blueprint',
    },
    {
      toolId: 'notebook-breakout-3d-illusion',
      targetSlot: 'cover',
      reasonId: 'Sketsa rancangan kerajinan yang muncul menjadi objek 3D nyata',
      reasonEn: 'Craft blueprint sketch emerging into a finished 3D build',
    },
    {
      toolId: 'ai-product-flat-lay-generator',
      targetSlot: 'cover',
      reasonId: 'Susunan rapi alat & bahan proyek DIY dari tampak atas (flat-lay)',
      reasonEn: 'Overhead flat-lay of DIY tools and craft materials',
    },
  ],
  'howto-repair': [
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Bedah komponen mesin / elektronik untuk panduan servis akurat',
      reasonEn: 'Technical cutaway diagram of mechanical/electronic parts',
    },
    {
      toolId: 'vehicle-reference-social-poster',
      targetSlot: 'cover',
      reasonId: 'Poster & visual kendaraan tajam untuk konten servis otomotif',
      reasonEn: 'Sharp automotive visual for vehicle repair tutorials',
    },
    {
      toolId: 'industrial-packaging-reference-sheet',
      targetSlot: 'cover',
      reasonId: 'Tampak depan, samping & detail perangkat yang diperbaiki',
      reasonEn: 'Orthographic multi-view reference of repaired hardware',
    },
  ],
  'howto-home-hacks': [
    {
      toolId: 'minimal-warm-studio-product-photography',
      targetSlot: 'cover',
      reasonId: 'Visual ruangan & peralatan rumah bersih setelah life-hack',
      reasonEn: 'Clean, warm organized home aesthetic for life-hack reveals',
    },
    {
      toolId: 'ai-product-flat-lay-generator',
      targetSlot: 'cover',
      reasonId: 'Flat-lay perlengkapan rumah tangga sederhana yang digunakan',
      reasonEn: 'Tidy flat-lay of everyday household hack items',
    },
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Ilustrasi ringkas trik penataan & solusi masalah rumah',
      reasonEn: 'Visual explainer of clever home organization tricks',
    },
  ],
  'howto-gardening': [
    {
      toolId: 'product-ingredient-flat-lay',
      targetSlot: 'cover',
      reasonId: 'Komposisi bibit, daun segar, tanah & nutrisi organik tampak atas',
      reasonEn: 'Botanical flat-lay of seeds, foliage, and organic nutrients',
    },
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Potongan melintang lapisan pot, akar & drainase media tanam',
      reasonEn: '3D cross-section of soil layers, roots, and drainage',
    },
    {
      toolId: 'minimal-warm-studio-product-photography',
      targetSlot: 'cover',
      reasonId: 'Foto tanaman hias bercahaya matahari pagi untuk cover tutorial',
      reasonEn: 'Sunlit indoor plant showcase for gardening covers',
    },
  ],
  'howto-survival': [
    {
      toolId: 'fictional-world-3d-map-generator',
      targetSlot: 'cover',
      reasonId: 'Peta topografi medan hutan, sungai & lokasi shelter survival',
      reasonEn: '3D terrain map showing wilderness shelter & water routes',
    },
    {
      toolId: 'isometric-technical-infographic',
      targetSlot: 'cover',
      reasonId: 'Diagram konstruksi bivak, simpul tali & penyaring air alam',
      reasonEn: 'Technical diagram of bushcraft shelter & water filtration',
    },
    {
      toolId: 'extreme-wide-angle-portrait',
      targetSlot: 'model',
      reasonId: 'Potret instruktur survival di alam liar dengan lensa lebar',
      reasonEn: 'Wide-angle wilderness instructor reference portrait',
    },
  ],
  'howto-outdoor': [
    {
      toolId: '3d-country-travel-guide',
      targetSlot: 'cover',
      reasonId: 'Visualisasi rute pendakian, camping & destinasi alam 3D',
      reasonEn: '3D outdoor trail and camping destination visual guide',
    },
    {
      toolId: 'character-and-background-composite',
      targetSlot: 'model',
      reasonId: 'Gabungkan foto host petualang dengan latar gunung/pantai',
      reasonEn: 'Composite presenter photo into mountain or coastal scenery',
    },
    {
      toolId: 'extreme-wide-angle-portrait',
      targetSlot: 'model',
      reasonId: 'Sudut kamera action-cam dinamis untuk pembuka konten outdoor',
      reasonEn: 'Action-cam wide perspective for outdoor adventure hooks',
    },
  ],
  'howto-art': [
    {
      toolId: 'notebook-breakout-3d-illusion',
      targetSlot: 'cover',
      reasonId: 'Efek lukisan/sketsa yang timbul hidup dari buku gambar',
      reasonEn: 'Sketchbook drawing bursting into 3D life',
    },
    {
      toolId: 'fragmented-paper-portrait-poster',
      targetSlot: 'cover',
      reasonId: 'Karya kolase potongan kertas & tekstur artistik berlapis',
      reasonEn: 'Layered paper-cutout fine art portrait composition',
    },
    {
      toolId: 'object-meets-hand-drawn-doodle-ad',
      targetSlot: 'cover',
      reasonId: 'Eksplorasi ilustrasi garis tangan kreatif dengan objek meja seni',
      reasonEn: 'Creative hand-drawn doodle mixed with studio art supplies',
    },
  ],
  'howto-productivity': [
    {
      toolId: 'glassmorphism-ui-mockup-generator',
      targetSlot: 'cover',
      reasonId: 'Visual sistem digital, tracker fokus & alur kerja modern',
      reasonEn: 'Sleek glassmorphism productivity dashboard & workflow visual',
    },
    {
      toolId: 'weekly-meal-prep-visual-planner',
      targetSlot: 'cover',
      reasonId: 'Susunan jadwal & perencana mingguan yang terstruktur rapi',
      reasonEn: 'Structured weekly planner visual grid',
    },
    {
      toolId: 'monochrome-studio-headshot',
      targetSlot: 'model',
      reasonId: 'Potret rapi host / kreator produktivitas untuk kunci karakter',
      reasonEn: 'Crisp studio presenter portrait for creator consistency',
    },
  ],
};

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
    imageUrl: '/previews/ai-image-tools/tools/model-reference-fashion-campaign.jpg',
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
