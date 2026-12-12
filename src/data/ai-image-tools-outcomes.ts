export interface AiImageToolOutcomeMeta {
  outputId: string;
  outputEn: string;
  bestForId: string;
  bestForEn: string;
}

/**
 * Outcome-rich specifications for all 80 Nano Banana catalog tools so non-technical users
 * understand the exact final image (angle, composition, backdrop, ratio) & ideal use case before clicking.
 */
export const AI_IMAGE_TOOL_OUTCOMES: Record<string, AiImageToolOutcomeMeta> = {
  // ── Photography (16 tools) ──
  'cinematic-selfie-identity-lock': {
    outputId: '1 foto selfie sudut agak tinggi (9:16), pencahayaan sinematik dramatis, wajah 100% mirip foto asli.',
    outputEn: '1 vertical (9:16) slightly top-down cinematic selfie keeping 100% original facial identity.',
    bestForId: 'Konten TikTok/Reels, foto profil sosmed estetik, & hook storytelling.',
    bestForEn: 'TikTok/Reels vertical visuals, aesthetic profile photos & story hooks.',
  },
  'face-preserved-fashion-editorial': {
    outputId: '1 potret fashion setengah/full-body bergaya cahaya matahari alami, tekstur kulit & wajah asli utuh.',
    outputEn: '1 sunlit high-fashion editorial portrait strictly locking original facial bone structure & skin.',
    bestForId: 'Lookbook brand fashion, portofolio model & feed Instagram editorial.',
    bestForEn: 'Fashion lookbooks, model portfolios & clean Instagram editorial feeds.',
  },
  'black-white-fashion-portrait': {
    outputId: '1 foto potret hitam-putih (blus putih longgar, pose tangan artistik), kontras tajam ala majalah mode.',
    outputEn: '1 high-contrast monochrome portrait (loose white blouse, sculptural arm pose) with crisp film texture.',
    bestForId: 'Foto profil artistik, header portofolio & kampanye fashion klasik.',
    bestForEn: 'Artistic profile shots, creative portfolios & classic fashion campaigns.',
  },
  'night-station-streetwear-portrait': {
    outputId: '1 foto streetwear malam di peron stasiun kereta (ransel olive, lampu neon/peron), gaya mixed-media modern.',
    outputEn: '1 moody night train-platform streetwear portrait with olive backpack & cinematic ambient city glow.',
    bestForId: 'Promosi brand streetwear/distro, sampul lagu & konten urban malam.',
    bestForEn: 'Streetwear brand promos, music covers & nocturnal urban lifestyle posts.',
  },
  'smartphone-surreal-portrait-composite': {
    outputId: '1 foto ilusi 3D surealis: subjek keluar dari layar HP raksasa di atas meja kayu dengan bayangan nyata.',
    outputEn: '1 dimensional-break composite of the subject stepping out of a giant smartphone on a wooden desk.',
    bestForId: 'Iklan aplikasi mobile, thumbnail YouTube mencolok & poster kampanye digital.',
    bestForEn: 'Mobile app promos, scroll-stopping thumbnails & digital campaign visuals.',
  },
  'vintage-character-fashion-editorial': {
    outputId: '1 foto fashion retro (gaun hitam leher tinggi, dekat kios koran tua & bunga kering), nuansa film analog.',
    outputEn: '1 analog-film vintage fashion shot beside an aged newsstand with warm muted retro color grading.',
    bestForId: 'Editorial majalah klasik, kampanye brand thrift/vintage & konten estetik.',
    bestForEn: 'Retro magazine editorials, vintage apparel brands & nostalgic storytelling.',
  },
  'motion-blur-silhouette-photography': {
    outputId: '1 foto siluet panning berkabut merah gelap dengan efek motion blur lambat & butiran film artistik.',
    outputEn: '1 slow-shutter panning silhouette bathed in deep crimson atmospheric haze and gentle film grain.',
    bestForId: 'Cover album/musik, poster teater & visual storytelling misterius.',
    bestForEn: 'Album covers, mood posters & dramatic atmospheric storytelling.',
  },
  'transparent-floor-perspective-shot': {
    outputId: '1 foto sudut ekstrem dari bawah lantai kaca transparan menghadap langit biru cerah tanpa gedung.',
    outputEn: '1 crisp upward worm-eye shot through clear plexiglass against pure blue sky without buildings.',
    bestForId: 'Kampanye sneakers/alas kaki, poster kreatif & konten perspektif unik.',
    bestForEn: 'Footwear ads, creative campaign key visuals & unique-angle social posts.',
  },
  '9-panel-consistent-photoshoot': {
    outputId: '1 lembar kolase grid 3×3 (9 pose pemotretan idol/model seragam, wajah, baju & pencahayaan 100% konsisten, 9:16).',
    outputEn: '1 cohesive 3×3 photoshoot grid (9 distinct poses, identical model, outfit & lighting in 9:16).',
    bestForId: 'Photocard/koleksi pose idol, lookbook multi-angle & referensi storyboard.',
    bestForEn: 'Multi-pose lookbooks, idol-style photocard grids & storyboard pose sheets.',
  },
  'gen-z-photo-collage-generator': {
    outputId: '1 kolase 9 panel bergaya kamera flash kasual Gen-Z dengan outfit dan nuansa warna seragam.',
    outputEn: '1 candid flash-photography 3×3 editorial grid with cohesive Gen-Z styling across all 9 frames.',
    bestForId: 'Carousel/grid Instagram anak muda, kampanye brand kasual & lifestyle vlog.',
    bestForEn: 'Youth lifestyle feeds, casual fashion drops & Gen-Z social campaigns.',
  },
  'fashion-magazine-portrait': {
    outputId: '1 foto pictorial majalah mode (subjek diam tajam menoleh di tengah kerumunan orang blur bergerak).',
    outputEn: '1 high-fashion pictorial with sharp center subject standing still amidst motion-blurred passersby.',
    bestForId: 'Sampul majalah digital, kampanye parfum/fashion & banner editorial.',
    bestForEn: 'Magazine covers, luxury fragrance visuals & editorial website banners.',
  },
  'monochrome-studio-headshot': {
    outputId: '1 foto headshot close-up hitam putih (turtleneck/jas gelap, detail kulit natural, latar studio polos rapi).',
    outputEn: '1 centered studio B&W close-up headshot in dark tailored coat with crisp natural skin pores.',
    bestForId: 'Foto profil LinkedIn, CV profesional, pembicara acara & biodata resmi.',
    bestForEn: 'LinkedIn avatars, executive bios, speaker profiles & formal resumes.',
  },
  'minimalist-tailored-editorial-portrait': {
    outputId: '1 potret editorial studio close-up dengan garis jas/turtleneck tegas, pencahayaan lembut & tekstur kulit nyata.',
    outputEn: '1 clean-line tailored studio editorial portrait emphasizing natural skin texture & sharp silhouette.',
    bestForId: 'Personal branding founder/kreator, portofolio agensi & halaman About Us.',
    bestForEn: 'Founder personal branding, agency portfolios & minimalist press kits.',
  },
  'multi-expression-portrait-grid': {
    outputId: '1 lembar grid rapi berisi beberapa ekspresi wajah berbeda (senang, kaget, tenang, dll.) berjarak putih bersih.',
    outputEn: '1 spaced multi-panel portrait grid displaying varied emotional expressions with clean white borders.',
    bestForId: 'Stiker reaksi chat, thumbnail YouTube ekspresif & referensi ekspresi karakter.',
    bestForEn: 'Reaction stickers, YouTube thumbnail packs & character expression references.',
  },
  'extreme-wide-angle-portrait': {
    outputId: '1 foto sudut ultra-lebar dari bawah (tangan menjulur ke lensa, distorsi perspektif kreatif, langit biru & sun flare).',
    outputEn: '1 ultra-wide low-angle 0.5x shot with outstretched hands toward lens under bright sky & flare.',
    bestForId: 'Konten streetwear dinamis, sampul playlist musik & poster anak muda.',
    bestForEn: 'Dynamic youth fashion shots, playlist covers & high-energy street campaigns.',
  },
  'rainy-window-cinematic-photography': {
    outputId: '1 foto sinematik subjek di dalam kafe malam dilihat dari balik kaca berembun penuh tetes hujan.',
    outputEn: '1 moody night cafe photograph framed through a raindrop-streaked glass window with warm bokeh.',
    bestForId: 'Visual musik lo-fi/galau, cerita malam & kampanye kopi/kafe hangat.',
    bestForEn: 'Lo-fi visuals, nocturnal storytelling & cozy coffee shop promotions.',
  },

  // ── Illustration & 3D (16 tools) ──
  'industrial-packaging-reference-sheet': {
    outputId: '1 lembar desain kemasan industri 3D profesional di tengah kanvas studio lembut dengan proporsi akurat.',
    outputEn: '1 centered studio 3D industrial packaging design sheet with clean materials and commercial lighting.',
    bestForId: 'Presentasi desain kemasan ke klien/pabrik & mockup produk sebelum cetak.',
    bestForEn: 'Client packaging pitches, factory specs & pre-production 3D mockups.',
  },
  '3d-character-caricature': {
    outputId: '1 patung potret karikatur 3D bergaya ekspresif (proporsi dilebihkan artistik) dengan kemiripan wajah asli tetap terjaga.',
    outputEn: '1 stylized exaggerated 3D caricature bust keeping recognizable identity & clean sculptural finish.',
    bestForId: 'Avatar unik media sosial, hadiah kustom & maskot personal kreator.',
    bestForEn: 'Unique social avatars, custom gift prints & creator mascot icons.',
  },
  '3d-character-sticker-generator': {
    outputId: '1 set berisi 9 stiker karakter 3D ala Pixar (grid 3×3 berbagai ekspresi seru) dengan wajah mirip foto asli.',
    outputEn: '1 Pixar-style 3×3 grid containing 9 expressive 3D character stickers matching uploaded identity.',
    bestForId: 'Paket stiker WhatsApp/Telegram, stiker merchandise & aset komunitas.',
    bestForEn: 'WhatsApp/Telegram sticker packs, merch decals & community reaction badges.',
  },
  'palm-sized-chibi-character': {
    outputId: '1 gambar karakter chibi imut ukuran mini duduk di atas telapak tangan manusia nyata dengan pencahayaan realistis.',
    outputEn: '1 miniature chibi version of your character sitting on a real human open palm with realistic scale.',
    bestForId: 'Konten lucu viral sosmed, promosi figur koleksi & hadiah personal.',
    bestForEn: 'Cute viral social posts, collectible figure teasers & playful gift visuals.',
  },
  'photo-to-3d-character-transfer': {
    outputId: '1 gambar ulang foto Anda menjadi karakter animasi 3D penuh dengan pose, baju, dan komposisi asli dipertahankan.',
    outputEn: '1 full 3D stylized character conversion preserving original pose, outfit & framing.',
    bestForId: 'Foto profil 3D, karakter animasi konten anak & ilustrasi storytelling.',
    bestForEn: '3D profile avatars, animated story leads & stylized brand mascots.',
  },
  'frosted-glass-product-packaging': {
    outputId: '1 versi 3D botol/kemasan kaca buram (frosted glass) semi-transparan dengan pendaran cahaya dalam studio bersih.',
    outputEn: '1 hyper-detailed translucent frosted-glass 3D remake of your packaging with soft internal glow.',
    bestForId: 'Teaser produk skincare/parfum premium & desain konsep kemasan mewah.',
    bestForEn: 'Luxury skincare/fragrance teasers & premium concept packaging renders.',
  },
  '3d-country-travel-guide': {
    outputId: '1 poster peta 3D timbul suatu negara di atas latar abu-abu lembut, lengkap dengan ikon landmark & budaya mini.',
    outputEn: '1 raised 3D relief country map infographic floating on soft gray with miniature iconic landmarks.',
    bestForId: 'Konten edukasi geografi, promosi agen travel & infografis destinasi wisata.',
    bestForEn: 'Travel agency promos, geography education visuals & destination infographics.',
  },
  'minimalist-black-white-illustration': {
    outputId: '1 ilustrasi garis hitam-putih minimalis ala Notion pada latar bersih tanpa warna mencolok.',
    outputEn: '1 clean monochrome black-and-white editorial line illustration in Notion aesthetic.',
    bestForId: 'Header blog/Notion, slide presentasi rapi, ikon artikel & newsletter.',
    bestForEn: 'Blog/Notion headers, clean pitch decks, newsletter spot art & icons.',
  },
  'fictional-world-3d-map-generator': {
    outputId: '1 poster peta 3D dunia fiksi/film timbul bertekstur realistis lengkap dengan landmark fantasi mini.',
    outputEn: '1 tactile 3D relief fictional world map infographic showcasing landmarks from your chosen story.',
    bestForId: 'Worldbuilding novel/game, konten fanbase film & poster koleksi peta fantasi.',
    bestForEn: 'Novel/game worldbuilding visuals, fandom posters & fantasy lore infographics.',
  },
  'giant-fountain-pen-fantasy-artwork': {
    outputId: '1 karya vertikal (9:16): tangan raksasa menulis dengan pena klasik di atas kertas yang langsung hidup menjadi adegan cerita.',
    outputEn: '1 vertical (9:16) surreal fantasy artwork where ink from a giant fountain pen bursts into a live story world.',
    bestForId: 'Sampul buku/e-book, promo cerita fiksi/TikTok BookTok & poster pameran.',
    bestForEn: 'Book covers, BookTok/storyteller hooks & creative writing campaigns.',
  },
  '3d-plush-character-generator': {
    outputId: '1 karakter boneka kain/plushie 3D berbulu lembut menggemaskan (badan penuh berdiri di tengah studio).',
    outputEn: '1 full-body ultra-fluffy 3D plush toy character standing centered with tactile stitched fabric texture.',
    bestForId: 'Ide desain boneka merchandise/maskot brand & konten lucu anak/keluarga.',
    bestForEn: 'Merchandise plush prototypes, brand mascots & adorable family content.',
  },
  'anthropomorphic-streetwear-pet': {
    outputId: '1 karakter 3D hewan berdiri gaya manusia memakai hoodie neon, celana kargo, sneakers tebal & kalung rantai.',
    outputEn: '1 full-body 3D anthropomorphic pet wearing modern hype streetwear, hoodie, cargo pants & sneakers.',
    bestForId: 'Avatar gaming/komunitas keren, maskot toko petshop & stiker distro.',
    bestForEn: 'Cool gaming avatars, pet-brand mascots & streetwear graphic merch.',
  },
  'notebook-breakout-3d-illusion': {
    outputId: '1 ilustrasi ilusi 3D karakter melangkah keluar dari halaman buku tulis bergaris di atas meja kayu.',
    outputEn: '1 creative 3D illusion of a character stepping straight out of a spiral-lined notebook on a desk.',
    bestForId: 'Promosi kursus menggambar/alat tulis, konten kreatif Reels & sampul catatan.',
    bestForEn: 'Art course promos, stationery ads & creative illusion Reels thumbnails.',
  },
  'brand-logo-ice-sculpture': {
    outputId: '1 foto studio realistis logo brand Anda yang dipahat sebagai patung es kristal bening di atas salju segar.',
    outputEn: '1 photorealistic studio render of your logo carved as a crystal-clear 3D ice sculpture on snow.',
    bestForId: 'Kampanye musim dingin/minuman dingin menyegarkan & visual branding unik.',
    bestForEn: 'Chilled beverage ads, winter promos & high-impact brand identity visuals.',
  },
  '3d-translucent-anatomy-visualization': {
    outputId: '1 model 3D organ/objek berbahan polikarbonat matte semi-transparan dengan pendaran cahaya industri halus.',
    outputEn: '1 clean frosted semi-translucent 3D anatomical/object visualization with soft studio light diffusion.',
    bestForId: 'Presentasi edukasi kesehatan/medis modern, materi biologi & UI sains.',
    bestForEn: 'Medical/science education slides, clean anatomy explainers & biotech visuals.',
  },
  'bobblehead-collectible-character': {
    outputId: '1 figur patung mini koleksi bobblehead 3D (kepala besar super detail & ekspresif sesuai wajah foto).',
    outputEn: '1 ultra-detailed 3D collectible bobblehead caricature figurine exaggerating facial expression & charm.',
    bestForId: 'Konsep merchandise mainan/koleksi, kado unik & profil gamer/kreator.',
    bestForEn: 'Collectible toy concepts, fun personalized gifts & streamer profile badges.',
  },

  // ── Product & Brand (14 tools) ──
  'ai-product-flat-lay-generator': {
    outputId: '1 foto katalog sudut atas (top-down flat lay) dengan produk tepat di tengah dikelilingi properti pendukung serasi.',
    outputEn: '1 crisp top-down flat-lay catalog shot with your product centered amidst auto-matched aesthetic props.',
    bestForId: 'Foto katalog Shopee/Tokopedia, feed Instagram rapi & banner promo toko.',
    bestForEn: 'E-commerce catalog thumbnails, Instagram grids & clean store promo banners.',
  },
  '9-panel-product-campaign-generator': {
    outputId: '1 lembar grid 3×3 (9 sudut foto iklan berbeda dalam rasio 3:4) dengan bentuk & label produk tetap 100% identik.',
    outputEn: '1 commercial 3×3 grid (9 distinct ad concepts in 3:4) keeping product shape & label intact.',
    bestForId: 'Materi Iklan A/B testing, konten carousel multi-slide & ide konten mingguan.',
    bestForEn: 'Ad creative testing, multi-slide carousels & full-week social media asset packs.',
  },
  'product-identity-protection-ad': {
    outputId: '1 foto iklan produk komersial fokus tinggi yang mengunci teks label, warna kemasan & bentuk asli tanpa distorsi.',
    outputEn: '1 sharp photorealistic commercial shot strictly locking every label word, hue, and bottle geometry.',
    bestForId: 'Foto utama produk skincare/suplemen/F&B yang mewajibkan label terbaca jelas.',
    bestForEn: 'Hero e-commerce listings where accurate logo & label typography is mandatory.',
  },
  'multi-view-product-reference-sheet': {
    outputId: '1 lembar referensi multi-sudut dari 1 foto produk (menampilkan berbagai sisi seragam tanpa mengubah desain).',
    outputEn: '1 multi-angle product reference sheet preserving exact geometry, material finish & branding.',
    bestForId: 'Referensi konsistensi sebelum bikin video iklan AI (Veo/Kling) & arsip brand.',
    bestForEn: 'Reference sheets for AI video ads (Veo/Kling) and consistent brand archives.',
  },
  'product-jar-hero-advertisement': {
    outputId: '1 foto hero iklan toples/kemasan di atas permukaan reflektif lengkap dengan buah/bunga segar, embun air & latar merah gradien.',
    outputEn: '1 glossy commercial hero shot on a reflective surface with condensation, fresh botanicals & rich gradient.',
    bestForId: 'Iklan produk selai/minuman buah/skincare buah & poster hero billboard digital.',
    bestForEn: 'F&B jar ads, fruity cosmetic campaigns & high-impact digital hero banners.',
  },
  'luxury-skincare-campaign': {
    outputId: '1 foto komersial skincare super mewah dengan botol berdiri tegak, pantulan cahaya elegan & nuansa studio high-end.',
    outputEn: '1 ultra-premium luxury skincare commercial highlighting crisp glass refraction & refined elegance.',
    bestForId: 'Kampanye serum/skincare/parfum kelas atas & landing page brand kecantikan.',
    bestForEn: 'Luxury skincare/perfume hero pages & high-end beauty brand ads.',
  },
  'cloud-shaped-brand-logo': {
    outputId: '1 foto minimalis surealis langit biru bersih dengan awan cumulus putih raksasa membentuk siluet logo brand Anda.',
    outputEn: '1 clean minimalist surreal visual featuring a sculpted cumulus cloud forming your brand logo.',
    bestForId: 'Visual kampanye kreatif brand, iklan awareness ringan & sampul sosial media.',
    bestForEn: 'Creative brand awareness billboards & eye-catching social launch posts.',
  },
  'monumental-3d-brand-sculpture': {
    outputId: '1 foto CGI patung logo 3D raksasa yang presisi di tengah komposisi studio komersial berkelas tinggi.',
    outputEn: '1 monumental centered 3D physical sculpture render of your exact unaltered brand logo.',
    bestForId: 'Key visual rebranding, presentasi investor & banner website perusahaan.',
    bestForEn: 'Corporate rebranding key visuals, investor decks & flagship web headers.',
  },
  'brand-semantic-editorial-campaign': {
    outputId: '1 poster editorial berlapis (sandwich layer antara subjek foto & bentuk grafis brand) dengan gaya majalah modern.',
    outputEn: '1 layered editorial design poster weaving your product/subject seamlessly with brand shapes.',
    bestForId: 'Kampanye brand fashion/lifestyle & iklan IG Story bernuansa agensi kreatif.',
    bestForEn: 'Creative agency-grade campaign posters & stylish editorial social ads.',
  },
  'integrated-brand-campaign-visual': {
    outputId: '1 visual kampanye lengkap memadukan foto 3D & grafis 2D berserta tata letak Headline, Sub-teks & tombol CTA rapi.',
    outputEn: '1 polished hybrid 2D+3D campaign banner complete with integrated headline, sub-copy & CTA layout.',
    bestForId: 'Banner iklan Meta/Google Ads siap tayang, promo flash sale & landing hero.',
    bestForEn: 'Ready-to-run Meta/display ad banners, flash sale promos & campaign heroes.',
  },
  'low-angle-hero-product-campaign': {
    outputId: '1 foto kampanye sudut rendah (0.5x): tangan model menyodorkan produk besar ke depan lensa dengan pose penuh energik.',
    outputEn: '1 exaggerated low-angle campaign shot where the model thrusts the oversized product toward camera.',
    bestForId: 'Kampanye sneakers, minuman kekinian, gadget anak muda & iklan TikTok Ads.',
    bestForEn: 'Gen-Z sneaker, beverage & gadget campaigns built for high click-through.',
  },
  'typography-mask-brand-poster': {
    outputId: '1 poster tipografi raksasa bergaya "window mask": foto produk/adegan terlihat mengintip dari dalam huruf tebal slogan brand.',
    outputEn: '1 bold editorial poster where oversized brand typography acts as a window revealing the hero scene.',
    bestForId: 'Poster pameran, kampanye peluncuran slogan baru & visual branding bold.',
    bestForEn: 'Launch teasers, slogan posters & bold typographic brand campaigns.',
  },
  'macro-embroidered-textile-campaign': {
    outputId: '1 foto makro super dekat memperlihatkan benang sulaman/rajutan logo brand pada kain premium mewah ala kampanye Italia.',
    outputEn: '1 extreme macro textile shot showcasing finely embroidered brand stitching on luxury fabric.',
    bestForId: 'Brand fashion premium, highlight kualitas jahitan/bahan & teaser eksklusif.',
    bestForEn: 'Apparel craftsmanship showcases, luxury fabric teasers & textile ads.',
  },
  'product-ingredient-flat-lay': {
    outputId: '1 foto flat-lay produk dikelilingi irisan bahan alami segar & cipratan air beku mengkilap di atas latar krem hangat.',
    outputEn: '1 fresh top-down flat lay with sliced ingredients, frozen water splashes & glossy droplets.',
    bestForId: 'Promosi skincare bahan alami (vitamin C, centella), jus buah & sabun herbal.',
    bestForEn: 'Natural skincare, fruit juice & botanical supplement social advertisements.',
  },
  'pov-retail-advertisement-poster': {
    outputId: '1 poster iklan bergaya POV menunjuk kamera lengkap dengan teks besar, tagline & detail teknis ala poster ritel modern.',
    outputEn: '1 punchy POV retail ad poster pairing direct-to-lens gesture with bold headline & spec tags.',
    bestForId: 'Iklan promo diskon ritel, poster peluncuran gadget & konten IG Ads menonjol.',
    bestForEn: 'Retail sale flyers, gadget promo posters & punchy social ad creatives.',
  },
  'minimal-warm-studio-product-photography': {
    outputId: '1 foto produk minimalis di studio dinding krem hangat dengan bayangan sinar matahari sore panjang & artistik.',
    outputEn: '1 clean minimalist studio shot against textured warm beige wall bathed in crisp afternoon shadows.',
    bestForId: 'Katalog brand estetik/skandinavia, botol minum, lilin aromaterapi & skincare.',
    bestForEn: 'Aesthetic lifestyle catalogs, candles, tumblers & calm minimalist brands.',
  },

  // ── Food & Drink (11 tools) ──
  'food-identity-preservation-ad': {
    outputId: '1 foto iklan kuliner beraksi dinamis (kuah/mie terangkat rapi dari mangkuk) sambil mengunci tampilan asli makanan.',
    outputEn: '1 dynamic appetizing food action shot preserving exact original dish textures and toppings.',
    bestForId: 'Menu andalan GoFood/GrabFood/ShopeeFood, poster warung modern & banner promo.',
    bestForEn: 'Food-delivery hero listings, restaurant menus & vibrant culinary promo posters.',
  },
  'taco-commercial-recomposition': {
    outputId: '1 foto komersial hidangan Anda dengan sudut kamera lebih menggugah selera tanpa mengubah porsi atau isian aslinya.',
    outputEn: '1 upgraded commercial food angle highlighting appetizing fillings while keeping dish identity intact.',
    bestForId: 'Upgrade foto menu HP biasa menjadi setara pemotretan studio restoran.',
    bestForEn: 'Turning casual phone food photos into studio-grade restaurant menu shots.',
  },
  'chocolate-bar-hero-advertisement': {
    outputId: '1 foto makro ultra-menggoda: cokelat patah dengan lelehan mengkilap, detail kakao & pecahan remah di sekitar produk.',
    outputEn: '1 indulgent commercial macro of a snapped chocolate bar oozing glossy cocoa texture & crumbs.',
    bestForId: 'Iklan snack cokelat/kue/dessert manis & thumbnail konten review makanan.',
    bestForEn: 'Chocolate, bakery & dessert advertisements that trigger instant cravings.',
  },
  'food-photo-to-poster-generator': {
    outputId: '1 poster kuliner vertikal (2:3) yang memadukan foto makanan asli ke dalam desain promosi siap pasang teks.',
    outputEn: '1 vertical (2:3) commercial restaurant poster seamlessly blending your food photo into layout.',
    bestForId: 'Poster cetak depan kafe/outlet, IG Story menu baru & flyer promo diskon.',
    bestForEn: 'Cafe window posters, IG Story food promos & printable menu specials.',
  },
  'indonesian-food-explainer-infographic': {
    outputId: '1 infografis kuliner Nusantara hiper-realistis: mangkuk hangat di bawah + bahan-bahan melayang terpisah rapi di atasnya.',
    outputEn: '1 hyper-realistic Indonesian dish infographic showing a steaming bowl with levitating ingredients.',
    bestForId: 'Konten edukasi kuliner lokal, cerita asal bumbu & menu visual restoran Indonesia.',
    bestForEn: 'Indonesian food storytelling posts, recipe highlights & restaurant explainers.',
  },
  'cinematic-food-advertising': {
    outputId: '1 foto iklan makanan sinematik vertikal (2:3) dengan pencahayaan dramatis, uap halus & ketajaman mikro 8K.',
    outputEn: '1 vertical (2:3) cinematic culinary ad with dramatic rim light, subtle steam & crisp macro detail.',
    bestForId: 'Banner iklan restoran premium, kampanye menu musiman & portofolio food stylist.',
    bestForEn: 'Upscale dining promos, seasonal menu launches & food photography showcases.',
  },
  'technical-food-infographic': {
    outputId: '1 gambar unik memadukan foto makanan nyata dengan garis panah & keterangan teknis tinta hitam di atasnya.',
    outputEn: '1 creative food breakdown blending real dish photography with black-ink technical callouts.',
    bestForId: 'Konten edukasi gizi/komposisi menu, bedah lapisan burger/kue & carousel IG.',
    bestForEn: 'Menu layer breakdowns, nutrition/ingredient guides & educational food reels.',
  },
  'hyper-realistic-commercial-food-photography': {
    outputId: '1 foto makanan komersial vertikal (3:4) super tajam dengan pencahayaan menggugah untuk hidangan kaki lima maupun resto.',
    outputEn: '1 crisp 3:4 hyper-realistic commercial food shot making street food or dine-in plates pop.',
    bestForId: 'Daftar menu aplikasi pesan-antar makanan & foto unggulan UMKM kuliner.',
    bestForEn: 'Delivery-app menu thumbnails & high-converting SME culinary listings.',
  },
  'pizza-cheese-pull-macro': {
    outputId: '1 foto makro jarak dekat potongan pizza/keju terangkat dengan tarikan lelehan keju memanjang & pinggiran renyah.',
    outputEn: '1 mouth-watering macro close-up of a lifted pizza slice with silky stretchy melted cheese pulls.',
    bestForId: 'Promosi pizza/kuliner keju lumer & thumbnail video mukbang/review makanan.',
    bestForEn: 'Pizzeria/melted-cheese promos & high-CTR food review thumbnails.',
  },
  'iced-tea-donut-flat-lay': {
    outputId: '1 foto meja kayu pedesaan hangat (top-down): es teh lemon, donat manis, buku vintage & pencahayaan jendela alami.',
    outputEn: '1 cozy rustic tabletop flat lay with lemon iced tea, glazed donut & soft morning daylight.',
    bestForId: 'Konten pagi kafe/bakery, promo paket sarapan & suasana santai lifestyle.',
    bestForEn: 'Bakery/cafe morning promos, breakfast bundles & cozy lifestyle Instagram feeds.',
  },
  'minimalist-recipe-infographic': {
    outputId: '1 infografis resep masakan bergaya buku masak Skandinavia minimalis (foto bahan + langkah rapi berlatar lembut).',
    outputEn: '1 Scandinavian cookbook-style minimalist recipe infographic with tidy ingredients & calm layout.',
    bestForId: 'Konten resep simpan/save tinggi di Pinterest & Instagram maupun kartu resep.',
    bestForEn: 'High-save Instagram/Pinterest recipe cards & printable home-cook guides.',
  },
  'weekly-meal-prep-visual-planner': {
    outputId: '1 poster jadwal menu meal-prep mingguan dengan kotak bekal sehat rapi, bahan berwarna segar & panel kalori/makro.',
    outputEn: '1 bright pastel weekly meal-prep planner poster featuring organized containers & macro callouts.',
    bestForId: 'Bisnis katering diet sehat, konten fitness/nutrisi & panduan makan mingguan.',
    bestForEn: 'Healthy catering ads, fitness/nutrition coaching & weekly meal-plan posts.',
  },
  'step-by-step-recipe-visual': {
    outputId: '1 infografis langkah memasak dari atas (top-down) berlatar putih bersih lengkap dengan foto takaran tiap bahan.',
    outputEn: '1 top-down step-by-step recipe visual on pure white showing clearly measured ingredients.',
    bestForId: 'Tutorial masak cepat, buku resep digital & konten kulinaris edukatif.',
    bestForEn: 'Quick cooking tutorials, digital recipe books & educational kitchen posts.',
  },

  // ── Poster Design (11 tools) ──
  'personal-high-fashion-poster': {
    outputId: '1 poster high-fashion surealis menempatkan diri Anda di dalam instalasi ruang geometris 3D modern berkelas majalah.',
    outputEn: '1 hyper-realistic high-fashion poster placing your exact identity inside a surreal 3D geometric set.',
    bestForId: 'Poster portofolio personal berani, konten lookbook unik & seni visual profil.',
    bestForEn: 'Bold personal editorial posters, artistic lookbooks & standout profile art.',
  },
  'oversized-product-fashion-poster': {
    outputId: '1 poster fashion ceria dengan properti produk berukuran raksasa berlatar minimalis terang ala iklan editorial global.',
    outputEn: '1 playful high-key fashion poster featuring your product scaled up as a giant hero prop.',
    bestForId: 'Kampanye brand fashion/kosmetik kreatif & poster viral yang langsung curi perhatian.',
    bestForEn: 'Playful beauty/fashion billboards & scroll-stopping creative launch ads.',
  },
  'model-reference-fashion-campaign': {
    outputId: '1 foto iklan fashion bersih dengan model duduk percaya diri di atas kubus matte putih menatap langsung ke kamera.',
    outputEn: '1 studio fashion campaign starring your reference model seated calmly on a white matte cube.',
    bestForId: 'Katalog menswear/womenswear minimalis, banner web toko baju & brand lokal.',
    bestForEn: 'Minimalist apparel banners, web store lookbooks & studio fashion ads.',
  },
  'vehicle-reference-social-poster': {
    outputId: '1 poster otomotif vertikal (4:5) ketajaman cetak 8K menempatkan mobil/motor referensi Anda pada komposisi poster dinamis.',
    outputEn: '1 ultra-sharp 4:5 vertical automotive poster integrating your vehicle cleanly into studio framing.',
    bestForId: 'Postingan komunitas otomotif, promo showroom/dealer & poster modif kendaraan.',
    bestForEn: 'Automotive community showcases, dealership promos & custom-build posters.',
  },
  'character-and-background-composite': {
    outputId: '1 gambar gabungan realistis menempatkan foto karakter/orang (Foto 1) menyatu alami di atas foto latar lokasi (Foto 2).',
    outputEn: '1 seamless composite placing your uploaded character naturally onto your uploaded background scene.',
    bestForId: 'Pindah lokasi pemotretan tanpa ke studio, bikin thumbnail kolase & poster film.',
    bestForEn: 'Studio-free location swaps, YouTube thumbnails & custom scene composites.',
  },
  'sports-tribute-double-exposure-poster': {
    outputId: '1 poster tribut olahraga berkonsep "double exposure photo-grid" dengan perpaduan potret atlet & tekstur grafis modern.',
    outputEn: '1 mixed-media sports tribute poster combining a hero silhouette with dynamic dual-exposure photo grids.',
    bestForId: 'Poster pemain bola/basket/esports favorit, merchandise komunitas & pengumuman match.',
    bestForEn: 'Sports/esports player tribute posters, fan merch & match-day announcements.',
  },
  'youth-brand-digital-collage': {
    outputId: '1 poster kolase digital anak muda penuh warna, guntingan majalah & elemen grafis street-culture energik untuk IG.',
    outputEn: '1 vibrant mixed-media digital collage poster tailored for energetic youth Instagram campaigns.',
    bestForId: 'Promosi brand clothing/musik/event kampus & visual iklan target Gen-Z.',
    bestForEn: 'Youth streetwear drops, campus festivals & bold Gen-Z social media ads.',
  },
  'fragmented-paper-portrait-poster': {
    outputId: '1 poster potret minimalis penuh warna di mana wajah subjek disusun ulang secara artistik dari potongan kertas kotak besar.',
    outputEn: '1 minimalist colorful portrait poster reconstructing the face from bold square-cut paper fragments.',
    bestForId: 'Poster pameran seni, sampul podcast/musik indie & kado ilustrasi modern.',
    bestForEn: 'Art exhibition posters, indie album/podcast covers & modern portrait prints.',
  },
  'fashion-social-editorial-poster': {
    outputId: '1 poster editorial fashion berbingkai putih gaya feed Instagram lengkap dengan ruang margin tipografi bersih.',
    outputEn: '1 upper-body photorealistic fashion editorial framed inside a clean white Instagram-style border.',
    bestForId: 'Template iklan fashion Instagram, pengumuman koleksi baru & kolaborasi influencer.',
    bestForEn: 'Instagram fashion ad frames, new collection drops & creator collabs.',
  },
  'futuristic-civilization-worldbuilding': {
    outputId: '1 lembar desain konsep dunia peradaban gurun futuristik tenaga surya (arsitektur, karakter, kendaraan & peta seragam).',
    outputEn: '1 cohesive sci-fi desert civilization worldbuilding concept set (architecture, attire, vehicles & map).',
    bestForId: 'Concept art film/game sci-fi, inspirasi cerita fiksi & pitch visual kreatif.',
    bestForEn: 'Sci-fi film/game concept art, worldbuilding pitches & creative storytelling.',
  },
  'geometric-high-end-advertisement': {
    outputId: '1 poster iklan grafis ultra-rapi di kanvas putih bersih dengan kotak membulat simetris berisi visual hero penuh di tengah.',
    outputEn: '1 clean Swiss-grid ad layout featuring a symmetrical rounded square filled with hero imagery on pure white.',
    bestForId: 'Poster iklan minimalis brand teknologi/skincare & visual presentasi elegan.',
    bestForEn: 'Swiss-minimalist tech/beauty ads & refined digital billboard layouts.',
  },

  // ── UI & Graphic (9 tools) ──
  'product-reference-9-panel-storyboard': {
    outputId: '1 grid storyboard 3×3 (9 panel dalam rasio 4:5) menampilkan satu produk yang sama konsisten di 9 adegan kampanye.',
    outputEn: '1 structured 3×3 (4:5) 9-panel campaign storyboard locking product branding across every tile.',
    bestForId: 'Storytelling iklan produk siap potong jadi video/carousel & brief produksi tim.',
    bestForEn: '9-beat video ad planning, multi-panel carousels & commercial creative briefs.',
  },
  'typographic-portrait-from-user-photo': {
    outputId: '1 karya seni potret tampak samping (profil kiri) yang seluruh wajah, rambut & bayangannya terbentuk murni dari susunan huruf.',
    outputEn: '1 striking left-profile typographic portrait constructed entirely out of sculpted typography lines.',
    bestForId: 'Poster kutipan tokoh, seni tipografi unik, kaos distro & sampul buku biografi.',
    bestForEn: 'Quote posters, typographic t-shirt graphics & biography cover art.',
  },
  'logo-to-soap-sculpture-generator': {
    outputId: '1 foto makro kreatif logo Anda berbentuk busa/gelembung sabun putih nyata di atas keramik basah sesuai warna brand.',
    outputEn: '1 tactile sculpture of your uploaded logo made entirely from realistic white soap foam on wet tiles.',
    bestForId: 'Iklan produk sabun/pembersih/skincare & kampanye visual brand yang segar.',
    bestForEn: 'Soap, body-wash, laundry & fresh-clean branding campaigns.',
  },
  'isometric-technical-infographic': {
    outputId: '1 infografis teknis isometrik 45° memadukan foto 3D objek/gadget tajam dengan garis anotasi tinta hitam & label komponen.',
    outputEn: '1 45-degree isometric technical breakdown combining photoreal render with black-ink callouts.',
    bestForId: 'Penjelasan fitur hardware/gadget, presentasi produk teknologi & manual visual.',
    bestForEn: 'Tech hardware feature breakdowns, gadget launches & product specs.',
  },
  '3d-kinetic-brand-typography': {
    outputId: '1 tipografi 3D CGI bergaya streetwear Y2K yang mengkilap, bervolume kinetik & menonjolkan nama brand beserta warnanya.',
    outputEn: '1 sculpted Y2K/streetwear-inspired 3D CGI kinetic logo lettering tailored to your brand palette.',
    bestForId: 'Judul poster konser/brand streetwear, intro thumbnail & stiker logo modern.',
    bestForEn: 'Streetwear header typography, event titles & kinetic 3D brand lockups.',
  },
  'glassmorphism-ui-mockup-generator': {
    outputId: '1 desain mockup antarmuka aplikasi/web bergaya kaca buram modern (glassmorphism), bayangan lembut & warna pastel rapi.',
    outputEn: '1 modern glassmorphic app/web UI mockup with frosted glass layers, soft shadows & clean hierarchy.',
    bestForId: 'Presentasi desain aplikasi SaaS, landing page portofolio UI/UX & dribbble showcase.',
    bestForEn: 'SaaS UI pitch decks, app concept previews & portfolio showcases.',
  },
  'object-meets-hand-drawn-doodle-ad': {
    outputId: '1 iklan minimalis berlatar putih polos di mana foto benda nyata berinteraksi lucu dengan ilustrasi coretan tinta hitam.',
    outputEn: '1 playful white-backdrop ad blending a real object photograph with loose black-ink doodle art.',
    bestForId: 'Iklan kreatif produk sehari-hari (kopi, earphone, alat tulis) & konten IG ringan.',
    bestForEn: 'Witty everyday-product social ads, notebook promos & playful engagement posts.',
  },
  'typographic-object-silhouette': {
    outputId: '1 ilustrasi grafis siluet objek yang seluruh bentuknya tersusun rapi oleh huruf slogan brand yang melengkung mengikuti kontur.',
    outputEn: '1 bold typographic silhouette artwork where custom slogan lettering forms the exact object shape.',
    bestForId: 'Desain merchandise kaos/totebag, poster slogan kopi/olahraga & stiker brand.',
    bestForEn: 'Apparel merch graphics, slogan posters & clever brand silhouette decals.',
  },
};
