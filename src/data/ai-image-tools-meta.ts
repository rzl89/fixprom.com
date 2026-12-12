import aiImageToolPreviewsJson from './ai-image-tools-previews.json';
import { AI_IMAGE_TOOL_INPUT_ASSIST } from './ai-image-tools-placeholders';
import { AI_IMAGE_TOOL_OUTCOMES } from './ai-image-tools-outcomes';

export interface AiImageCategoryMeta {
  id: string;
  previewImage: string;
  symbol: string;
  labelId: string;
  labelEn: string;
  badgeId: string;
  badgeEn: string;
  summaryId: string;
  summaryEn: string;
}

export interface AiImageToolDisplayMeta {
  functionId: string;
  functionEn: string;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  previewImage?: string;
}

const AI_IMAGE_TOOL_PREVIEWS_MAP = aiImageToolPreviewsJson as Record<string, string>;

export const AI_IMAGE_CATEGORY_META: Record<string, AiImageCategoryMeta> = {
  Photography: {
    id: 'Photography',
    previewImage: '/previews/ai-image-tools/photography.jpg',
    symbol: '◉',
    labelId: 'Fotografi & Editorial',
    labelEn: 'Photography & Editorial',
    badgeId: 'Potret, Fashion & Sinematik',
    badgeEn: 'Portrait, Fashion & Cinematic',
    summaryId: 'Outfit 3 Quarter View Studio (katalog busana 3 sudut), potret kunci identitas wajah, editorial majalah, dan fotografi sinematik.',
    summaryEn: 'Outfit 3 Quarter View Studio (3-angle fashion sheet), identity-locked portraits, fashion editorials, and cinematic photography.',
  },
  'Illustration & 3D': {
    id: 'Illustration & 3D',
    previewImage: '/previews/ai-image-tools/illustration-3d.jpg',
    symbol: '◇',
    labelId: 'Ilustrasi & Karakter 3D',
    labelEn: 'Illustration & 3D Character',
    badgeId: 'Karakter 3D, Stiker & Peta',
    badgeEn: '3D Character, Stickers & Maps',
    summaryId: 'Transfer foto ke karakter 3D, stiker 3×3, figur chibi/bobblehead, kemasan 3D, dan peta infografis 3D.',
    summaryEn: 'Photo-to-3D character transfer, 3×3 sticker sets, chibi/collectible figures, 3D packaging, and 3D world maps.',
  },
  'Product & Brand': {
    id: 'Product & Brand',
    previewImage: '/previews/ai-image-tools/product-brand.jpg',
    symbol: '▣',
    labelId: 'Produk & Kampanye Brand',
    labelEn: 'Product & Brand Campaign',
    badgeId: 'Katalog, Flat-Lay & Iklan',
    badgeEn: 'Catalog, Flat-Lay & Brand Ads',
    summaryId: 'Product Packshot Studio v3 (+ Vision QA), iklan proteksi identitas produk, flat-lay katalog, dan kampanye brand 9 panel.',
    summaryEn: 'Product Packshot Studio v3 (+ Vision QA), product identity-locked ads, catalog flat-lays, and 9-panel brand campaigns.',
  },
  'Food & Drink': {
    id: 'Food & Drink',
    previewImage: '/previews/ai-image-tools/food-drink.jpg',
    symbol: '✳',
    labelId: 'Kuliner & Minuman',
    labelEn: 'Food & Drink Commercial',
    badgeId: 'Foto Menu & Infografis Resep',
    badgeEn: 'Menu Ads & Recipe Infographics',
    summaryId: 'Foto komersial makanan & minuman, poster promosi kuliner, makro tekstur lezat, dan infografis resep rapi.',
    summaryEn: 'Commercial food & beverage ads, culinary promo posters, appetizing macro shots, and clean recipe infographics.',
  },
  'Poster Design': {
    id: 'Poster Design',
    previewImage: '/previews/ai-image-tools/poster-design.jpg',
    symbol: '▤',
    labelId: 'Desain Poster & Kampanye',
    labelEn: 'Poster & Campaign Design',
    badgeId: 'Poster Fashion, Sosial & Kolase',
    badgeEn: 'Fashion, Social & Collage Posters',
    summaryId: 'Poster fashion high-end, poster otomotif, komposit karakter + background, double exposure, dan kolase digital.',
    summaryEn: 'High-fashion posters, automotive social posters, character + background composites, and editorial collages.',
  },
  'UI & Graphic': {
    id: 'UI & Graphic',
    previewImage: '/previews/ai-image-tools/ui-graphic.jpg',
    symbol: '▦',
    labelId: 'UI Mockup, Tipografi & Grafis',
    labelEn: 'UI Mockup, Typography & Graphic',
    badgeId: 'UI App, Infografis & Tipografi',
    badgeEn: 'App UI, Infographics & Type',
    summaryId: 'Mockup UI glassmorphism, infografis teknis isometrik, storyboard produk 9 panel, dan tipografi 3D ekspresif.',
    summaryEn: 'Glassmorphism UI mockups, isometric technical infographics, 9-panel product storyboards, and 3D typography.',
  },
};

export const AI_IMAGE_TOOL_META: Record<string, AiImageToolDisplayMeta> = {
  // ── Photography (16 tools) ──
  'cinematic-selfie-identity-lock': {
    functionId: 'Fotografi · Potret Kunci Wajah',
    functionEn: 'Photography · Identity-Locked Selfie',
    titleId: 'Potret Selfie Sinematik (Kunci Identitas)',
    titleEn: 'Photography — Identity-Locked Cinematic Selfie',
    descId: 'Ubah foto selfie menjadi potret sinematik sudut lebar tanpa mengubah struktur wajah asli.',
    descEn: 'Turn an uploaded selfie into a dramatic top-down cinematic portrait while preserving facial identity.',
  },
  'face-preserved-fashion-editorial': {
    functionId: 'Fotografi · Editorial Fashion Wajah Asli',
    functionEn: 'Photography · Face-Preserved Editorial',
    titleId: 'Editorial Fashion Sinematik (Wajah Terkunci)',
    titleEn: 'Photography — Face-Preserved Fashion Editorial',
    descId: 'Buat pemotretan fashion editorial bercahaya alami menggunakan referensi wajah pengguna.',
    descEn: 'Create a sunlit fashion editorial portrait strictly preserving the uploaded face reference.',
  },
  'black-white-fashion-portrait': {
    functionId: 'Fotografi · Potret Monokrom Editorial',
    functionEn: 'Photography · Monochrome Fashion Portrait',
    titleId: 'Potret Fashion Hitam Putih Klasik',
    titleEn: 'Photography — Monochrome Fashion Portrait',
    descId: 'Hasilkan potret editorial hitam-putih bertekstur tajam dari foto referensi model.',
    descEn: 'Generate a refined black-and-white editorial portrait from your uploaded model photo.',
  },
  'night-station-streetwear-portrait': {
    functionId: 'Fotografi · Streetwear Malam Sinematik',
    functionEn: 'Photography · Night Streetwear Scene',
    titleId: 'Potret Streetwear Stasiun Malam',
    titleEn: 'Photography — Night Station Streetwear Scene',
    descId: 'Tempatkan subjek foto ke adegan streetwear sinematik di peron stasiun malam hari.',
    descEn: 'Place the uploaded person into a moody cinematic night-station streetwear photograph.',
  },
  'smartphone-surreal-portrait-composite': {
    functionId: 'Fotografi · Komposit Perspektif 3D Layar',
    functionEn: 'Photography · Surreal Screen Breakout',
    titleId: 'Komposit Potret Keluar Layar Smartphone',
    titleEn: 'Photography — Smartphone Breakout Composite',
    descId: 'Buat komposisi surealis subjek menembus layar ponsel menggunakan foto referensi Anda.',
    descEn: 'Build a dimensional-break portrait composite emerging from a smartphone screen.',
  },
  'vintage-character-fashion-editorial': {
    functionId: 'Fotografi · Editorial Fashion Retro',
    functionEn: 'Photography · Vintage Fashion Editorial',
    titleId: 'Potret Editorial Fashion Bergaya Vintage',
    titleEn: 'Photography — Vintage Fashion Editorial',
    descId: 'Transformasikan foto wajah ke pemotretan majalah fashion klasik bernuansa film analog.',
    descEn: 'Reimagine the uploaded person in a nostalgic film-grain vintage fashion editorial.',
  },
  'motion-blur-silhouette-photography': {
    functionId: 'Fotografi · Siluet Slow-Shutter',
    functionEn: 'Photography · Slow-Shutter Motion Blur',
    titleId: 'Fotografi Siluet Motion Blur Artistik',
    titleEn: 'Photography — Slow-Shutter Motion Silhouette',
    descId: 'Buat foto panning dramatis dengan siluet bergerak, butiran film, dan cahaya atmosferik.',
    descEn: 'Create a dramatic slow-shutter panning photo with glowing atmosphere and film grain.',
  },
  'transparent-floor-perspective-shot': {
    functionId: 'Fotografi · Sudut Pandang Bawah Kaca',
    functionEn: 'Photography · Low-Angle Glass Perspective',
    titleId: 'Fotografi Perspektif Lantai Kaca Transparan',
    titleEn: 'Photography — Glass-Floor Upward Perspective',
    descId: 'Hasilkan sudut kamera unik dari bawah lantai kaca transparan dengan subjek berjalan di atasnya.',
    descEn: 'Capture a striking upward camera perspective through a transparent glass floor.',
  },
  '9-panel-consistent-photoshoot': {
    functionId: 'Fotografi · Kontak Sheet 9 Pose Konsisten',
    functionEn: 'Photography · 9-Panel Consistent Shoot',
    titleId: 'Grid Pemotretan 9 Pose Konsisten (3×3)',
    titleEn: 'Photography — 9-Panel Consistent Photoshoot',
    descId: 'Buat 9 frame pemotretan selaras dengan subjek, busana, dan pencahayaan yang konsisten.',
    descEn: 'Generate a coordinated 3×3 photoshoot grid keeping subject, outfit, and lighting consistent.',
  },
  'gen-z-photo-collage-generator': {
    functionId: 'Fotografi · Kolase Editorial Kasual',
    functionEn: 'Photography · Lifestyle Editorial Collage',
    titleId: 'Kolase Foto Editorial Gaya Gen-Z (9 Panel)',
    titleEn: 'Photography — Gen-Z Editorial Photo Collage',
    descId: 'Buat kolase 9 panel bergaya flash kamera kasual dengan identitas visual yang kohesif.',
    descEn: 'Create a 9-panel candid flash editorial collage with a cohesive lifestyle aesthetic.',
  },
  'fashion-magazine-portrait': {
    functionId: 'Fotografi · Sampul & Pictorial Majalah',
    functionEn: 'Photography · High-Fashion Pictorial',
    titleId: 'Potret Pictorial Majalah High-Fashion',
    titleEn: 'Photography — High-Fashion Magazine Pictorial',
    descId: 'Hasilkan potret pictorial sekelas majalah mode dengan komposisi dan pencahayaan studio.',
    descEn: 'Create a high-fashion magazine pictorial portrait with refined editorial framing.',
  },
  'monochrome-studio-headshot': {
    functionId: 'Fotografi · Headshot Profil Profesional',
    functionEn: 'Photography · Monochrome Studio Headshot',
    titleId: 'Headshot Studio Hitam Putih Profesional',
    titleEn: 'Photography — Monochrome Studio Headshot',
    descId: 'Buat foto profil close-up hitam putih di studio dengan detail tekstur kulit natural.',
    descEn: 'Generate a crisp black-and-white studio headshot with natural skin micro-texture.',
  },
  'minimalist-tailored-editorial-portrait': {
    functionId: 'Fotografi · Potret Busana Tailored',
    functionEn: 'Photography · Minimalist Tailored Portrait',
    titleId: 'Potret Studio Minimalis Busana Tailored',
    titleEn: 'Photography — Minimalist Tailored Portrait',
    descId: 'Potret close-up studio bergaya minimalis dengan fokus pada potongan busana rapi dan kulit alami.',
    descEn: 'Create a clean studio close-up showcasing tailored fashion styling and natural skin.',
  },
  'multi-expression-portrait-grid': {
    functionId: 'Fotografi · Lembar Ekspresi Wajah',
    functionEn: 'Photography · Multi-Expression Sheet',
    titleId: 'Grid Potret Multi-Ekspresi Konsisten',
    titleEn: 'Photography — Multi-Expression Portrait Grid',
    descId: 'Hasilkan grid potret berbagai ekspresi wajah dengan pencahayaan dan penataan yang seragam.',
    descEn: 'Generate a multi-expression portrait sheet with uniform studio lighting and spacing.',
  },
  'extreme-wide-angle-portrait': {
    functionId: 'Fotografi · Lensa Ultra-Wide Dinamis',
    functionEn: 'Photography · Ultra-Wide Low-Angle Shot',
    titleId: 'Potret Sudut Rendah Lensa Ultra-Wide',
    titleEn: 'Photography — Ultra-Wide Low-Angle Portrait',
    descId: 'Buat potret ekspresif bersudut rendah dengan perspektif foreground lensa ultra-lebar.',
    descEn: 'Create a bold low-angle ultra-wide portrait with dynamic foreground perspective.',
  },
  'rainy-window-cinematic-photography': {
    functionId: 'Fotografi · Potret Kafe Atmosfer Hujan',
    functionEn: 'Photography · Moody Rainy-Window Shot',
    titleId: 'Potret Sinematik Balik Jendela Hujan',
    titleEn: 'Photography — Rainy-Window Café Portrait',
    descId: 'Hasilkan potret sinematik penuh suasana di balik kaca kafe berembun dan rintik hujan.',
    descEn: 'Capture a moody cinematic café portrait framed through rain-streaked glass.',
  },

  // ── Illustration & 3D (16 tools) ──
  'industrial-packaging-reference-sheet': {
    functionId: 'Ilustrasi & 3D · Lembar Desain Kemasan',
    functionEn: '3D & Design · Packaging Reference Sheet',
    titleId: 'Lembar Referensi Desain Kemasan 3D',
    titleEn: '3D Design — Industrial Packaging Sheet',
    descId: 'Buat lembar presentasi kemasan 3D multi-sudut dari foto referensi kemasan produk.',
    descEn: 'Build a multi-angle 3D industrial packaging presentation sheet from a package photo.',
  },
  '3d-character-caricature': {
    functionId: 'Ilustrasi & 3D · Karikatur Wajah 3D',
    functionEn: '3D Character · Stylized Caricature',
    titleId: 'Karikatur Karakter 3D dari Foto Wajah',
    titleEn: '3D Character — Stylized Portrait Caricature',
    descId: 'Ubah foto wajah pengguna menjadi karakter karikatur 3D ekspresif bertekstur halus.',
    descEn: 'Transform an uploaded person photo into a polished stylized 3D caricature.',
  },
  '3d-character-sticker-generator': {
    functionId: 'Ilustrasi & 3D · Paket Stiker 9 Ekspresi',
    functionEn: '3D Character · 3×3 Sticker Pack',
    titleId: 'Generator Paket Stiker Karakter 3D (3×3)',
    titleEn: '3D Character — 9-Pack Expression Stickers',
    descId: 'Buat set 9 stiker karakter 3D konsisten berbagai ekspresi dari satu foto wajah.',
    descEn: 'Create a consistent 3×3 3D character sticker pack based on an uploaded face photo.',
  },
  'palm-sized-chibi-character': {
    functionId: 'Ilustrasi & 3D · Figur Miniatur Chibi',
    functionEn: '3D Character · Palm-Sized Chibi Figure',
    titleId: 'Figur Miniatur Chibi 3D di Telapak Tangan',
    titleEn: '3D Character — Palm-Sized Chibi Figure',
    descId: 'Ubah subjek foto menjadi figur chibi mungil yang berdiri di atas telapak tangan.',
    descEn: 'Turn an uploaded character/person into a miniature chibi figure held in a hand.',
  },
  'photo-to-3d-character-transfer': {
    functionId: 'Ilustrasi & 3D · Konversi Foto ke 3D',
    functionEn: '3D Character · Photo-to-3D Transfer',
    titleId: 'Transfer Foto Asli ke Karakter Animasi 3D',
    titleEn: '3D Character — Full Photo-to-3D Transfer',
    descId: 'Konversi identitas, pose, dan komposisi foto asli menjadi render karakter 3D utuh.',
    descEn: 'Transfer identity, pose, and framing from your photo into a stylized 3D character.',
  },
  'frosted-glass-product-packaging': {
    functionId: 'Ilustrasi & 3D · Render Kemasan Kaca Buram',
    functionEn: '3D Render · Frosted-Glass Packaging',
    titleId: 'Render 3D Kemasan Efek Frosted Glass',
    titleEn: '3D Render — Frosted-Glass Product Object',
    descId: 'Rekonstruksi kemasan produk yang diunggah menjadi objek 3D kaca buram translusen.',
    descEn: 'Recreate an uploaded product package as a translucent frosted-glass 3D sculpture.',
  },
  '3d-country-travel-guide': {
    functionId: 'Ilustrasi & 3D · Peta Wisata Diorama 3D',
    functionEn: '3D Infographic · Country Travel Diorama',
    titleId: 'Peta Panduan Wisata Negara 3D Relief',
    titleEn: '3D Infographic — Country Travel Relief Map',
    descId: 'Buat infografis peta relief 3D lengkap dengan ikon landmark untuk negara pilihan.',
    descEn: 'Generate a raised 3D terrain travel-guide map infographic with iconic landmarks.',
  },
  'minimalist-black-white-illustration': {
    functionId: 'Ilustrasi & 3D · Ilustrasi Editorial Garis',
    functionEn: 'Illustration · Monochrome Editorial Art',
    titleId: 'Ilustrasi Editorial Hitam Putih Minimalis',
    titleEn: 'Illustration — Minimalist Monochrome Editorial',
    descId: 'Hasilkan ilustrasi editorial monokrom bersih untuk artikel, buku, atau branding.',
    descEn: 'Create a clean black-and-white editorial illustration for articles or brand stories.',
  },
  'fictional-world-3d-map-generator': {
    functionId: 'Ilustrasi & 3D · Peta Dunia Fantasi 3D',
    functionEn: '3D Worldbuilding · Fictional Universe Map',
    titleId: 'Generator Peta Dunia Fiksi & Fantasi 3D',
    titleEn: '3D Worldbuilding — Fictional Realm Map',
    descId: 'Bangun peta infografis 3D mendetail untuk semesta cerita fiksi, game, atau film.',
    descEn: 'Build an isometric 3D world-guide map for a fictional universe, game, or story.',
  },
  'giant-fountain-pen-fantasy-artwork': {
    functionId: 'Ilustrasi & 3D · Seni Konsep Surealis',
    functionEn: 'Concept Art · Surreal Ink World',
    titleId: 'Karya Fantasi Pena Raksasa & Dunia Tinta',
    titleEn: 'Concept Art — Giant Fountain-Pen Ink World',
    descId: 'Buat ilustrasi surealis dunia imajinatif yang mengalir keluar dari ujung pena raksasa.',
    descEn: 'Create surreal fantasy artwork with a miniature world flowing from a giant fountain pen.',
  },
  '3d-plush-character-generator': {
    functionId: 'Ilustrasi & 3D · Desain Boneka Plush 3D',
    functionEn: '3D Toy Design · Soft Plush Character',
    titleId: 'Desain Karakter Boneka Plush Lembut 3D',
    titleEn: '3D Toy Design — Soft Plush Character',
    descId: 'Buat karakter boneka kain lembut dengan tekstur serat realistis dan proporsi menggemaskan.',
    descEn: 'Design a tactile soft-toy plush character with realistic fabric fuzz and stitching.',
  },
  'anthropomorphic-streetwear-pet': {
    functionId: 'Ilustrasi & 3D · Maskot Hewan Streetwear',
    functionEn: '3D Mascot · Streetwear Animal Character',
    titleId: 'Karakter 3D Hewan Bergaya Streetwear',
    titleEn: '3D Mascot — Streetwear Animal Character',
    descId: 'Hasilkan karakter hewan antropomorfik full-body dalam balutan outfit streetwear modern.',
    descEn: 'Generate a full-body 3D animal mascot styled in contemporary urban streetwear.',
  },
  'notebook-breakout-3d-illusion': {
    functionId: 'Ilustrasi & 3D · Ilusi Pop-Out Buku Catatan',
    functionEn: '3D Illusion · Notebook Page Pop-Out',
    titleId: 'Ilusi 3D Karakter Muncul dari Buku Sketsa',
    titleEn: '3D Illusion — Sketchbook Pop-Out Scene',
    descId: 'Buat ilusi visual karakter 3D hidup yang melompat keluar dari halaman sketsa buku.',
    descEn: 'Create a playful 3D illusion of a lively character emerging from a notebook sketch.',
  },
  'brand-logo-ice-sculpture': {
    functionId: 'Ilustrasi & 3D · Pahatan Es Logo 3D',
    functionEn: '3D Render · Crystal Ice Brand Sculpture',
    titleId: 'Pahatan Es Kristal 3D dari Konsep Logo',
    titleEn: '3D Render — Brand Logo Ice Sculpture',
    descId: 'Ubah simbol atau konsep brand menjadi pahatan es kristal 3D fotorealistik.',
    descEn: 'Turn a brand mark or symbol concept into a photorealistic translucent 3D ice sculpture.',
  },
  '3d-translucent-anatomy-visualization': {
    functionId: 'Ilustrasi & 3D · Visualisasi Translusen',
    functionEn: '3D Visualization · Translucent Cutaway',
    titleId: 'Visualisasi 3D Anatomi / Objek Translusen',
    titleEn: '3D Visualization — Translucent Studio Object',
    descId: 'Buat objek konseptual 3D tembus pandang dengan struktur internal dan cahaya studio bersih.',
    descEn: 'Render a conceptual translucent 3D object revealing internal structure under studio light.',
  },
  'bobblehead-collectible-character': {
    functionId: 'Ilustrasi & 3D · Figur Koleksi Vinyl',
    functionEn: '3D Collectible · Bobblehead Figurine',
    titleId: 'Desain Figur Koleksi Bobblehead 3D',
    titleEn: '3D Collectible — Custom Bobblehead Figurine',
    descId: 'Rancang figur koleksi bobblehead detail lengkap dengan dudukan display dari deskripsi subjek.',
    descEn: 'Create a detailed collectible bobblehead figurine on a display base from text.',
  },

  // ── Product & Brand (16 tools) ──
  'ai-product-flat-lay-generator': {
    functionId: 'Produk & Brand · Flat-Lay Katalog Atas',
    functionEn: 'Product & Brand · Top-Down Hero Flat-Lay',
    titleId: 'Flat-Lay Katalog Produk (Kunci Bentuk Asli)',
    titleEn: 'Product Studio — Hero Flat-Lay Composition',
    descId: 'Susun foto flat-lay dari atas dengan produk unggahan tetap utuh sebagai objek utama.',
    descEn: 'Compose a styled overhead flat-lay keeping your uploaded product as the exact hero item.',
  },
  '9-panel-product-campaign-generator': {
    functionId: 'Produk & Brand · Grid Kampanye 9 Panel',
    functionEn: 'Product & Brand · 3×3 Campaign Grid',
    titleId: 'Grid Kampanye Iklan Produk 9 Panel (3×3)',
    titleEn: 'Product Campaign — 9-Panel Cohesive Grid',
    descId: 'Hasilkan 9 variasi visual kampanye terkoordinasi dalam satu grid dari 1 foto produk.',
    descEn: 'Build a coordinated 3×3 commercial campaign grid from a single uploaded product photo.',
  },
  'product-identity-protection-ad': {
    functionId: 'Produk & Brand · Iklan Proteksi Label',
    functionEn: 'Product & Brand · Label-Locked Commercial',
    titleId: 'Iklan Komersial Produk (Proteksi Label & Bentuk)',
    titleEn: 'Product Ad — Identity & Label-Protected Hero',
    descId: 'Buat visual iklan komersial sambil menjaga bentuk, warna, dan teks label produk asli.',
    descEn: 'Generate a commercial product ad preserving original packaging shape, logo, and label.',
  },
  'multi-view-product-reference-sheet': {
    functionId: 'Produk & Brand · Lembar Multi-Sudut Produk',
    functionEn: 'Product & Brand · Multi-Angle Spec Sheet',
    titleId: 'Lembar Presentasi Multi-Sudut Produk',
    titleEn: 'Product Studio — Multi-View Reference Sheet',
    descId: 'Buat lembar referensi produk dari berbagai sudut untuk kebutuhan katalog dan desain.',
    descEn: 'Create a clean multi-angle product presentation sheet from an uploaded product image.',
  },
  'product-jar-hero-advertisement': {
    functionId: 'Produk & Brand · Hero Shot Kemasan Jar',
    functionEn: 'Product & Brand · Jar & Bottle Hero Ad',
    titleId: 'Iklan Hero Kemasan Jar & Kosmetik Premium',
    titleEn: 'Product Ad — Premium Jar & Bottle Hero Shot',
    descId: 'Rancang iklan hero dramatis untuk produk jar/botol dengan label asli tetap presisi.',
    descEn: 'Create a dramatic hero advertisement preserving your uploaded jar, cap, and label details.',
  },
  'luxury-skincare-campaign': {
    functionId: 'Produk & Brand · Kampanye Skincare Mewah',
    functionEn: 'Product & Brand · Luxury Skincare Visual',
    titleId: 'Kampanye Visual Skincare & Beauty Mewah',
    titleEn: 'Product Ad — Luxury Skincare Editorial',
    descId: 'Hasilkan foto kampanye skincare berkelas dengan pencahayaan lembut dan produk asli terkunci.',
    descEn: 'Produce a high-end skincare campaign scene using your uploaded product as the exact hero.',
  },
  'cloud-shaped-brand-logo': {
    functionId: 'Produk & Brand · Visual Brand Awan Langit',
    functionEn: 'Brand Concept · Sky Cloud Brand Mark',
    titleId: 'Visual Brand Bentuk Awan Sinematik di Langit',
    titleEn: 'Brand Concept — Surreal Cloud-Shaped Logo',
    descId: 'Bentuk formasi awan fotorealistik di langit cerah menyerupai simbol atau identitas brand.',
    descEn: 'Shape a photorealistic sky cloud formation around your brand symbol or concept.',
  },
  'monumental-3d-brand-sculpture': {
    functionId: 'Produk & Brand · Monumen Fisik Brand',
    functionEn: 'Brand Concept · Architectural Brand Monolith',
    titleId: 'Instalasi Patung Monumen Brand 3D',
    titleEn: 'Brand Concept — Monumental 3D Brand Sculpture',
    descId: 'Wujudkan identitas brand menjadi instalasi patung arsitektural megah di ruang publik.',
    descEn: 'Visualize a monumental physical 3D architectural sculpture inspired by your brand.',
  },
  'brand-semantic-editorial-campaign': {
    functionId: 'Produk & Brand · Kampanye Storytelling',
    functionEn: 'Brand Campaign · Visual Metaphor Editorial',
    titleId: 'Visual Kampanye Editorial Metafora Brand',
    titleEn: 'Brand Campaign — Semantic Metaphor Editorial',
    descId: 'Rancang visual iklan konseptual berlapis dengan motif visual yang memperkuat pesan brand.',
    descEn: 'Craft a conceptual brand-led editorial visual with layered storytelling motifs.',
  },
  'integrated-brand-campaign-visual': {
    functionId: 'Produk & Brand · Key Visual 2D + 3D',
    functionEn: 'Brand Campaign · Hybrid 2D/3D Key Visual',
    titleId: 'Key Visual Kampanye Brand Hibrida 2D & 3D',
    titleEn: 'Brand Campaign — Integrated 2D & 3D Key Visual',
    descId: 'Padukan elemen grafis 2D dan objek 3D dengan hierarki pesan iklan yang terstruktur.',
    descEn: 'Combine 2D graphic hierarchy and 3D hero visuals into one cohesive brand campaign.',
  },
  'low-angle-hero-product-campaign': {
    functionId: 'Produk & Brand · Hero Produk Sudut Rendah',
    functionEn: 'Product Campaign · Low-Angle Foreground Hero',
    titleId: 'Kampanye Produk Hero Sudut Kamera Rendah',
    titleEn: 'Product Campaign — Low-Angle Hero Perspective',
    descId: 'Tampilkan produk secara dominan dekat lensa kamera dengan gaya kampanye fashion modern.',
    descEn: 'Present a hero product prominently close to the lens in a bold low-angle campaign shot.',
  },
  'typography-mask-brand-poster': {
    functionId: 'Produk & Brand · Poster Masking Tipografi',
    functionEn: 'Brand Poster · Bold Typography Mask',
    titleId: 'Poster Brand dengan Masking Huruf Raksasa',
    titleEn: 'Brand Poster — Bold Typography Mask Visual',
    descId: 'Gunakan nama brand berukuran besar sebagai masking visual berisikan fotografi produk.',
    descEn: 'Use oversized brand typography as a dramatic visual mask framing your campaign scene.',
  },
  'macro-embroidered-textile-campaign': {
    functionId: 'Produk & Brand · Makro Bordir & Tekstil',
    functionEn: 'Brand Craft · Macro Embroidery Texture',
    titleId: 'Visual Makro Detail Bordir & Tekstil Brand',
    titleEn: 'Brand Craft — Macro Embroidered Textile Shot',
    descId: 'Tampilkan kemewahan jahitan benang dan bordir logo secara close-up makro ultra-detail.',
    descEn: 'Showcase intricate stitched threads and embroidered brand details in macro close-up.',
  },
  'product-ingredient-flat-lay': {
    functionId: 'Produk & Brand · Flat-Lay Bahan Alami',
    functionEn: 'Product Studio · Ingredient Story Flat-Lay',
    titleId: 'Flat-Lay Produk & Komposisi Bahan Baku',
    titleEn: 'Product Studio — Hero & Ingredients Flat-Lay',
    descId: 'Susun produk di tengah bahan-bahan alami pendukungnya untuk menonjolkan formula produk.',
    descEn: 'Surround a hero product with fresh raw ingredients to highlight its natural formulation.',
  },
  'pov-retail-advertisement-poster': {
    functionId: 'Produk & Brand · Poster Iklan Retail POV',
    functionEn: 'Retail Ad · POV Headline Campaign Poster',
    titleId: 'Poster Iklan Retail Sudut Pandang POV',
    titleEn: 'Retail Ad — Bold POV Headline Poster',
    descId: 'Buat poster promosi retail sudut pandang orang pertama lengkap dengan ruang headline tegas.',
    descEn: 'Create an energetic first-person POV retail ad poster with bold headline hierarchy.',
  },
  'minimal-warm-studio-product-photography': {
    functionId: 'Produk & Brand · Foto Studio Cahaya Hangat',
    functionEn: 'Product Studio · Warm Sunlit Minimalism',
    titleId: 'Fotografi Produk Studio Minimalis Cahaya Hangat',
    titleEn: 'Product Studio — Minimal Warm Sunlit Shot',
    descId: 'Hasilkan foto produk studio bersih dengan bayangan sinar matahari sore yang lembut.',
    descEn: 'Capture minimalist warm studio product photography with soft directional sunlight.',
  },

  // ── Food & Drink (13 tools) ──
  'food-identity-preservation-ad': {
    functionId: 'Kuliner · Iklan Menu (Bentuk Asli Terjaga)',
    functionEn: 'Food & Drink · Dish-Preserved Commercial Ad',
    titleId: 'Iklan Foto Menu Kuliner (Hidangan Asli Terkunci)',
    titleEn: 'Food Ad — Dish Identity-Preserved Commercial',
    descId: 'Tingkatkan foto makanan asli menjadi iklan komersial tanpa mengubah bentuk hidangan.',
    descEn: 'Elevate an uploaded dish photo into a commercial ad while preserving its real ingredients.',
  },
  'taco-commercial-recomposition': {
    functionId: 'Kuliner · Rekomposisi Foto Fast-Food',
    functionEn: 'Food & Drink · Street-Food Studio Upgrade',
    titleId: 'Rekomposisi Komersial Hidangan Cepat Saji',
    titleEn: 'Food Ad — Commercial Street-Food Recomposition',
    descId: 'Tata ulang pencahayaan dan latar foto camilan/makanan menjadi standar iklan restoran.',
    descEn: 'Recompose an uploaded handheld food reference into a crisp studio commercial shot.',
  },
  'chocolate-bar-hero-advertisement': {
    functionId: 'Kuliner · Hero Shot Cokelat & Camilan',
    functionEn: 'Food & Drink · Confectionery & Snack Hero Ad',
    titleId: 'Iklan Hero Cokelat, Snack & Kemasan Manis',
    titleEn: 'Food Ad — Indulgent Snack & Chocolate Hero',
    descId: 'Buat visual iklan menggugah selera dari foto produk cokelat, kue, atau snack kemasan.',
    descEn: 'Create an indulgent hero commercial visual around your uploaded snack or chocolate bar.',
  },
  'food-photo-to-poster-generator': {
    functionId: 'Kuliner · Ubah Foto Menu Jadi Poster Promo',
    functionEn: 'Food & Drink · Menu Photo to Promo Poster',
    titleId: 'Konversi Foto Makanan ke Poster Promosi Siap Pakai',
    titleEn: 'Food Poster — Menu Photo-to-Ad Generator',
    descId: 'Ubah foto menu restoran menjadi poster promosi kuliner profesional dengan tata letak rapi.',
    descEn: 'Transform an uploaded dish photo into a polished restaurant promotional poster.',
  },
  'indonesian-food-explainer-infographic': {
    functionId: 'Kuliner · Infografis Kuliner Nusantara',
    functionEn: 'Food Infographic · Indonesian Dish Breakdown',
    titleId: 'Infografis Komposisi Kuliner Nusantara',
    titleEn: 'Food Infographic — Indonesian Dish Explainer',
    descId: 'Buat infografis fotorealistik hidangan Indonesia lengkap dengan label komponen bumbu & lauk.',
    descEn: 'Generate a photorealistic Indonesian dish infographic with clear ingredient callouts.',
  },
  'cinematic-food-advertising': {
    functionId: 'Kuliner · Fotografi Iklan Sinematik',
    functionEn: 'Food & Drink · Dramatic Culinary Campaign',
    titleId: 'Fotografi Iklan Kuliner Pencahayaan Sinematik',
    titleEn: 'Food Ad — Cinematic Culinary Photography',
    descId: 'Hasilkan visual iklan kuliner dramatis dengan uap hangat, tekstur renyah, dan cahaya terarah.',
    descEn: 'Create dramatic editorial food advertising with rich steam, texture, and directional light.',
  },
  'technical-food-infographic': {
    functionId: 'Kuliner · Anatomi & Anotasi Bahan Hidangan',
    functionEn: 'Food Infographic · Annotated Dish Anatomy',
    titleId: 'Infografis Teknis Anatomi & Lapisan Makanan',
    titleEn: 'Food Infographic — Technical Dish Anatomy',
    descId: 'Tampilkan bedah komponen hidangan lengkap dengan garis penunjuk dan label bahan.',
    descEn: 'Build a clean annotated food anatomy infographic with ingredient callout lines.',
  },
  'hyper-realistic-commercial-food-photography': {
    functionId: 'Kuliner · Foto Menu Komersial Resolusi Tinggi',
    functionEn: 'Food Studio · Hyper-Real Menu Photography',
    titleId: 'Fotografi Menu Komersial Hiper-Realistis',
    titleEn: 'Food Studio — Commercial Menu Hero Photo',
    descId: 'Buat foto menu restoran kelas atas dengan kilau saus alami dan pencahayaan menggugah selera.',
    descEn: 'Produce appetizing commercial menu photography with natural glaze and crisp detail.',
  },
  'pizza-cheese-pull-macro': {
    functionId: 'Kuliner · Close-Up Makro Tekstur Lelehan',
    functionEn: 'Food Macro · Melted Cheese-Pull Close-Up',
    titleId: 'Foto Makro Sinematik Tarikan Keju Lumer',
    titleEn: 'Food Macro — Dramatic Cheese-Pull Close-Up',
    descId: 'Rekam momen close-up dramatis lelehan keju dan tekstur hangat hidangan panggang.',
    descEn: 'Capture an ultra-appetizing macro close-up with dramatic melted cheese pull.',
  },
  'iced-tea-donut-flat-lay': {
    functionId: 'Kuliner · Flat-Lay Kafe, Minuman & Pastry',
    functionEn: 'Café Styling · Overhead Drink & Pastry',
    titleId: 'Flat-Lay Estetik Minuman Dingin & Bakery Kafe',
    titleEn: 'Café Styling — Iced Drink & Pastry Flat-Lay',
    descId: 'Susun foto overhead hangat untuk menu minuman segar, kopi, teh, dan pastry kafe.',
    descEn: 'Create a cozy sunlit overhead café flat-lay featuring chilled drinks and pastries.',
  },
  'minimalist-recipe-infographic': {
    functionId: 'Kuliner · Kartu Resep & Takaran Bahan',
    functionEn: 'Food Content · Clean Recipe Card Poster',
    titleId: 'Infografis Kartu Resep & Bahan Minimalis',
    titleEn: 'Food Content — Minimalist Recipe Infographic',
    descId: 'Buat poster resep rapi berisi foto bahan-bahan berlabel dalam tata letak bersih.',
    descEn: 'Design a clean structured recipe infographic with labeled ingredients and clean grid.',
  },
  'weekly-meal-prep-visual-planner': {
    functionId: 'Kuliner · Panduan Meal-Prep & Nutrisi',
    functionEn: 'Food & Wellness · Weekly Meal-Prep Board',
    titleId: 'Poster Visual Meal-Prep Mingguan & Kalori',
    titleEn: 'Food Content — Weekly Meal-Prep Visual Guide',
    descId: 'Susun panduan visual menu sehat mingguan dalam kotak bekal rapi beserta info nutrisi.',
    descEn: 'Create a balanced weekly meal-prep visual planner with organized containers and macros.',
  },
  'step-by-step-recipe-visual': {
    functionId: 'Kuliner · Panduan Memasak Langkah demi Langkah',
    functionEn: 'Food Content · Step-by-Step Cooking Guide',
    titleId: 'Infografis Visual Langkah Memasak (Step-by-Step)',
    titleEn: 'Food Content — Step-by-Step Cooking Visual',
    descId: 'Visualisasikan tahapan memasak dari bahan mentah hingga sajian matang secara berurutan.',
    descEn: 'Illustrate sequential cooking stages from raw prep to plated dish in one visual.',
  },

  // ── Poster Design (11 tools) ──
  'personal-high-fashion-poster': {
    functionId: 'Desain Poster · Poster Personal High-Fashion',
    functionEn: 'Poster Design · Personal Fashion Cover',
    titleId: 'Poster Majalah High-Fashion dari Foto Wajah',
    titleEn: 'Poster Design — Personal High-Fashion Cover',
    descId: 'Rancang poster fashion kelas atas yang menampilkan subjek dari foto unggahan Anda.',
    descEn: 'Design a striking high-fashion editorial poster featuring the person in your photo.',
  },
  'oversized-product-fashion-poster': {
    functionId: 'Desain Poster · Poster Produk Skala Raksasa',
    functionEn: 'Poster Design · Surreal Giant-Prop Ad',
    titleId: 'Poster Editorial dengan Produk Skala Raksasa',
    titleEn: 'Poster Design — Oversized Hero Product Poster',
    descId: 'Jadikan foto produk Anda sebagai properti raksasa ikonik di tengah poster fashion.',
    descEn: 'Turn your uploaded product into a monumental oversized prop in a fashion poster.',
  },
  'model-reference-fashion-campaign': {
    functionId: 'Desain Poster · Poster Kampanye Model Brand',
    functionEn: 'Poster Design · Model-Led Brand Campaign',
    titleId: 'Poster Kampanye Brand dengan Referensi Model',
    titleEn: 'Poster Design — Model-Reference Campaign Ad',
    descId: 'Buat poster kampanye komersial siap tayang menggunakan referensi wajah model pilihan.',
    descEn: 'Create a commercial fashion campaign poster locking the uploaded model identity.',
  },
  'vehicle-reference-social-poster': {
    functionId: 'Desain Poster · Poster Otomotif Sosial Media',
    functionEn: 'Poster Design · Automotive Social Poster',
    titleId: 'Poster Otomotif Dinamis dari Foto Kendaraan',
    titleEn: 'Poster Design — Vehicle Social Campaign',
    descId: 'Ubah foto mobil atau motor menjadi poster sosial media sinematik tanpa mengubah bodi asli.',
    descEn: 'Build a bold automotive social poster keeping your uploaded vehicle accurate.',
  },
  'character-and-background-composite': {
    functionId: 'Desain Poster · Penggabung Subjek + Latar',
    functionEn: 'Poster Design · Subject + Scene Composite',
    titleId: 'Komposit Presisi Subjek & Latar Pilihan (2 Foto)',
    titleEn: 'Poster Design — Dual-Image Scene Composite',
    descId: 'Gabungkan foto subjek/karakter dan foto background terpisah dengan pencahayaan menyatu.',
    descEn: 'Seamlessly composite an uploaded subject onto an uploaded background with matched light.',
  },
  'sports-tribute-double-exposure-poster': {
    functionId: 'Desain Poster · Poster Olahraga Double Exposure',
    functionEn: 'Poster Design · Sports Tribute Artwork',
    titleId: 'Poster Olahraga Efek Double Exposure Berlapis',
    titleEn: 'Poster Design — Sports Double-Exposure Tribute',
    descId: 'Rancang poster aksi atletik dinamis dengan teknik double exposure dan grid momen.',
    descEn: 'Create a layered sports tribute poster blending double exposure and action frames.',
  },
  'youth-brand-digital-collage': {
    functionId: 'Desain Poster · Kolase Kampanye Kreatif',
    functionEn: 'Poster Design · Mixed-Media Youth Collage',
    titleId: 'Poster Kolase Digital Kampanye Brand Muda',
    titleEn: 'Poster Design — Mixed-Media Brand Collage',
    descId: 'Buat kolase digital penuh warna dan potongan grafis dinamis untuk kampanye media sosial.',
    descEn: 'Generate an energetic mixed-media digital collage tailored for youth brand campaigns.',
  },
  'fragmented-paper-portrait-poster': {
    functionId: 'Desain Poster · Poster Seni Potongan Kertas',
    functionEn: 'Poster Design · Geometric Paper-Cut Portrait',
    titleId: 'Poster Potret Artistik Fragmen Kertas Geometris',
    titleEn: 'Poster Design — Geometric Paper-Fragment Art',
    descId: 'Bentuk poster potret sinematik yang tersusun dari lapisan potongan kertas geometris.',
    descEn: 'Compose an artistic portrait poster built from layered geometric paper fragments.',
  },
  'fashion-social-editorial-poster': {
    functionId: 'Desain Poster · Poster Lookbook Sosial Media',
    functionEn: 'Poster Design · Social Lookbook Editorial',
    titleId: 'Poster Editorial Lookbook Fashion Sosial Media',
    titleEn: 'Poster Design — Social Lookbook Editorial',
    descId: 'Hasilkan poster lookbook fashion modern lengkap dengan tata letak tipografi bersih.',
    descEn: 'Create a modern fashion lookbook social poster from your outfit and styling brief.',
  },
  'futuristic-civilization-worldbuilding': {
    functionId: 'Desain Poster · Concept Board Sci-Fi',
    functionEn: 'Poster Design · Sci-Fi Worldbuilding Board',
    titleId: 'Papan Konsep Visual Peradaban Futuristik',
    titleEn: 'Poster Design — Futuristic Worldbuilding Board',
    descId: 'Susun concept board arsitektur, kendaraan, dan suasana peradaban masa depan.',
    descEn: 'Assemble a cohesive visual worldbuilding board for a futuristic civilization.',
  },
  'geometric-high-end-advertisement': {
    functionId: 'Desain Poster · Iklan Minimalis Geometris',
    functionEn: 'Poster Design · Swiss-Grid Minimal Ad',
    titleId: 'Poster Iklan Minimalis Tata Letak Geometris',
    titleEn: 'Poster Design — Minimal Geometric Luxury Ad',
    descId: 'Buat komposisi iklan mewah bergaya grid geometris bersih di atas kanvas terang.',
    descEn: 'Design an understated luxury advertisement with crisp geometric grid balance.',
  },

  // ── UI & Graphic (8 tools) ──
  'product-reference-9-panel-storyboard': {
    functionId: 'UI & Grafis · Storyboard Iklan Produk 3×3',
    functionEn: 'UI & Graphic · 9-Panel Ad Storyboard',
    titleId: 'Storyboard Visual Iklan Produk 9 Panel (3×3)',
    titleEn: 'Graphic System — 9-Panel Product Storyboard',
    descId: 'Bangun 9 frame alur storyboard iklan berurutan berdasarkan foto referensi produk Anda.',
    descEn: 'Generate a sequential 3×3 commercial storyboard grid locking your uploaded product.',
  },
  'typographic-portrait-from-user-photo': {
    functionId: 'UI & Grafis · Seni Potret Susunan Huruf',
    functionEn: 'Typography Art · Photo-to-Type Portrait',
    titleId: 'Potret Tipografi Artistik dari Foto Wajah',
    titleEn: 'Typography Art — Custom Photo Type Portrait',
    descId: 'Bentuk wajah dari foto unggahan menggunakan susunan tipografi yang artistik dan terbaca.',
    descEn: 'Sculpt a recognizable portrait from expressive typography using your uploaded photo.',
  },
  'logo-to-soap-sculpture-generator': {
    functionId: 'UI & Grafis · Efek Tekstur 3D Logo Brand',
    functionEn: 'Logo Craft · Tactile Soap-Foam Logo Art',
    titleId: 'Transformasi Logo Menjadi Pahatan Sabun & Busa',
    titleEn: 'Logo Craft — Tactile Soap & Foam Sculpture',
    descId: 'Ubah file logo datar menjadi objek pahatan sabun lembut berbusa yang fotorealistik.',
    descEn: 'Transform an uploaded flat logo into a realistic carved soap and micro-foam object.',
  },
  'isometric-technical-infographic': {
    functionId: 'UI & Grafis · Infografis Bedah Komponen 3D',
    functionEn: 'Infographic · Isometric Cutaway Diagram',
    titleId: 'Infografis Teknis Isometrik & Label Komponen',
    titleEn: 'Infographic — Isometric Technical Diagram',
    descId: 'Buat diagram isometrik 3D bersih lengkap dengan penunjuk bagian teknis yang rapi.',
    descEn: 'Build a crisp isometric technical diagram with photoreal object and callout labels.',
  },
  '3d-kinetic-brand-typography': {
    functionId: 'UI & Grafis · Tipografi 3D Kinetik Modern',
    functionEn: 'Typography · Bold 3D Kinetic Lettering',
    titleId: 'Tipografi 3D Kinetik untuk Headline & Brand',
    titleEn: 'Typography — Bold 3D Kinetic Brand Type',
    descId: 'Hasilkan huruf 3D berdimensi dinamis dengan material mengilap dan warna kontras kuat.',
    descEn: 'Render bold dimensional 3D kinetic typography with vivid materials and lighting.',
  },
  'glassmorphism-ui-mockup-generator': {
    functionId: 'UI & Grafis · Mockup Antarmuka Aplikasi',
    functionEn: 'UI Design · Frosted Glassmorphism Mockup',
    titleId: 'Mockup Antarmuka UI Modern Efek Glassmorphism',
    titleEn: 'UI Design — Modern Glassmorphism App Mockup',
    descId: 'Rancang presentasi layar aplikasi/dashboard modern dengan efek kaca buram elegan.',
    descEn: 'Design a sleek app or dashboard interface presentation with frosted glassmorphism.',
  },
  'object-meets-hand-drawn-doodle-ad': {
    functionId: 'UI & Grafis · Iklan Objek Nyata + Doodle',
    functionEn: 'Graphic Ad · Real Object + Playful Doodle',
    titleId: 'Konsep Iklan Kreatif Objek Nyata & Ilustrasi Doodle',
    titleEn: 'Graphic Ad — Real Object Meets Hand-Drawn Doodle',
    descId: 'Padukan fotografi objek nyata dengan goresan ilustrasi tangan yang cerdas dan minimalis.',
    descEn: 'Blend a photoreal object with clever hand-drawn line doodles for a witty ad visual.',
  },
  'typographic-object-silhouette': {
    functionId: 'UI & Grafis · Siluet Objek dari Kalimat Slogan',
    functionEn: 'Typography Art · Calligram Slogan Silhouette',
    titleId: 'Siluet Objek Artistik dari Susunan Kata Slogan',
    titleEn: 'Typography Art — Expressive Slogan Silhouette',
    descId: 'Susun kata atau slogan pilihan sehingga membentuk siluet objek ikonik yang kuat.',
    descEn: 'Form a recognizable object silhouette entirely out of expressive slogan typography.',
  },
  'product-9-panel-campaign-storyboard': {
    functionId: 'Produk · Kampanye & Storyboard 9 Panel',
    functionEn: 'Product · 9-Panel Campaign & Storyboard',
    titleId: 'Kampanye & Storyboard Produk 9 Panel',
    titleEn: 'Product 9-Panel Campaign & Storyboard',
    descId: 'Buat satu grid 3×3 produk dengan pilihan mode kampanye iklan atau urutan storyboard.',
    descEn: 'Create a 3×3 product grid with a choice of advertising-campaign or storyboard sequence.',
  },
  'product-flat-lay-studio': {
    functionId: 'Produk · Foto Flat-Lay',
    functionEn: 'Product · Flat-Lay Photography',
    titleId: 'Studio Flat-Lay Produk',
    titleEn: 'Product Flat-Lay Studio',
    descId: 'Buat foto produk dari atas dengan pilihan komposisi minimalis atau tambahan bahan dan detail pendukung.',
    descEn: 'Create a top-down product photo with clean or ingredient/detail styling options.',
  },
  'brand-logo-sculpture-studio': {
    functionId: 'Brand · Patung Logo 3D',
    functionEn: 'Brand · 3D Logo Sculpture',
    titleId: 'Studio Patung Logo 3D',
    titleEn: 'Brand Logo Sculpture Studio',
    descId: 'Ubah logo menjadi karya 3D dengan pilihan es, awan, busa sabun, atau patung monumental.',
    descEn: 'Transform a logo into a 3D artwork using ice, cloud, soap foam, or monumental sculpture styles.',
  },
  'food-commercial-hero-studio': {
    functionId: 'Kuliner · Foto Iklan Makanan',
    functionEn: 'Food · Commercial Hero Photography',
    titleId: 'Studio Foto Iklan Kuliner',
    titleEn: 'Food Commercial Hero Studio',
    descId: 'Buat foto utama makanan dengan pilihan gaya sinematik dramatis atau fotografi komersial yang bersih.',
    descEn: 'Create a food hero image in either a dramatic cinematic or clean commercial photography style.',
  },
  'fashion-editorial-poster': {
    functionId: 'Fashion · Poster Editorial',
    functionEn: 'Fashion · Editorial Poster',
    titleId: 'Studio Poster Editorial Fashion',
    titleEn: 'Fashion Editorial Poster Studio',
    descId: 'Buat poster fashion dari foto referensi dengan pilihan gaya high-fashion atau editorial media sosial.',
    descEn: 'Create a fashion poster from a reference photo with high-fashion or social-editorial options.',
  },
};export const AI_IMAGE_SLOT_TRANSLATIONS: Record<
  string,
  { labelId: string; hintId: string }
> = {
  person: {
    labelId: 'Referensi Wajah / Subjek',
    hintId: 'Unggah foto wajah atau subjek yang jelas agar identitas visual terjaga.',
  },
  character: {
    labelId: 'Referensi Karakter / Subjek',
    hintId: 'Unggah gambar karakter atau orang yang akan diadaptasi ke dalam visual.',
  },
  product: {
    labelId: 'Referensi Produk',
    hintId: 'Unggah foto produk yang jelas agar bentuk, warna, dan label tetap presisi.',
  },
  package: {
    labelId: 'Referensi Kemasan',
    hintId: 'Unggah foto kemasan produk sebagai acuan struktur dan desain label.',
  },
  food: {
    labelId: 'Referensi Makanan / Minuman',
    hintId: 'Unggah foto hidangan asli agar bahan dan tampilan utama tetap akurat.',
  },
  vehicle: {
    labelId: 'Referensi Kendaraan',
    hintId: 'Unggah foto mobil/motor dengan bodi terlihat jelas sebagai subjek utama.',
  },
  logo: {
    labelId: 'Referensi Logo Brand',
    hintId: 'Unggah gambar logo dengan kontras jelas (PNG/JPG/WEBP).',
  },
  background: {
    labelId: 'Referensi Latar / Background',
    hintId: 'Unggah gambar lokasi atau latar belakang yang ingin digabungkan.',
  },
  pet: {
    labelId: 'Referensi Hewan Peliharaan',
    hintId: 'Unggah foto kucing, anjing, atau hewan peliharaan yang jelas sebagai subjek karakter 3D.',
  },
  object: {
    labelId: 'Referensi Objek / Perangkat',
    hintId: 'Unggah foto objek fisik, gadget, atau produk yang ingin divisualisasikan.',
  },
  scene: {
    labelId: 'Referensi Landmark / Sketsa Peta',
    hintId: 'Opsional: unggah foto landmark, sketsa peta, atau moodboard arsitektur sebagai acuan visual.',
  },
  ui_reference: {
    labelId: 'Referensi Screenshot / Wireframe / Logo',
    hintId: 'Opsional: unggah tangkapan layar aplikasi, sketsa wireframe, atau logo brand sebagai acuan UI.',
  },
};

export function getAiImageCategoryMeta(category: string): AiImageCategoryMeta {
  return (
    AI_IMAGE_CATEGORY_META[category] || {
      id: category,
      previewImage: '/previews/ai-image-tools/photography.jpg',
      symbol: '✧',
      labelId: category,
      labelEn: category,
      badgeId: category,
      badgeEn: category,
      summaryId: '',
      summaryEn: '',
    }
  );
}

const SLOT_BADGE_NAME_ID: Record<string, string> = {
  person: 'Foto Wajah/Orang',
  product: 'Foto Produk',
  package: 'Foto Kemasan',
  food: 'Foto Makanan/Minuman',
  vehicle: 'Foto Kendaraan',
  character: 'Foto Karakter',
  background: 'Foto Latar',
  pet: 'Foto Hewan',
  object: 'Foto Objek/Gadget',
  logo: 'Gambar Logo',
  scene: 'Foto Referensi/Lokasi',
  ui_reference: 'Screenshot/Logo',
};

const SLOT_BADGE_NAME_EN: Record<string, string> = {
  person: 'Face/Person Photo',
  product: 'Product Photo',
  package: 'Packaging Photo',
  food: 'Dish/Drink Photo',
  vehicle: 'Vehicle Photo',
  character: 'Character Photo',
  background: 'Background Photo',
  pet: 'Pet Photo',
  object: 'Object/Device Photo',
  logo: 'Logo Image',
  scene: 'Reference Photo',
  ui_reference: 'UI Screenshot/Logo',
};

export function resolveToolInputBadge(
  tool: {
    inputMode?: 'image_required' | 'image_optional' | 'text_only';
    inputSlots?: Array<{ id: string; required?: boolean }>;
  },
  lang: 'id' | 'en'
): { label: string; kind: 'required' | 'optional' | 'text' } {
  const slots = Array.isArray(tool.inputSlots) ? tool.inputSlots : [];
  if (tool.inputMode === 'text_only' || slots.length === 0) {
    return {
      label: lang === 'id' ? 'Cukup Ketik Teks' : 'Text Prompt Only',
      kind: 'text',
    };
  }
  const slotMap = lang === 'id' ? SLOT_BADGE_NAME_ID : SLOT_BADGE_NAME_EN;
  const requiredSlots = slots.filter((s) => s.required);
  if (tool.inputMode === 'image_required' || requiredSlots.length > 0) {
    const names = (requiredSlots.length > 0 ? requiredSlots : slots)
      .map((s) => slotMap[s.id] || s.id)
      .slice(0, 2);
    const countLabel =
      requiredSlots.length >= 2
        ? lang === 'id'
          ? `Butuh ${requiredSlots.length} Foto (${names.join(' + ')})`
          : `Needs ${requiredSlots.length} Photos (${names.join(' + ')})`
        : lang === 'id'
        ? `Butuh 1 ${names[0] || 'Foto'}`
        : `Needs 1 ${names[0] || 'Photo'}`;
    return { label: countLabel, kind: 'required' };
  }
  return {
    label: lang === 'id' ? 'Foto Opsional / Bisa Teks Saja' : 'Optional Photo / Text OK',
    kind: 'optional',
  };
}

export function getAiImageToolDisplay(
  tool: {
    id: string;
    title: string;
    description: string;
    category: string;
    inputMode?: 'image_required' | 'image_optional' | 'text_only';
    inputSlots?: Array<{ id: string; required?: boolean }>;
  },
  lang: 'id' | 'en'
): {
  functionBadge: string;
  title: string;
  description: string;
  outputSummary: string;
  bestFor: string;
  inputBadge: { label: string; kind: 'required' | 'optional' | 'text' };
  placeholder: string;
  inputGuide: string;
} {
  const meta = AI_IMAGE_TOOL_META[tool.id];
  const assist = AI_IMAGE_TOOL_INPUT_ASSIST[tool.id];
  const outcome = AI_IMAGE_TOOL_OUTCOMES[tool.id];
  const inputBadge = resolveToolInputBadge(tool, lang);
  const placeholder = assist
    ? lang === 'id'
      ? assist.placeholderId
      : assist.placeholderEn
    : lang === 'id'
      ? 'Contoh: Tambahkan detail kustomisasi seperti nama brand, warna, suasana latar, atau teks headline bila diperlukan...'
      : 'Example: Add customization details such as brand name, color palette, backdrop mood, or headline copy if needed...';
  const inputGuide = assist
    ? lang === 'id'
      ? assist.inputGuideId
      : assist.inputGuideEn
    : lang === 'id'
      ? 'Opsional — tambahkan detail gaya, warna, atau teks bila diperlukan'
      : 'Optional — add styling, color, or copy details if needed';

  if (!meta) {
    const cat = getAiImageCategoryMeta(tool.category);
    return {
      functionBadge: lang === 'id' ? cat.labelId : cat.labelEn,
      title: tool.title,
      description: tool.description,
      outputSummary: outcome ? (lang === 'id' ? outcome.outputId : outcome.outputEn) : tool.description,
      bestFor: outcome ? (lang === 'id' ? outcome.bestForId : outcome.bestForEn) : '',
      inputBadge,
      placeholder,
      inputGuide,
    };
  }
  const baseDesc =
    lang === 'id'
      ? assist?.descOverrideId || meta.descId
      : assist?.descOverrideEn || meta.descEn;
  return {
    functionBadge: lang === 'id' ? meta.functionId : meta.functionEn,
    title: lang === 'id' ? meta.titleId : meta.titleEn,
    description: baseDesc,
    outputSummary: outcome ? (lang === 'id' ? outcome.outputId : outcome.outputEn) : baseDesc,
    bestFor: outcome ? (lang === 'id' ? outcome.bestForId : outcome.bestForEn) : '',
    inputBadge,
    placeholder,
    inputGuide,
  };
}

export function getAiImageToolPreview(
  toolId: string,
  category: string
): { url: string; fallbackUrl: string; isCustomToolPreview: boolean } {
  const catMeta = getAiImageCategoryMeta(category);
  const customUrl = AI_IMAGE_TOOL_PREVIEWS_MAP[toolId] || AI_IMAGE_TOOL_META[toolId]?.previewImage || '';
  return {
    url: customUrl || catMeta.previewImage,
    fallbackUrl: catMeta.previewImage,
    isCustomToolPreview: Boolean(customUrl),
  };
}
