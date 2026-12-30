/**
 * Fixprom — Authoritative 50 Visual Styles Registry (Short Drama Studio edition)
 *
 * Single source of truth shared across:
 * 1. Web Idea Studio & Prompt Production Desk (`src/lib/visual-styles-catalog.ts`)
 * 2. AI Storyboard & Video Compiler (`src/lib/flowstoryboard/kids-animation-prompt.mjs`, `/api/generate`)
 * 3. Public REST API & MCP Server (`/api/v1-tools`, `/api/mcp`, `chatgpt-product-widget.mjs`)
 *
 * Calibrated for December 2026 generative image & video engines:
 * GPT Image / Midjourney v7 / Flux 1.1 Pro + Veo 3.1 / Sora 2 / Kling 3.0 / Runway Gen-4.5 / Seedance 2.5.
 */

const originalStyles = [
  {
    code: '01',
    id: 'cinematic_realistic',
    mcpId: '01_cinematic_realistic',
    label: 'Ultra Photorealistic Cinematic',
    name: '01 — Ultra Photorealistic Cinematic',
    category: 'Cinematic',
    description:
      'Sinematografi layar lebar 35mm f/1.8 dengan kedalaman ruang alami (bokeh), tekstur pori kulit autentik, cahaya praktis termotivasi, dan color grading film modern.',
    promptKeywords:
      '35mm ARRI Alexa Mini LF anamorphic cinematography, shallow depth of field, authentic skin pores and natural micro-texture, motivated practical key and rim lighting, subtle halation, organic fine film grain, cinema-grade color grading',
    negativePrompt:
      'cartoon look, 2D comic outlines, anime illustration, uncanny plastic CGI skin, oversaturated neon filter, flat sitcom lighting',
    mcpNegativePrompt:
      'no cartoon look, no illustration look, no plastic or over-smoothed skin, no CGI look, no oversaturated colors',
    sampleImageUrl: '/previews/studio/style-01.webp',
  },
  {
    code: '02',
    id: 'anime_ghibli',
    mcpId: '02_anime_ghibli',
    label: 'Studio Ghibli Anime',
    name: '02 — Studio Ghibli Anime',
    category: 'Animation',
    description:
      'Ilustrasi lukisan tangan cat air & gouache lembut khas Ghibli, langit berawan berlapis, dedaunan rimbun hangat, dan atmosfer nostalgia yang menenangkan.',
    promptKeywords:
      'Studio Ghibli hand-painted gouache and watercolor background art, lush botanical foliage, dappled warm afternoon sunlight, expressive traditional cel animation, nostalgic serene atmospheric depth',
    negativePrompt:
      '3D CGI render, photorealistic live-action human skin, glossy plastic shading, harsh cyberpunk neon, western comic halftone',
    mcpNegativePrompt:
      'no photorealism, no 3D render look, no glossy plastic shading, no neon lighting, no harsh digital gradients, no western comic style',
    sampleImageUrl: '/previews/studio/style-02.webp',
  },
  {
    code: '03',
    id: '3d_animation',
    mcpId: '03_3d_animation',
    label: '3D Cartoon Animation',
    name: '03 — 3D Cartoon Animation',
    category: 'Animation',
    description:
      'Karakter animasi 3D modern berstandar film animasi 2026 dengan ekspresi wajah lincah, global illumination lembut, dan detail tekstur kain/rambut halus.',
    promptKeywords:
      'Modern feature-film 3D CGI animation render, physically based subsurface scattering, soft global illumination, expressive squash-and-stretch character acting, sculpted 3D fabric and hair micro-detail, zero 2D black outlines',
    negativePrompt:
      '2D comic strip outlines, flat 2D vector illustration, black ink line art, live-action photorealism, uncanny realistic pores',
    mcpNegativePrompt:
      'no photorealism, no flat 2D look, no uncanny realistic skin, no anime shading, no gritty textures',
    sampleImageUrl: '/previews/studio/style-03.webp',
  },
  {
    code: '04',
    id: '2d_cartoon',
    mcpId: '04_2d_cartoon',
    label: '2D Cartoon (Flat Colors, Bold Outlines)',
    name: '04 — 2D Cartoon (Flat colors, bold outlines)',
    category: 'Animation',
    description:
      'Animasi kartun 2D modern bergaris luar tegas konsisten, blok warna solid kontras tinggi, dan ekspresi komedi visual yang langsung terbaca di layar HP.',
    promptKeywords:
      '2D crisp modern vector cartoon animation, consistent bold clean ink outlines, vibrant flat cel color blocking, expressive exaggerated character silhouettes, minimal hard-edge cel shading',
    negativePrompt:
      'photorealism, 3D CGI rendering, soft airbrushed gradients, heavy film grain, muddy realistic textures',
    mcpNegativePrompt:
      'no 3D rendering, no photorealism, no soft gradient shading, no realistic textures, no inconsistent outline thickness',
    sampleImageUrl: '/previews/studio/style-04.webp',
  },
  {
    code: '05',
    id: 'anime',
    mcpId: '05_modern_anime',
    label: 'Modern Anime (Shonen Style)',
    name: '05 — Modern Anime (Shonen style)',
    category: 'Animation',
    description:
      'Visual anime modern berenergi tinggi ala MAPPA/Ufotable dengan garis sakuga tajam, bayangan cel dua nada dramatis, dan pencahayaan efek sinematik.',
    promptKeywords:
      'Modern high-budget anime key visual, razor-sharp sakuga line art, crisp two-tone dramatic cel shading, dynamic foreshortened camera angle, volumetric rim-light streaks, vibrant high-contrast palette',
    negativePrompt:
      'photorealism, 3D CGI plastic render, western flat cartoon, off-model proportions, washed-out muddy colors',
    mcpNegativePrompt:
      'no retro 80s anime, no western cartoon, no 3D CGI, no dull colors, no monochrome, no rough sketches',
    sampleImageUrl: '/previews/studio/style-05.webp',
  },
  {
    code: '06',
    id: 'claymation',
    mcpId: '06_claymation',
    label: 'Stop-Motion / Claymation',
    name: '06 — Stop-motion / Claymation',
    category: 'Stylized',
    description:
      'Animasi stop-motion plastisin buatan tangan dengan tekstur pahatan lempung nyata, set meja miniatur taktil, dan pencahayaan studio hangat.',
    promptKeywords:
      'Tactile handcrafted plasticine claymation stop-motion, subtle visible sculpted thumbprints, miniature physical tabletop set, warm studio Fresnel lighting, shallow macro depth of field',
    negativePrompt:
      'smooth digital 3D CGI, glossy anime cel shading, live-action human photography, flat 2D vector illustration',
    mcpNegativePrompt:
      'no smooth CGI, no live-action actors, no flat 2D, no vector art, no digital airbrush',
    sampleImageUrl: '/previews/studio/style-06.webp',
  },
  {
    code: '07',
    id: '3d_product_commercial',
    mcpId: '07_3d_product_commercial',
    label: 'Glossy 3D Product Commercial',
    name: '07 — Glossy 3D Product Commercial (Studio look)',
    category: 'Commercial',
    description:
      'Visual iklan studio produk komersial berkelas dengan refleksi softbox presisi, pencahayaan rim-light tajam, podium bersih, dan simulasi kaca/cairan jernih.',
    promptKeywords:
      'High-end studio product commercial cinematography, crisp specular softbox reflections, physical glass caustics and micro-droplets, architectural stone or brushed metal podium, controlled rim lighting',
    negativePrompt:
      '2D cartoon sketch, messy outlines, cluttered dirty room background, harsh amateur direct flash, warped product geometry',
    mcpNegativePrompt:
      'no amateur photography, no harsh direct flash, no dirty background, no cartoon elements, no washed-out colors',
    sampleImageUrl: '/previews/studio/style-07.webp',
  },
  {
    code: '08',
    id: 'vintage_35mm',
    mcpId: '08_vintage_35mm',
    label: 'Vintage Retro 35mm Film',
    name: '08 — Vintage Retro 35mm Film',
    category: 'Cinematic',
    description:
      'Fotografi film analog Kodak Portra 400 autentik dengan silver-halide grain halus, rona hangat nostalgik 80/90-an, dan halation cahaya alami.',
    promptKeywords:
      'Authentic 35mm Kodak Portra 400 analog film stock, organic silver-halide grain, warm amber nostalgic midtones, gentle highlight halation, natural retro optical character',
    negativePrompt:
      'clinical modern 8K digital sharpness, sterile 3D CGI render, neon cyberpunk glow, flat vector cartoon',
    mcpNegativePrompt:
      'no digital sharp look, no modern CGI, no high-gloss studio lighting, no oversaturated digital colors',
    sampleImageUrl: '/previews/studio/style-08.webp',
  },
  {
    code: '09',
    id: 'neon_music_video',
    mcpId: '09_neon_music_video',
    label: 'Neon Stylized Music-Video Look',
    name: '09 — Neon Stylized Music-Video Look',
    category: 'Stylized',
    description:
      'Sinematografi malam bergaya video musik modern dengan kontras neon cyan-magenta-amber, kabut volumetrik, dan pantulan jalan basah dramatis.',
    promptKeywords:
      'Stylized nocturnal music-video cinematography, anamorphic cyan and magenta neon rim lighting, volumetric stage haze, wet reflective asphalt speculars, high-contrast moody color grade',
    negativePrompt:
      'flat midday sunlight, washed-out muted beige tones, plain 2D sketch, corporate office lighting',
    mcpNegativePrompt:
      'no dull muted colors, no flat daylight look, no documentary realism, no washed-out neon, no unlit scenes',
    sampleImageUrl: '/previews/studio/style-09.webp',
  },
  {
    code: '10',
    id: 'documentary_realism',
    mcpId: '10_documentary_realism',
    label: 'Documentary Realism',
    name: '10 — Documentary Realism',
    category: 'Cinematic',
    description:
      'Realisme dokumenter jernih bercahaya alami tanpa polesan palsu: memperlihatkan tekstur tangan, bahan, alam, dan proses nyata secara jujur dan tajam.',
    promptKeywords:
      'Crisp observational documentary realism, natural daylight illumination, authentic unretouched real-world materials and skin textures, clean 35mm photojournalistic framing, honest environmental clarity',
    negativePrompt:
      '3D cartoon CGI, fantasy bioluminescent glow, heavy glamour beauty filter, anime cel shading, artificial studio neon',
    mcpNegativePrompt:
      'no stylized color grading, no glamour lighting, no staged posing, no fantasy or neon elements, no overly polished look',
    sampleImageUrl: '/previews/studio/style-10.webp',
  },
  {
    code: '11',
    id: 'stickman',
    mcpId: '11_stickman',
    label: 'Stickman Minimalist Animation',
    name: '11 — Stickman Minimalist Animation (Viral Spec)',
    category: 'Stylized',
    description:
      'Karakter figur stik minimalis kontras tinggi di atas kanvas gelap/bersih dengan ekspresi komedi instan dan kecepatan cerita viral medsos.',
    promptKeywords:
      'Minimalist clean stickman figure animation on high-contrast matte charcoal or bone-white canvas, bold uniform stroke weight, expressive doodle motion arcs, punchy short-form visual gag clarity',
    negativePrompt:
      'photorealism, photorealistic human anatomy, complex 3D CGI shading, cluttered photographic background, realistic skin',
    mcpNegativePrompt:
      'no photorealism, no 3D render, no complex anatomical humans, no cluttered photographic background',
    sampleImageUrl: '/previews/studio/style-11.webp',
  },
  {
    code: '12',
    id: 'stylized',
    mcpId: '12_stylized_pixar',
    label: 'Stylized Pixar / 3D Character',
    name: '12 — Stylized Pixar / 3D Character',
    category: 'Animation',
    description:
      'Desain karakter 3D CGI menggemaskan sekelas Pixar/Disney dengan mata ekspresif bercahaya, tekstur bulu/rambut lembut, dan rim-light keemasan hangat.',
    promptKeywords:
      'Pixar-inspired 3D CGI animated feature film render, soft volumetric subsurface scattering on fluffy fur, feathers, and skin, expressive oversized eyes with bright specular catchlights, warm golden-hour rim light, soft depth of field, zero 2D black outlines',
    negativePrompt:
      '2D comic art, flat 2D illustration, heavy black ink outlines, comic book borders, hand-drawn sketch, flat cel shading, live-action photo, real human photorealism',
    mcpNegativePrompt:
      'no 2D comic art, no flat 2D illustration, no heavy black ink outlines, no live-action photo, no real human photorealism',
    sampleImageUrl: '/previews/studio/style-12.webp',
  },
  {
    code: '13',
    id: 'surreal_fantasy',
    mcpId: '13_surreal_fantasy',
    label: 'Surreal / Fantasy Ethereal',
    name: '13 — Surreal / Fantasy Ethereal',
    category: 'Artistic',
    description:
      'Sinema fantasi & mitologi magis dengan cahaya volumetrik sakral, kabut bioluminescent halus, skala dunia legendaris, dan detail artistik megah.',
    promptKeywords:
      'Ethereal mythic fantasy cinematography, luminous god rays and subtle bioluminescent mist, awe-inspiring legendary architecture and nature scale, painterly fine-art atmospheric lighting',
    negativePrompt:
      'mundane modern office cubicles, flat fluorescent lighting, dry 2D comic outlines, amateur smartphone selfie',
    mcpNegativePrompt:
      'no mundane office lighting, no flat documentary realism, no dry comic outlines',
    sampleImageUrl: '/previews/studio/style-13.webp',
  },
  {
    code: '14',
    id: 'minimalist_faceless',
    mcpId: '14_minimalist_faceless',
    label: 'Minimalist Faceless Aesthetic',
    name: '14 — Minimalist Faceless Aesthetic',
    category: 'Stylized',
    description:
      'Komposisi faceless tenang (tangan, siluet, bayangan jendela pagi) dengan palet warna earth-tone bersih dan ruang negatif elegan.',
    promptKeywords:
      'Serene minimalist faceless composition, focus on expressive hands and silhouettes, curated warm earth-tone palette, soft diffused morning window shadows, clean architectural negative space',
    negativePrompt:
      'direct talking-head selfie close-up, chaotic neon clutter, slapstick cartoon exaggeration, harsh flash',
    mcpNegativePrompt:
      'no hyper-detailed facial close-ups, no cluttered neon backgrounds, no slapstick cartoon look',
    sampleImageUrl: '/previews/studio/style-14.webp',
  },
  {
    code: '15',
    id: 'ugc_handheld',
    mcpId: '15_ugc_handheld',
    label: 'UGC Smartphone Handheld',
    name: '15 — UGC Smartphone Handheld (Raw TikTok Look)',
    category: 'Cinematic',
    description:
      'Gaya kamera smartphone vertikal autentik bercahaya jendela alami & gerak tangan organik—terbukti paling dipercaya untuk review UGC, POV, dan komedi harian.',
    promptKeywords:
      'Authentic 2026 vertical smartphone camera aesthetic, natural indoor window or street daylight, real unretouched skin and fabric texture, subtle organic handheld framing, candid creator immediacy, zero artificial studio gloss',
    negativePrompt:
      '3D CGI cartoon, over-lit Hollywood movie trailer grading, airbrushed plastic beauty skin, stiff tripod mannequin pose',
    mcpNegativePrompt:
      'no studio softbox lighting, no airbrushed skin, no CGI look, no cartoon look',
    sampleImageUrl: '/previews/studio/style-15.webp',
  },
  {
    code: '16',
    id: 'spiderverse_halftone',
    mcpId: '16_spiderverse_halftone',
    label: 'Spider-Verse 2.5D Comic Halftone',
    name: '16 — Spider-Verse 2.5D Comic Halftone',
    category: 'Animation',
    description:
      'Animasi 2.5D bergaya film komik modern dengan titik cetak Ben-Day halftone, arsiran tinta ekspresif di atas volume 3D, dan energi visual eksplosif.',
    promptKeywords:
      'Spider-Verse inspired 2.5D stylized animation, visible Ben-Day halftone dot shading, expressive ink cross-hatching over 3D forms, subtle chromatic edge offset, bold graphic shadow shapes',
    negativePrompt:
      'plain unstylized photorealism, smooth corporate 3D mascot, washed-out flat lighting',
    mcpNegativePrompt:
      'no photorealism, no smooth gradients without halftone, no generic corporate 3D',
    sampleImageUrl: '/previews/studio/style-16.webp',
  },
  {
    code: '17',
    id: 'y2k_minidv',
    mcpId: '17_y2k_minidv',
    label: 'Y2K / MiniDV Camcorder Retro',
    name: '17 — Y2K / MiniDV Camcorder Retro',
    category: 'Stylized',
    description:
      'Estetika handycam MiniDV & digicam awal 2000-an dengan bloom cahaya sensor CCD, rona malam sian-perak nostalgik, dan nuansa dokumenter remaja retro.',
    promptKeywords:
      'Early-2000s Sony MiniDV camcorder and compact digicam flash aesthetic, authentic CCD highlight bloom, subtle interlaced tape texture, nostalgic Y2K candid framing',
    negativePrompt:
      'clinical 8K modern HDR sharpness, clean 3D CGI studio render, flat vector illustration',
    mcpNegativePrompt:
      'no modern 4K razor sharpness, no HDR tone mapping, no clean studio CGI',
    sampleImageUrl: '/previews/studio/style-17.webp',
  },
  {
    code: '18',
    id: 'dark_editorial_3d',
    mcpId: '18_dark_editorial_3d',
    label: 'Dark Moody Editorial / 3D Glassmorphism',
    name: '18 — Dark Moody Editorial / 3D Glassmorphism',
    category: 'Commercial',
    description:
      'Desain gerak 3D futuristik berlatar obsidian gelap dengan lapisan kaca frosted transparan, refraksi tajam, dan rim-light sian/perak berkelas.',
    promptKeywords:
      'Dark moody editorial 3D motion design, translucent frosted glassmorphism, matte obsidian backdrop, razor-sharp volumetric silver and cyan rim lighting, futuristic precision minimalism',
    negativePrompt:
      'bright pastel children cartoon, flat 2D hand-drawn sketch, cluttered messy bedroom daylight',
    mcpNegativePrompt:
      'no bright daylight, no cluttered pastel background, no hand-drawn sketch look',
    sampleImageUrl: '/previews/studio/style-18.webp',
  },
  {
    code: '19',
    id: 'isometric_diorama',
    mcpId: '19_isometric_diorama',
    label: 'Cozy Isometric / Tilt-Shift Diorama',
    name: '19 — Cozy Isometric / Tilt-Shift Diorama',
    category: 'Animation',
    description:
      'Dunia miniatur tilt-shift & cutaway isometrik yang hangat dengan bokeh makro dalam, cahaya lampu keemasan, dan detail skala kecil yang memikat mata.',
    promptKeywords:
      'Cozy elevated isometric cutaway miniature diorama, authentic tilt-shift macro lens bokeh, warm golden practical lamp glow, finely crafted miniature textures, rich ambient occlusion',
    negativePrompt:
      'flat 2D comic outlines, ground-level wide selfie distortion, dark gritty horror grain',
    mcpNegativePrompt:
      'no wide flat horizon, no gritty harsh shadows, no dark horror lighting',
    sampleImageUrl: '/previews/studio/style-19.webp',
  },
  {
    code: '20',
    id: 'paper_felt_craft',
    mcpId: '20_paper_felt_craft',
    label: 'Paper Cutout / Felt Craft Stop-Motion',
    name: '20 — Paper Cutout / Felt Craft Stop-Motion',
    category: 'Artistic',
    description:
      'Seni animasi kerajinan potongan kertas berlapis (papercraft) dan boneka kain flanel wol lembut dengan bayangan softbox nyata yang artistik.',
    promptKeywords:
      'Layered handcrafted cardstock paper cutout and soft wool felt stop-motion art, visible paper edge depth and felt fibers, gentle overhead studio shadows, charming storybook craft aesthetic',
    negativePrompt:
      'smooth metallic 3D CGI shaders, live-action human skin photography, harsh cyberpunk neon',
    mcpNegativePrompt:
      'no glossy metallic reflections, no photorealistic human skin, no smooth plastic CGI',
    sampleImageUrl: '/previews/studio/style-20.webp',
  },
  {
    code: '21',
    id: 'motion_explainer',
    mcpId: '21_motion_explainer',
    label: 'Isometric Diagram / Motion Graphic Explainer',
    name: '21 — Isometric Diagram / Motion Graphic Explainer',
    category: 'Commercial',
    description:
      'Kamera bergerak dari tampilan utuh miniatur 3D isometrik ke detail tiap komponen, lalu kembali ke tampilan utuh. Jalur toska dan amber menunjukkan alur proses. Cahaya berubah saat komponen aktif.',
    promptKeywords:
      'Cinematic 3D isometric explainer with readable cutaway miniatures on mist-blue backgrounds, matte materials, and soft shadows. Start wide, glide into close-ups of working parts, then pull back to reveal the result. Preserve spatial continuity and let lighting respond to each activation. Reveal one component or process step at a time, tracing its connections with restrained teal and amber accents and clear directional arrows. Use short high-contrast labels with space around them. Keep key objects in the safe area for both portrait 9:16 and landscape 16:9.',
    negativePrompt:
      'cluttered cutaways, tiny unreadable labels, misleading process arrows, inconsistent component geometry, abrupt camera rotations, harsh neon glow, film grain',
    mcpNegativePrompt:
      'no cluttered cutaways, no tiny unreadable labels, no misleading process arrows, no inconsistent component geometry, no abrupt camera rotations, no harsh neon glow, no film grain',
    sampleImageUrl: '/previews/studio/style-21-isometric.webp',
  },
  {
    code: '22',
    id: 'dark_noir_mystery',
    mcpId: '22_dark_noir_mystery',
    label: 'Dark Atmospheric Noir / Mystery',
    name: '22 — Dark Atmospheric Noir / Mystery',
    category: 'Cinematic',
    description:
      'Sinematografi thriller & misteri psikologis low-key dengan kabut tipis, bayangan chiaroscuro pekat, cahaya lampu tunggal praktis, dan atmosfer mencekam.',
    promptKeywords:
      'Atmospheric neo-noir mystery cinematography, dramatic single-source practical light piercing mist, deep chiaroscuro shadows, rain-slicked textures, cold steel-blue and sodium-amber tension palette',
    negativePrompt:
      'bright pastel cheerful cartoon, flat daytime sitcom lighting, comedic doodle stickers, cheap gore',
    mcpNegativePrompt:
      'no bright pastel colors, no cheerful cartoon look, no flat daylight studio lighting, no comedic doodles',
    sampleImageUrl: '/previews/studio/style-22.webp',
  },
  // ── NEW DECEMBER 2026 VIRAL VISUAL STYLES (23–26) ──────────────────────────
  {
    code: '23',
    id: 'macro_asmr_culinary',
    mcpId: '23_macro_asmr_culinary',
    label: 'Macro ASMR & Culinary Tactile Realism',
    name: '23 — Macro ASMR & Culinary Tactile Realism',
    category: 'Cinematic',
    description:
      'Sinematografi lensa makro 100mm f/2.8 berkecepatan tinggi: menonjolkan kilau uap, lelehan kuliner, tetesan cairan, serpihan restorasi, dan tekstur taktil hiper-nyata.',
    promptKeywords:
      '100mm f/2.8 extreme macro high-speed studio cinematography, crisp tactile surface micro-detail, warm backlit rising steam and glistening organic droplets, rich natural specular highlights, appetizing sensory photorealism, razor-sharp focal plane',
    negativePrompt:
      'artificial plastic CGI food, 2D cartoon illustration, blurry out-of-focus subject, dull grey flat lighting, cluttered dirty background',
    mcpNegativePrompt:
      'no artificial plastic CGI look, no cartoon look, no blurry subject, no dull grey flat lighting',
    sampleImageUrl: '/previews/studio/style-23.webp',
  },
  {
    code: '24',
    id: 'quiet_luxury_editorial',
    mcpId: '24_quiet_luxury_editorial',
    label: 'Quiet Luxury Editorial Lifestyle',
    name: '24 — Quiet Luxury Editorial Lifestyle',
    category: 'Commercial',
    description:
      'Estetika editorial brand & lifestyle Desember 2026 (gaya Kinfolk / Gentle Monster): cahaya pagi lembut, palet linen-travertine hangat, dan komposisi 50mm bersih berkelas.',
    promptKeywords:
      'Quiet luxury editorial lifestyle photography on 50mm f/1.4 prime lens, sunlit warm travertine, oak, and natural linen palette, soft diffused morning window light, refined architectural minimalism, authentic high-fashion drape and skin fidelity',
    negativePrompt:
      'garish neon cyberpunk colors, cluttered discount-banner aesthetics, 2D cartoon outlines, harsh direct flash, plastic CGI skin',
    mcpNegativePrompt:
      'no garish neon colors, no cluttered background, no cartoon look, no harsh direct flash, no plastic CGI look',
    sampleImageUrl: '/previews/studio/style-24.webp',
  },
  {
    code: '25',
    id: 'imax_epic_historical',
    mcpId: '25_imax_epic_historical',
    label: 'Hyper-Realistic Historical / IMAX 65mm Epic',
    name: '25 — Hyper-Realistic Historical / IMAX 65mm',
    category: 'Cinematic',
    description:
      'Skala sinema kolosal format besar IMAX 65mm untuk perjalanan sejarah, peradaban Nusantara/dunia, dan simulasi What-If skala planet yang megah dan autentik.',
    promptKeywords:
      'Monumental IMAX 65mm large-format epic cinematography, sweeping atmospheric depth with volumetric sunlight and mist, historically authentic weathered stone, wood, and handwoven textile fidelity, grand scale framing, natural cinema dynamic range',
    negativePrompt:
      'anachronistic modern plastic props, 2D cartoon or anime cel shading, cheap TV green-screen look, cramped flat framing',
    mcpNegativePrompt:
      'no cartoon look, no anime shading, no cheap green-screen look, no anachronistic modern props',
    sampleImageUrl: '/previews/studio/style-25.webp',
  },
  {
    code: '26',
    id: 'korean_webtoon',
    mcpId: '26_korean_webtoon',
    label: 'Korean Webtoon / Clean Manhwa Illustration',
    name: '26 — Korean Webtoon / Clean Manhwa',
    category: 'Animation',
    description:
      'Ilustrasi digital Webtoon/Manhwa Korea modern yang sangat populer di TikTok & Reels untuk microdrama romansa, kehidupan kantor, dan cerita emosional anak muda.',
    promptKeywords:
      'Polished modern Korean webtoon and premium manhwa digital illustration, crisp tapered clean line art, luminous soft cel-gradient skin and hair highlights, expressive emotional eyes, atmospheric bokeh lighting, stylish contemporary wardrobe, zero speech bubbles',
    negativePrompt:
      'photorealistic live-action pores, 3D plasticine clay, western caricature cartoon, speech bubbles or Korean/Latin text inside frame',
    mcpNegativePrompt:
      'no photorealism, no 3D CGI render, no western caricature cartoon, no speech bubbles or text overlays',
    sampleImageUrl: '/previews/studio/style-26.webp',
  },
  // ── SHORT DRAMA STUDIO VISUAL STYLE (27) — microdrama / mini-drama only ────
  {
    code: '27',
    id: 'microdrama_vertical',
    mcpId: '27_microdrama_vertical',
    label: 'Vertical Microdrama Realism',
    name: '27 — Vertical Microdrama Realism',
    category: 'Cinematic',
    description:
      'Sinematografi drama vertikal 9:16 untuk microdrama: aktor realistis dengan tekstur kulit natural, warna tanah dan hangat yang terkendali, serta framing intim dua orang yang membuat konflik terbaca dalam sekali tatap.',
    promptKeywords:
      'Vertical 9:16 contemporary short-drama cinematography, grounded live-action realism, natural skin texture and authentic micro-expressions, intimate two-shots and off-axis shot-reverse-shot with eyes on the scene partner, shallow depth of field, motivated practical interior light, restrained warm-versus-cool color contrast, clean uncluttered frames, premium streaming drama look, zero text overlays',
    negativePrompt:
      'vlog selfie framing, first-person POV, documentary interview look, sitcom flat lighting, cartoon or anime cel shading, plastic oversmoothed CGI skin, oversaturated neon filter, captions, subtitles, title cards, speech bubbles, floating character name labels, unrequested editorial text overlays, distorted hands, extra fingers, inconsistent faces or wardrobe, graphic violence, nudity',
    mcpNegativePrompt:
      'no vlog selfie framing, no first-person POV, no cartoon or anime look, no sitcom flat lighting, no oversaturated neon, no plastic CGI skin, no text overlays, no captions or subtitles, no speech bubbles or name labels, no extra fingers, no inconsistent faces or wardrobe, no graphic violence, no nudity',
    sampleImageUrl: '/previews/studio/style-27.webp',
  },
];

// Editorial selection, 27 December 2026. Keep codes stable for saved projects.
const additions = [
  ["indonesia_cinema", "Drama Indonesia Modern", "Cinematic", "Cahaya jendela tropis, warna batik hangat dan ekspresi dekat.", "Contemporary Indonesian location drama, filtered courtyard daylight, warm teak reflections, textured fabrics, restrained intimate framing", "washed out skin, changing fabric motifs"],
  ["kdrama_soft", "Korean Soft Drama", "Cinematic", "Warna pastel, latar lembut dan sorot mata yang jelas.", "Soft Korean romance, blooming backlight with crisp irises, pastel separation, gentle focus shifts between partners", "milky faces, blown highlights, focus hunting"],
  ["chinese_vertical", "Chinese Palace & Power", "Cinematic", "Merah tua dan emas dengan bingkai berlapis untuk konflik status.", "Chinese short drama, deep lacquer reds and muted gold accents, controlled reflections, layered entrances and close reactions", "clipped reds, duplicated jewelry, false mirror doubles"],
  ["kinetic_fight", "Kinetic Martial Arts", "Cinematic", "Gerak utuh, tumpuan kaki jelas dan arah serangan terbaca.", "Martial arts cinema, full-body lateral coverage, clean silhouettes, readable guard, anticipation, contact and recovery, camera follows weight transfer", "fused opponents, sliding feet, missed contact reactions"],
  ["urban_boxing", "Gritty Urban Action", "Cinematic", "Tekstur kasar, bayangan pekat dan kamera mengikuti gerak tubuh.", "Gritty urban fight film, cool concrete tones, side light on sweat, restrained shoulder camera, natural deceleration", "rubber limbs, skating strides, chaotic shake"],
  ["wuxia_ink", "Wuxia Fantasy Cinema", "Cinematic", "Lapisan kabut giok, kain mengalir dan gerakan melayang terarah.", "Wuxia cinema, jade mist layers, sweeping cloth trails, graceful suspended arcs with defined takeoff and landing", "floating accessories detached from wearer, intersecting blades"],
  ["atmospheric_horror", "Atmospheric Horror", "Cinematic", "Ruang kosong, kabut tipis dan siluet di ujung cahaya.", "Low-key atmospheric horror, receding doorways, negative space, cool haze, one motivated light source, patient framing", "crushed blacks, random jump flashes, accidental duplicate silhouettes"],
  ["epic_myth", "Mythic Realism", "Cinematic", "Skala monumental dengan tekstur batu dan kabut berlapis.", "Epic mythological realism, monumental weathered surfaces, tiny scale cues and consistent volumetric shafts", "scale drift, unmotivated glow, toy surfaces"],
  ["restoration_macro", "Restoration Macro", "Cinematic", "Detail karat, kontak alat dan perubahan permukaan.", "Tactile restoration macro, raking light across patina, locked focus at tool contact, progressive material removal", "dirt returning, floating debris, material reset"],
  ["landscape_film", "Cinematic Landscape", "Cinematic", "Cahaya senja, cakrawala stabil dan kedalaman alam.", "Wide landscape film, blue-hour shadows, golden rim light, stable horizon, natural atmospheric perspective", "warping horizon, inconsistent reflections, boiling clouds"],
  ["wildlife_field", "Wildlife Documentary", "Cinematic", "Perilaku satwa alami dengan detail bulu dan jarak aman.", "Natural history field photography, eye-level telephoto observation, individual fur or feather texture, authentic gait", "human hands on animals, changing coat patterns, false joints"],
  ["science_cutaway", "Scientific Visualization", "Artistic", "Potongan tiga dimensi dengan lapisan transparan dan skala relatif.", "Scientific cutaway visualization, anatomically coherent layers, translucent sections, consistent relative scale, clear causal sequence", "invented structures, impossible cross sections, fake labels"],
  ["food_overhead", "Culinary Photography", "Commercial", "Warna bahan alami, uap tipis dan penataan dari atas.", "Overhead food cinematography, warm reflected light, authentic ingredient textures, restrained directional steam", "plastic ingredients, duplicated utensils, steam from cold surfaces"],
  ["workshop", "Workshop Documentary", "Cinematic", "Meja kerja dari dekat, ukuran dan titik sentuh terbaca.", "Practical workshop photography, overhead work surface and insert details, neutral work light, precise hand placement", "misaligned rulers, tool penetration, warped straight edges"],
  ["outdoor_field", "Outdoor Survival", "Cinematic", "Cuaca nyata, medan terbaca dan perlengkapan konsisten.", "Outdoor field documentary, readable terrain, natural overcast light, clear load-bearing contact points", "disconnected ropes, weightless gear, abrupt weather shifts"],
  ["botanical", "Botanical Macro", "Cinematic", "Serat daun, titik embun dan kedalaman fokus sempit.", "Botanical macro study, backlit leaf veins, natural droplet refraction, fine focus on growth points", "disconnected stems, false leaf symmetry, duplicated droplets"],
  ["clean_desk", "Clean Modern Lifestyle", "Commercial", "Cahaya lembut, ruang lega dan komposisi meja teratur.", "Minimal daylight lifestyle photography, orderly work surface, soft contact shadows, neutral whites with restrained accents", "duplicate devices, changing desk layout, unreadable invented screens"],
  ["luxury_packshot", "Luxury Product Cinema", "Commercial", "Pantulan terkontrol, bias kaca dan sorotan tepi produk.", "Luxury tabletop cinematography, dark polished pedestal, precise rim highlights, amber glass caustics, faithful package outline", "melted glass, logo drift, reflected product doubles"],
  ["speculative_vfx", "Speculative Photorealism", "Cinematic", "Peristiwa mustahil di lingkungan nyata dengan bayangan meyakinkan.", "Photoreal speculative VFX, extraordinary subject integrated into an ordinary location, matching perspective, credible cast shadows", "halo edges, mismatched grain, incorrect shadows"],
  ["miniature_macro", "Miniature World", "Stylized", "Perbandingan objek raksasa dan figur kecil dalam satu ruang.", "Miniature macro photography, tiny figures against familiar giant objects, grounded contact shadows, selective optical focus", "inconsistent scale ratios, hovering feet, pasted edges"],
  ["mixed_depth", "Hybrid 2D & 3D", "Animation", "Garis ekspresif dua dimensi dalam latar dengan kedalaman nyata.", "Hand-drawn expressive 2D characters in dimensional painted environments, registered outlines and coherent parallax", "line boil, outline separation, unintended live action faces"],
  ["ink_noir", "Ink Graphic Novel", "Artistic", "Arsiran tinta hitam putih dengan kontras cahaya tegas.", "Monochrome graphic novel illustration, crosshatched ink, hard-edged pools of light, cinematic silhouettes", "muddy gray fills, broken hatch patterns, speech bubbles"],
  ["cyber_film", "Cyberpunk Realism", "Cinematic", "Cahaya kota futuristis, logam dan pantulan neon.", "Photoreal cyberpunk night street, teal luminous interfaces, grounded reflective metals and rain, controlled neon spill", "illegible interface overlays, flaring neon, mirrored faces"]
].map(([id, label, category, description, promptKeywords, negativePrompt], index) => {
  const code = String(index + 28);
  return { id, label, code, category, description, promptKeywords, negativePrompt,
    name: code + ' — ' + label, mcpId: code + '_' + id, mcpNegativePrompt: negativePrompt,
    sampleImageUrl: '/previews/studio/style-' + code + '.webp' };
});
export const VISUAL_STYLES_REGISTRY = [...originalStyles, ...additions];

export const FLOWSTORYBOARD_STYLES_REGISTRY = VISUAL_STYLES_REGISTRY.map((s) => ({
  code: s.code,
  id: s.mcpId,
  shortId: s.id,
  name: s.label,
  numberedName: s.name,
  category: s.category,
  description: s.description,
  promptKeywords: s.promptKeywords,
  negative_prompt: s.mcpNegativePrompt,
  negativePrompt: s.negativePrompt,
  sampleImageUrl: s.sampleImageUrl,
}));

export function findVisualStyleEntry(idOrCode = 'cinematic_realistic') {
  const raw = String(idOrCode || '').trim();
  if (!raw) return VISUAL_STYLES_REGISTRY[0];
  const lower = raw.toLowerCase();
  if (/^(?:21\s*[—-]\s*)?motion graphic \/ infographic explainer$/.test(lower)) {
    return VISUAL_STYLES_REGISTRY.find(style => style.id === 'motion_explainer');
  }

  const exact = VISUAL_STYLES_REGISTRY.find(
    (s) =>
      s.id === raw ||
      s.mcpId === raw ||
      s.code === raw ||
      s.id.toLowerCase() === lower ||
      s.mcpId.toLowerCase() === lower
  );
  if (exact) return exact;

  const fuzzy = VISUAL_STYLES_REGISTRY.find(
    (s) =>
      lower.includes(s.id.toLowerCase()) ||
      lower.includes(s.label.toLowerCase()) ||
      s.name.toLowerCase().includes(lower)
  );
  return fuzzy || VISUAL_STYLES_REGISTRY[0];
}
