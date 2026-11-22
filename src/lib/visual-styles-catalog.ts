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
    description: 'Pencahayaan sinematik dramatis 35mm, kedalaman ruang dangkal (bokeh), tekstur realistis, dan grading warna film layar lebar.',
    promptKeywords: '35mm anamorphic lens, shallow depth of field, photorealistic 8k, cinematic dramatic lighting, film grain, balanced color grading',
    sampleImageUrl: '/previews/categories/11_visual-scenic-estetik.png',
  },
  {
    id: 'anime_ghibli',
    name: '02 — Studio Ghibli Anime',
    category: 'Animation',
    description: 'Palet cat air lembut, langit biru berawan tebal, dedaunan hijau subur, dan kehangatan ilustrasi tangan bernuansa nostalgia.',
    promptKeywords: 'Studio Ghibli style, lush watercolor landscape, painted anime background, soft sunlight, nostalgic atmosphere, hand-drawn aesthetic',
    sampleImageUrl: '/previews/categories/12_animasi-edukasi-cerita-anak.png',
  },
  {
    id: '3d_animation',
    name: '03 — 3D Cartoon Animation',
    category: 'Animation',
    description: 'Karakter 3D animasi modern ala Pixar & DreamWorks, ekspresi wajah dinamis, pencahayaan lembut, dan material bertekstur halus.',
    promptKeywords: 'Pixar 3D animation style, cute character render, subsurface scattering, octane render, soft ambient lighting, vibrant colorful palette',
    sampleImageUrl: '/previews/categories/08_dunia-miniatur-raksasa.png',
  },
  {
    id: '2d_cartoon',
    name: '04 — 2D Cartoon (Flat colors, bold outlines)',
    category: 'Animation',
    description: 'Garis luar (outline) tegas tebal, bidang warna solid tanpa gradasi berlebihan, gaya komik modern dan kartun TV kontemporer.',
    promptKeywords: '2D flat cartoon illustration, bold black outlines, solid vibrant colors, clean comic book style, minimalist shading',
    sampleImageUrl: '/previews/categories/04_animasi-relatable.png',
  },
  {
    id: 'anime',
    name: '05 — Modern Anime (Shonen style)',
    category: 'Animation',
    description: 'Gaya animasi Jepang modern bertempo cepat, kontras bayangan cel-shaded tajam, aksen aura energi, dan sudut kamera dinamis.',
    promptKeywords: 'Modern shonen anime key visual, crisp cel shading, dynamic action angle, sharp line art, atmospheric particles, vibrant saturation',
    sampleImageUrl: '/previews/categories/09_fantasi-mitologi.png',
  },
  {
    id: 'claymation',
    name: '06 — Stop-motion / Claymation',
    category: 'Stylized',
    description: 'Tekstur lilin lempung (clay) nyata dengan bekas sidik jari halus, pencahayaan studio fisik miniatur, dan nuansa animasi stop-motion klasik.',
    promptKeywords: 'Claymation stop-motion aesthetic, handmade plasticine texture, tactile fingerprints on clay, miniature studio lighting, depth of field',
    sampleImageUrl: '/previews/categories/10_video-satisfying-restorasi.png',
  },
  {
    id: '3d_product_commercial',
    name: '07 — Glossy 3D Product Commercial (Studio look)',
    category: 'Commercial',
    description: 'Visual komersial iklan premium, pencahayaan softbox studio reflektif, podium marmer/akrilik, cipratan cairan atau partikel mewah.',
    promptKeywords: 'Commercial studio product photography, clean reflections, glossy 3D render, luxury podium, rim light, floating micro-particles, 8k UHD',
    sampleImageUrl: '/previews/categories/20_cerita-produk-iklan-ai.png',
  },
  {
    id: 'vintage_35mm',
    name: '08 — Vintage Retro 35mm Film',
    category: 'Cinematic',
    description: 'Grain film organik khas Kodak Portra, saturasi hangat retro tahun 70/80-an, flare lensa alami, dan nuansa rekaman kamera analog.',
    promptKeywords: 'Vintage 35mm analog photograph, Kodak Portra 400 grain, warm golden retro tones, natural light leak, authentic vintage film look',
    sampleImageUrl: '/previews/categories/01_pov-sejarah.png',
  },
  {
    id: 'neon_music_video',
    name: '09 — Neon Stylized Music-Video Look',
    category: 'Stylized',
    description: 'Pencahayaan neon kontras tinggi (cyan, magenta, amber), asap kabut panggung, pantulan basah, dan atmosfer video klip pop/elektronik.',
    promptKeywords: 'Cyberpunk neon glow, dual-tone cyan and magenta rim light, volumetric fog, wet asphalt reflections, stylized music video aesthetics',
    sampleImageUrl: '/previews/categories/06_bagaimana-jika-realitas-alternatif.png',
  },
  {
    id: 'documentary_realism',
    name: '10 — Documentary Realism',
    category: 'Cinematic',
    description: 'Cahaya alami apa adanya tanpa tata rias berlebih, komposisi kamera jurnalisme lapangan, tekstur asli tanpa filter buatan.',
    promptKeywords: 'Documentary style realism, natural ambient sunlight, unedited candid composition, gritty authentic textures, photojournalism',
    sampleImageUrl: '/previews/categories/03_pengalaman-pov.png',
  },
  {
    id: 'stickman',
    name: 'Stickman Minimalist Animation (Viral Spec)',
    category: 'Stylized',
    description: 'Karakter figur stik sederhana bergaris putih bersih di atas latar gelap, efek coretan kartun lucu, dan ekspresi cepat yang viral di medsos.',
    promptKeywords: 'Minimalist white stickman figure on dark background, playful cartoon doodle elements, high contrast clean lines, viral comedic short-form format',
    sampleImageUrl: '/previews/categories/02_animasi-stickman.png',
  },
  {
    id: 'stylized',
    name: 'Stylized Pixar / 3D Character',
    category: 'Animation',
    description: 'Desain karakter 3D proporsional menggemaskan, mata ekspresif besar, rambut bertekstur lembut, dan pencahayaan hangat penuh emosi.',
    promptKeywords: 'Stylized whimsical 3D character, oversized expressive eyes, soft hair shaders, Disney Pixar inspired, warm golden rim lighting',
    sampleImageUrl: '/previews/categories/07_transformasi-ai-before-after.png',
  },
  {
    id: 'surreal_fantasy',
    name: 'Surreal / Fantasy Ethereal',
    category: 'Artistic',
    description: 'Dunia fantasi magis dengan partikel bercahaya (bioluminescent), pulau melayang, warna pastel mimpi, dan atmosfer magis tak terbatas.',
    promptKeywords: 'Surreal fantasy world, ethereal bioluminescent glow, floating mystical elements, dreamy pastel mist, enchanted cinematic landscape',
    sampleImageUrl: '/previews/categories/09_fantasi-mitologi.png',
  },
  {
    id: 'minimalist_faceless',
    name: 'Minimalist Faceless Aesthetic',
    category: 'Stylized',
    description: 'Siluet elegan tanpa detail wajah yang rumit, palet warna monokrom atau tanah (earth-tone), memberi kesan misterius dan modern.',
    promptKeywords: 'Minimalist faceless human silhouette, aesthetic earth-tone palette, clean modern composition, soft diffuse shadows, elegant simplicity',
    sampleImageUrl: '/previews/categories/17_kehidupan-sosial-hubungan.png',
  },
];

export function getVisualStyleById(id: string): VisualStyleItem {
  return VISUAL_STYLES.find((v) => v.id === id) || VISUAL_STYLES[0];
}
