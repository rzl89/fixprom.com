export interface VisualStyleItem {
  id: string;
  name: string;
  category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
  description: string;
  promptKeywords: string;
  sampleImageUrl: string;
}

export const VISUAL_STYLES: VisualStyleItem[] = [
  {
    id: 'cinematic_realistic',
    name: '01 — Ultra Photorealistic Cinematic',
    category: 'Cinematic',
    description: 'Pencahayaan sinematik dramatis 35mm, kedalaman ruang dangkal (bokeh), tekstur kulit realistis dengan pori natural, dan grading film layar lebar.',
    promptKeywords: '35mm anamorphic lens, shallow depth of field, natural skin pores and micro-texture, motivated practical lighting, subtle halation, organic film grain, cinema-grade color grading',
    sampleImageUrl: '/previews/styles/01_ultra-photorealistic-cinematic.png',
  },
  {
    id: 'anime_ghibli',
    name: '02 — Studio Ghibli Anime',
    category: 'Animation',
    description: 'Palet cat air lembut, langit biru berawan tebal, dedaunan hijau subur, dan kehangatan ilustrasi tangan bernuansa nostalgia.',
    promptKeywords: 'Studio Ghibli hand-painted gouache and watercolor background, lush foliage, dappled warm sunlight, expressive cel animation, nostalgic atmospheric depth',
    sampleImageUrl: '/previews/styles/02_studio-ghibli-anime.png',
  },
  {
    id: '3d_animation',
    name: '03 — 3D Cartoon Animation',
    category: 'Animation',
    description: 'Karakter 3D animasi modern berstandar fitur animasi 2026, ekspresi wajah dinamis, pencahayaan global illumination lembut, dan material bertekstur halus.',
    promptKeywords: 'Modern feature-film 3D animation render, physically based subsurface scattering, soft global illumination, expressive squash-and-stretch character design, rich fabric and hair micro-detail',
    sampleImageUrl: '/previews/styles/03_3d-cartoon-animation.png',
  },
  {
    id: '2d_cartoon',
    name: '04 — 2D Cartoon (Flat colors, bold outlines)',
    category: 'Animation',
    description: 'Garis luar (outline) tegas tebal, bidang warna solid tanpa gradasi berlebihan, gaya komik modern dan animasi vektor kontemporer.',
    promptKeywords: '2D crisp vector cartoon illustration, consistent bold ink outlines, flat cel color blocking, clean modern graphic storytelling, minimal hard-edge shading',
    sampleImageUrl: '/previews/styles/04_2d-cartoon.png',
  },
  {
    id: 'anime',
    name: '05 — Modern Anime (Shonen style)',
    category: 'Animation',
    description: 'Gaya animasi Jepang modern bertempo cepat, kontras bayangan cel-shaded tajam, aksen aura energi, dan sudut kamera dinamis.',
    promptKeywords: 'Modern high-budget shonen anime key visual, sharp two-tone cel shading, dynamic foreshortened action angle, clean sakuga line art, volumetric light streaks, high-contrast saturation',
    sampleImageUrl: '/previews/styles/05_modern-anime-shonen-style.png',
  },
  {
    id: 'claymation',
    name: '06 — Stop-motion / Claymation',
    category: 'Stylized',
    description: 'Tekstur lilin lempung (clay) nyata dengan bekas sidik jari halus, pencahayaan studio fisik miniatur, dan nuansa animasi stop-motion klasik.',
    promptKeywords: 'Tactile plasticine claymation stop-motion, visible hand-sculpted thumbprints, practical miniature tabletop set, soft studio Fresnel lighting, shallow macro depth of field',
    sampleImageUrl: '/previews/styles/06_stop-motion-claymation.png',
  },
  {
    id: '3d_product_commercial',
    name: '07 — Glossy 3D Product Commercial (Studio look)',
    category: 'Commercial',
    description: 'Visual komersial iklan premium, pencahayaan softbox studio reflektif, podium marmer/akrilik, cipratan cairan atau partikel mewah.',
    promptKeywords: 'High-end commercial product cinematography, crisp specular softbox reflections, physical caustic glass and liquid simulation, travertine or brushed metal podium, controlled rim lighting',
    sampleImageUrl: '/previews/styles/07_glossy-3d-product-commercial.png',
  },
  {
    id: 'vintage_35mm',
    name: '08 — Vintage Retro 35mm Film',
    category: 'Cinematic',
    description: 'Grain film organik khas Kodak Portra, saturasi hangat retro tahun 70/80-an, flare lensa alami, dan nuansa rekaman kamera analog.',
    promptKeywords: 'Authentic 35mm Kodak Portra 400 analog film stock, organic silver-halide grain, warm amber midtones, natural lens halation, subtle light leak, unpolished retro framing',
    sampleImageUrl: '/previews/styles/08_vintage-retro-35mm-film.png',
  },
  {
    id: 'neon_music_video',
    name: '09 — Neon Stylized Music-Video Look',
    category: 'Stylized',
    description: 'Pencahayaan neon kontras tinggi (cyan, magenta, amber), asap kabut panggung, pantulan basah, dan atmosfer video klip pop/elektronik.',
    promptKeywords: 'Stylized music-video cinematography, anamorphic cyan and magenta neon rim light, atmospheric haze and volumetric beams, wet reflective pavement, high-contrast nocturnal mood',
    sampleImageUrl: '/previews/styles/09_neon-stylized-music-video-look.png',
  },
  {
    id: 'documentary_realism',
    name: '10 — Documentary Realism',
    category: 'Cinematic',
    description: 'Cahaya alami apa adanya tanpa tata rias berlebih, komposisi kamera jurnalisme lapangan, tekstur asli tanpa filter buatan.',
    promptKeywords: 'Observational documentary realism, unscripted natural daylight, candid handheld 35mm photojournalism framing, unretouched textures, authentic environmental ambience',
    sampleImageUrl: '/previews/styles/10_documentary-realism.png',
  },
  {
    id: 'stickman',
    name: '11 — Stickman Minimalist Animation (Viral Spec)',
    category: 'Stylized',
    description: 'Karakter figur stik sederhana bergaris putih bersih di atas latar gelap, efek coretan kartun lucu, dan ekspresi cepat yang viral di medsos.',
    promptKeywords: 'Minimalist clean white stickman figure on matte charcoal background, expressive hand-drawn doodle motion accents, high-contrast explainer visual, punchy short-form pacing',
    sampleImageUrl: '/previews/styles/11_stickman-minimalist-animation.png',
  },
  {
    id: 'stylized',
    name: '12 — Stylized Pixar / 3D Character',
    category: 'Animation',
    description: 'Desain karakter 3D CGI gaya Pixar/Disney menggemaskan, mata ekspresif besar dengan catchlight alami, bulu/rambut 3D lembut, dan pencahayaan volumetric hangat.',
    promptKeywords:
      'Pixar-inspired 3D CGI animated feature film render, soft volumetric subsurface scattering on fluffy fur, feathers, and skin, expressive oversized eyes with bright specular catchlights, physically based Octane/Arnold 3D lighting, warm golden-hour rim light, soft depth of field, zero 2D black outlines',
    sampleImageUrl: '/previews/styles/12_stylized-pixar-3d-character.png',
  },
  {
    id: 'surreal_fantasy',
    name: '13 — Surreal / Fantasy Ethereal',
    category: 'Artistic',
    description: 'Dunia fantasi magis dengan partikel bercahaya (bioluminescent), pulau melayang, warna pastel mimpi, dan atmosfer magis tak terbatas.',
    promptKeywords: 'Ethereal surreal fantasy world, subtle bioluminescent mist, impossible floating architecture, iridescent pastel volumetric light, dreamlike fine-art cinematography',
    sampleImageUrl: '/previews/styles/13_surreal-fantasy-ethereal.png',
  },
  {
    id: 'minimalist_faceless',
    name: '14 — Minimalist Faceless Aesthetic',
    category: 'Stylized',
    description: 'Siluet elegan tanpa detail wajah yang rumit, palet warna monokrom atau tanah (earth-tone), memberi kesan misterius dan modern.',
    promptKeywords: 'Minimalist faceless human silhouette, curated warm earth-tone palette, architectural negative space, soft diffused window shadows, editorial calm',
    sampleImageUrl: '/previews/styles/14_minimalist-faceless-aesthetic.png',
  },
  {
    id: 'ugc_handheld',
    name: '15 — UGC Smartphone Handheld (Raw TikTok Look)',
    category: 'Cinematic',
    description: 'Gaya rekaman kamera smartphone alami tanpa lighting studio: fokus autentik, gerakan tangan organik, sangat efektif untuk hook UGC & testimoni.',
    promptKeywords: 'Raw handheld smartphone camera aesthetic, natural window daylight, authentic unretouched skin texture, subtle micro-handheld framing, candid vertical creator POV, zero studio gloss',
    sampleImageUrl: '/previews/styles/15_ugc-smartphone-handheld.png',
  },
  {
    id: 'spiderverse_halftone',
    name: '16 — Spider-Verse 2.5D Comic Halftone',
    category: 'Animation',
    description: 'Animasi 3D bergaya buku komik 2.5D dengan titik halftone Ben-Day, garis tinta ekspresif, chromatic aberration tipis, dan pencahayaan urban neon.',
    promptKeywords: '2.5D stylized comic-book animation, visible Ben-Day halftone dot shading, expressive ink hatching, subtle RGB chromatic aberration, stepped-frame graphic energy, bold shadow shapes',
    sampleImageUrl: '/previews/styles/16_spiderverse-25d-halftone.png',
  },
  {
    id: 'y2k_minidv',
    name: '17 — Y2K / MiniDV Camcorder Retro',
    category: 'Stylized',
    description: 'Estetika kamera digital awal 2000-an (MiniDV / digicam flash): bloom sorotan sensor CCD, tekstur scanline tipis, dan nuansa nostalgia jalanan malam.',
    promptKeywords: 'Early-2000s MiniDV camcorder and digicam flash aesthetic, CCD sensor highlight bloom, subtle vertical light smear, cool cyan-silver street night tones, authentic Y2K lo-fi nostalgia',
    sampleImageUrl: '/previews/styles/17_y2k-minidv-camcorder.png',
  },
  {
    id: 'dark_editorial_3d',
    name: '18 — Dark Moody Editorial / 3D Glassmorphism',
    category: 'Commercial',
    description: 'Visual tech & SaaS premium berlatar obsidian gelap dengan kaca frosted transparan, refraksi cahaya volumetrik, dan rim light cyan-indigo tajam.',
    promptKeywords: 'Dark moody editorial 3D motion design, frosted translucent glassmorphism layers, matte obsidian backdrop, crisp volumetric cyan-indigo rim lighting, sleek architectural minimalism',
    sampleImageUrl: '/previews/styles/18_dark-moody-editorial-3d.png',
  },
  {
    id: 'isometric_diorama',
    name: '19 — Cozy Isometric / Tilt-Shift Diorama',
    category: 'Animation',
    description: 'Miniatur ruang isometrik hangat dengan efek tilt-shift bokeh, lampu meja keemasan, dan permukaan kayu/lempung matte yang pas untuk edukasi & storytelling.',
    promptKeywords: 'Cozy isometric cutaway miniature diorama, tilt-shift macro lens bokeh, warm golden practical lamp glow, tactile matte wood and clay materials, inviting storytelling atmosphere',
    sampleImageUrl: '/previews/styles/19_cozy-isometric-diorama.png',
  },
  {
    id: 'paper_felt_craft',
    name: '20 — Paper Cutout / Felt Craft Stop-Motion',
    category: 'Artistic',
    description: 'Ilustrasi kerajinan tangan dari potongan kertas karton berlapis dan kain felt wol lembut dengan bayangan studio nyata yang hangat.',
    promptKeywords: 'Layered handcrafted cardstock paper cutout and wool felt stop-motion, visible paper edge thickness, soft felt fiber texture, gentle overhead studio softbox shadows, tactile storybook charm',
    sampleImageUrl: '/previews/styles/20_paper-cutout-felt-craft.png',
  },
  {
    id: 'motion_explainer',
    name: '21 — Motion Graphic / Infographic Explainer',
    category: 'Commercial',
    description: 'Animasi motion-graphics vektor 2D/2.5D modern di atas kanvas gelap bersih dengan kartu data isometrik, kurva halus, dan aksen warna kontras tinggi.',
    promptKeywords: 'Clean 2.5D vector motion-graphics explainer, dark slate-navy canvas, crisp isometric data cards, glowing emerald and amber geometric accents, smooth minimalist UI iconography, Kurzgesagt-inspired clarity',
    sampleImageUrl: '/previews/styles/21_motion-graphic-explainer.png',
  },
  {
    id: 'dark_noir_mystery',
    name: '22 — Dark Atmospheric Noir / Mystery',
    category: 'Cinematic',
    description: 'Sinematografi neo-noir penuh ketegangan dengan kabut malam, bayangan chiaroscuro dalam, pantulan jalan basah, dan kontras cahaya amber-biru dingin.',
    promptKeywords: 'Atmospheric neo-noir thriller cinematography, dramatic single-source streetlight through swirling mist, deep chiaroscuro shadows, rain-slicked cobblestones, cool steel-blue and subtle amber contrast',
    sampleImageUrl: '/previews/styles/22_dark-atmospheric-noir.png',
  },
];

export function getVisualStyleById(id: string): VisualStyleItem {
  return VISUAL_STYLES.find((v) => v.id === id) || VISUAL_STYLES[0];
}

const STYLE_NEGATIVE_PROMPTS: Record<string, string> = {
  stylized:
    '2D comic art, flat 2D illustration, heavy black ink outlines, comic book borders, hand-drawn sketch, flat cel shading, live-action photo, real human photorealism',
  '3d_animation':
    '2D comic art, flat 2D illustration, black ink outlines, hand-drawn sketch, flat cel shading, live-action photo',
  '3d_product_commercial':
    '2D sketch, flat cartoon, messy outlines, muddy shadows, low-poly geometry',
  anime_ghibli:
    '3D CGI render, photorealistic live-action, uncanny plastic skin, western comic halftone',
  anime:
    'photorealism, 3D CGI render, western cartoon, off-model anatomy',
  '2d_cartoon':
    'photorealism, 3D render, heavy film grain, muddy realism',
  claymation:
    'smooth digital 3D CGI, glossy anime cel shading, live-action photo',
  stickman:
    'photorealism, 3D render, complex anatomical humans, cluttered photographic background',
  paper_felt_craft:
    'smooth digital 3D CGI, glossy metallic shaders, live-action photo',
  isometric_diorama:
    'flat 2D comic outlines, ground-level selfie camera, dark horror grain',
  motion_explainer:
    'photorealistic human skin, hand-drawn comic ink, muddy textures',
  cinematic_realistic:
    'cartoon look, 2D illustration, anime, plastic CGI skin',
};

export function getStyleNegativePrompt(styleId: string): string {
  return (
    STYLE_NEGATIVE_PROMPTS[styleId] ||
    'style drift, inconsistent rendering, low quality, blurry panels, deformed anatomy'
  );
}
