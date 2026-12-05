export interface AiImageToolInputAssist {
  placeholderId: string;
  placeholderEn: string;
  inputGuideId: string;
  inputGuideEn: string;
  descOverrideId?: string;
  descOverrideEn?: string;
}

export const AI_IMAGE_TOOL_INPUT_ASSIST: Record<string, AiImageToolInputAssist> = {
  // ── 1. Photography (16 tools) ──
  'cinematic-selfie-identity-lock': {
    inputGuideId: 'Opsional — tambahkan pakaian, lokasi, ekspresi, atau waktu pencahayaan',
    inputGuideEn: 'Optional — add outfit, location, expression, or lighting mood',
    placeholderId:
      'Contoh: Pertahankan wajah asli, kenakan jaket kulit hitam di rooftop gedung saat golden hour sore, ekspresi tenang menatap kamera, tone warna film 35mm hangat...',
    placeholderEn:
      'Example: Keep exact facial identity, wearing a matte black leather jacket on a city rooftop at golden hour, calm confident gaze, warm 35mm film grain...',
  },
  'face-preserved-fashion-editorial': {
    inputGuideId: 'Opsional — tambahkan gaya busana editorial, latar lokasi, atau palet warna',
    inputGuideEn: 'Optional — add editorial outfit, setting, or color palette',
    placeholderId:
      'Contoh: Mengenakan blazer linen krem oversized & kemeja putih, berdiri di teras batu berjemur matahari pagi dengan bayangan dedaunan lembut, nuansa quiet luxury...',
    placeholderEn:
      'Example: Wearing an oversized cream linen blazer over a crisp white shirt on a sunlit limestone terrace with dappled leaf shadows, quiet luxury mood...',
  },
  'black-white-fashion-portrait': {
    inputGuideId: 'Opsional — atur busana, arah cahaya studio, atau kontras monokrom',
    inputGuideEn: 'Optional — specify garment, studio key light, or monochrome contrast',
    placeholderId:
      'Contoh: Mengenakan turtleneck rajut hitam, pencahayaan Rembrandt kontras tinggi dari samping kiri, tekstur kulit alami tajam, latar studio abu-abu gelap...',
    placeholderEn:
      'Example: Wearing a black ribbed turtleneck, dramatic side Rembrandt studio lighting, crisp natural skin texture, dark charcoal backdrop...',
  },
  'night-station-streetwear-portrait': {
    inputGuideId: 'Opsional — sesuaikan outfit streetwear, aksesori, atau suasana stasiun malam',
    inputGuideEn: 'Optional — customize streetwear outfit, accessories, or night platform mood',
    placeholderId:
      'Contoh: Mengenakan varsity jacket navy & headphone silver di leher, berdiri di peron stasiun MRT malam dengan pantulan lampu neon biru-amber pada lantai basah...',
    placeholderEn:
      'Example: Wearing a navy varsity jacket with silver headphones around the neck on a wet night subway platform with blue-amber neon reflections...',
  },
  'smartphone-surreal-portrait-composite': {
    inputGuideId: 'Opsional — tentukan aksi subjek saat keluar dari layar HP & properti meja',
    inputGuideEn: 'Optional — describe the screen-breakout action and tabletop props',
    placeholderId:
      'Contoh: Subjek condong keluar dari layar iPhone sambil menyodorkan secangkir es kopi ke arah kamera, di atas meja kayu kafe dengan kacamata hitam di samping HP...',
    placeholderEn:
      'Example: Subject leaning out of the smartphone screen handing an iced latte toward the viewer, set on a warm wooden café table...',
  },
  'vintage-character-fashion-editorial': {
    inputGuideId: 'Opsional — pilih era retro (70s/80s/90s), busana, dan tone warna analog',
    inputGuideEn: 'Optional — pick retro era (70s/80s/90s), outfit, and analog film tone',
    placeholderId:
      'Contoh: Gaya majalah fashion era 1990-an, mengenakan trench coat cokelat tua & syal sutra, tone warna Kodak Portra hangat dengan grain halus...',
    placeholderEn:
      'Example: 1990s vintage magazine aesthetic, wearing a dark brown trench coat and silk scarf, warm Kodak Portra film grain...',
  },
  'motion-blur-silhouette-photography': {
    descOverrideId:
      'Ubah foto subjek Anda menjadi potret panning slow-shutter dramatis dengan efek jejak gerak artistik.',
    descOverrideEn:
      'Transform your uploaded subject photo into a dramatic slow-shutter panning silhouette with glowing atmosphere.',
    inputGuideId: 'Opsional — atur warna cahaya latar, arah gerak, dan atmosfer',
    inputGuideEn: 'Optional — customize background glow color, motion direction, and atmosphere',
    placeholderId:
      'Contoh: Subjek berjalan cepat menyamping memakai long coat gelap, latar gradasi merah crimson & amber berpendar, efek slow-shutter 1/8 detik bergaya Wong Kar-wai...',
    placeholderEn:
      'Example: Subject striding sideways in a flowing dark coat, glowing crimson-and-amber backlit haze, 1/8s slow-shutter motion trail...',
  },
  'transparent-floor-perspective-shot': {
    descOverrideId:
      'Tempatkan subjek dari foto referensi dilihat dari bawah lantai kaca transparan berlatar langit biru.',
    descOverrideEn:
      'Place your uploaded subject above a transparent glass floor captured from a striking upward angle.',
    inputGuideId: 'Opsional — jelaskan alas kaki/outfit bawah dan suasana langit di atas',
    inputGuideEn: 'Optional — specify footwear, outfit details, and sky backdrop',
    placeholderId:
      'Contoh: Subjek melangkah percaya diri mengenakan sneakers putih tebal & celana kargo beige, langit biru cerah berawan tipis di latar atas...',
    placeholderEn:
      'Example: Subject stepping forward wearing chunky white sneakers and beige cargo pants, crisp blue sky with soft clouds overhead...',
  },
  '9-panel-consistent-photoshoot': {
    descOverrideId:
      'Buat grid kontak 3×3 (9 pose pemotretan) dengan identitas wajah dan outfit foto referensi tetap konsisten.',
    descOverrideEn:
      'Generate a 3×3 photoshoot contact sheet keeping your uploaded subject’s face and styling consistent.',
    inputGuideId: 'Opsional — tentukan tema busana, warna studio, dan variasi 9 pose',
    inputGuideEn: 'Optional — define outfit theme, studio backdrop color, and pose variations',
    placeholderId:
      'Contoh: Pertahankan wajah asli, kenakan setelan blazer abu-abu modern, latar studio putih bersih, 9 variasi pose editorial (close-up senyum tipis, menoleh samping, duduk santai)...',
    placeholderEn:
      'Example: Preserve exact face, wearing a tailored grey suit against a clean white cyclorama, 9 varied editorial poses and angles...',
  },
  'gen-z-photo-collage-generator': {
    descOverrideId:
      'Ubah foto subjek menjadi kolase 9 panel bergaya flash kamera digital kasual ala Gen-Z.',
    descOverrideEn:
      'Turn your uploaded subject into a cohesive 9-panel direct-flash Gen-Z lifestyle collage.',
    inputGuideId: 'Opsional — tentukan lokasi nongkrong/pesta, outfit, dan properti kasual',
    inputGuideEn: 'Optional — describe hangout setting, casual outfit, and party props',
    placeholderId:
      'Contoh: Mengenakan hoodie streetwear hitam & kacamata bingkai tebal di ruang tamu retro malam hari, flash kamera saku langsung, memegang kamera analog & potongan pizza...',
    placeholderEn:
      'Example: Wearing an oversized black streetwear hoodie and thick-frame glasses at a retro apartment hangout, direct point-and-shoot flash, holding a vintage camera...',
  },
  'fashion-magazine-portrait': {
    descOverrideId:
      'Ubah foto wajah model menjadi pemotretan sampul majalah high-fashion dengan komposisi sinematik.',
    descOverrideEn:
      'Transform your uploaded model photo into a high-fashion magazine pictorial with editorial depth.',
    inputGuideId: 'Opsional — tambahkan gaya busana haute couture dan latar lokasi pemotretan',
    inputGuideEn: 'Optional — add high-fashion wardrobe and outdoor/studio setting',
    placeholderId:
      'Contoh: Mengenakan coat wol krem berkerah tinggi, berdiri tenang di tengah keramaian jalan kota yang tampak motion-blur lembut, cahaya sore keemasan...',
    placeholderEn:
      'Example: Wearing a structured cream wool coat standing still amid softly motion-blurred city pedestrians, warm late-afternoon light...',
  },
  'monochrome-studio-headshot': {
    descOverrideId:
      'Ubah foto selfie/wajah menjadi potret headshot studio hitam-putih tajam sekelas profil eksekutif.',
    descOverrideEn:
      'Turn an uploaded face photo into an ultra-sharp black-and-white studio headshot.',
    inputGuideId: 'Opsional — tentukan pakaian kerah (jas/kemeja/kaos) dan ekspresi wajah',
    inputGuideEn: 'Optional — specify collar style (suit/shirt/turtleneck) and expression',
    placeholderId:
      'Contoh: Mengenakan jas hitam formal tanpa dasi, ekspresi percaya diri sedikit tersenyum, pencahayaan studio lembut dengan detail kulit natural...',
    placeholderEn:
      'Example: Wearing a tailored dark suit with open collar, calm confident slight smile, refined studio key light with natural skin detail...',
  },
  'minimalist-tailored-editorial-portrait': {
    descOverrideId:
      'Hasilkan potret close-up studio minimalis berbusana tailored rapi menggunakan foto wajah referensi.',
    descOverrideEn:
      'Create a minimalist close-up tailored fashion portrait preserving your uploaded face.',
    inputGuideId: 'Opsional — tentukan potongan jas/busana minimalis dan warna latar netral',
    inputGuideEn: 'Optional — specify tailored garment cut and neutral backdrop tone',
    placeholderId:
      'Contoh: Mengenakan blazer hitam potongan tegas & anting perak minimalis, latar beige hangat polos, pencahayaan softbox natural tanpa retouch berlebihan...',
    placeholderEn:
      'Example: Wearing a sharp black tailored blazer with minimal silver jewelry, warm stone-beige studio backdrop, soft diffused natural light...',
  },
  'multi-expression-portrait-grid': {
    descOverrideId:
      'Buat grid potret berbagai ekspresi wajah yang konsisten dari satu foto wajah referensi Anda.',
    descOverrideEn:
      'Generate a clean multi-expression portrait grid preserving the exact face from your photo.',
    inputGuideId: 'Opsional — sebutkan daftar ekspresi yang diinginkan di tiap panel grid',
    inputGuideEn: 'Optional — list the facial expressions to display across the grid panels',
    placeholderId:
      'Contoh: Grid 2×2 latar putih bersih dengan kaos putih polos, tampilkan 4 ekspresi: senyum hangat, tertawa lepas, penasaran mengangkat alis, dan fokus serius...',
    placeholderEn:
      'Example: Clean 2×2 grid in a plain white tee, showcasing 4 expressions: warm smile, candid laugh, curious raised eyebrow, and calm focus...',
  },
  'extreme-wide-angle-portrait': {
    descOverrideId:
      'Ubah foto subjek menjadi potret lensa ultra-wide 14mm sudut rendah yang ekspresif dan dinamis.',
    descOverrideEn:
      'Transform your uploaded person into an expressive low-angle ultra-wide lens portrait.',
    inputGuideId: 'Opsional — jelaskan pose tangan ke kamera, outfit, dan latar langit/jalanan',
    inputGuideEn: 'Optional — describe foreground hand pose, outfit, and outdoor backdrop',
    placeholderId:
      'Contoh: Subjek mengenakan jaket denim oversized & sepatu boots, membungkuk keren menjulurkan satu tangan ke arah lensa 14mm dengan latar lapangan basket & langit cerah...',
    placeholderEn:
      'Example: Subject in oversized denim jacket reaching one hand toward a 14mm low-angle lens against an outdoor court and bright blue sky...',
  },
  'rainy-window-cinematic-photography': {
    descOverrideId:
      'Tempatkan subjek foto referensi duduk di balik jendela kafe malam yang basah oleh rintik hujan.',
    descOverrideEn:
      'Place your uploaded person inside a cozy night café seen through a rain-streaked window.',
    inputGuideId: 'Opsional — tambahkan pakaian hangat, minuman di meja, dan nuansa lampu kota',
    inputGuideEn: 'Optional — add cozy wardrobe, café drink on table, and bokeh city lights',
    placeholderId:
      'Contoh: Mengenakan sweater rajut cokelat hangat sambil memegang cangkir kopi panas di dekat jendela berembun, bokeh lampu jalanan oranye-biru di pantulan kaca hujan...',
    placeholderEn:
      'Example: Wearing a warm brown knit sweater holding a ceramic coffee mug by the rain-streaked glass, amber and blue street-light bokeh reflecting on droplets...',
  },

  // ── 2. Illustration & 3D (16 tools) ──
  'industrial-packaging-reference-sheet': {
    inputGuideId: 'Opsional — tulis jenis kemasan, material permukaan, dan warna aksen teknis',
    inputGuideEn: 'Optional — specify package type, surface material, and callout details',
    placeholderId:
      'Contoh: Kemasan botol parfum kaca silinder matte putih dengan tutup kayu oak magnetik, tampilkan tampak 3D utama serta diagram struktur depan & samping...',
    placeholderEn:
      'Example: Cylindrical matte-white glass perfume bottle with magnetic oak cap, showing hero 3D render plus front and side orthographic callouts...',
  },
  '3d-character-caricature': {
    inputGuideId: 'Opsional — tambahkan ciri khas ekspresi, gaya rambut, atau pakaian karikatur',
    inputGuideEn: 'Optional — highlight expression traits, hairstyle, or outfit styling',
    placeholderId:
      'Contoh: Tonjolkan senyum lebar ramah & kacamata bulat dari foto, kenakan kemeja flanel kotak-kotak biru, latar studio abu-abu lembut pencahayaan rim hangat...',
    placeholderEn:
      'Example: Emphasize the friendly wide grin and round glasses from the photo, dressed in a blue plaid flannel shirt, soft studio rim lighting...',
  },
  '3d-character-sticker-generator': {
    inputGuideId: 'Opsional — sebutkan 9 emosi/reaksi chat yang ingin ditampilkan pada set stiker',
    inputGuideEn: 'Optional — specify the 9 chat emotions/reactions for the 3×3 sticker pack',
    placeholderId:
      'Contoh: Pertahankan gaya rambut & pakaian foto, buat 9 ekspresi stiker WA: jempol mantap, tertawa ngakak, kaget, mikir keras, semangat api, mengantuk, hati, sedih, hormat...',
    placeholderEn:
      'Example: Keep hairstyle and outfit, 9 chat sticker reactions: thumbs up, laughing tears, shocked, deep thinking, hyped fire, sleepy, heart hands, pouting, salute...',
  },
  'palm-sized-chibi-character': {
    inputGuideId: 'Opsional — atur pakaian mini chibi dan ekspresi saat duduk di telapak tangan',
    inputGuideEn: 'Optional — customize mini chibi outfit and expression on the palm',
    placeholderId:
      'Contoh: Karakter chibi memakai jaket hoodie kuning pastel sesuai foto, duduk menggemaskan di telapak tangan dengan pipi chubby dan mata berbinar...',
    placeholderEn:
      'Example: Mini chibi wearing the pastel yellow hoodie from the photo, sitting adorably on an open palm with rosy cheeks and sparkling eyes...',
  },
  'photo-to-3d-character-transfer': {
    inputGuideId: 'Opsional — atur nuansa pencahayaan animasi 3D dan detail tekstur pakaian',
    inputGuideEn: 'Optional — refine 3D animation lighting mood and fabric detail',
    placeholderId:
      'Contoh: Pertahankan pose dan komposisi foto asli 100%, ubah ke gaya render animasi 3D sinematik halus dengan pencahayaan sore hangat dan tekstur kain lembut...',
    placeholderEn:
      'Example: Keep exact pose and composition from the photo, stylize into polished 3D feature-animation render with warm golden rim lighting...',
  },
  'frosted-glass-product-packaging': {
    inputGuideId: 'Opsional — tentukan warna kaca buram (frosted) dan suasana pencahayaan studio',
    inputGuideEn: 'Optional — specify frosted glass tint and studio lighting mood',
    placeholderId:
      'Contoh: Ubah kemasan menjadi kaca buram es semi-transparan bernuansa hijau sage lembut, embun dingin halus di permukaan, pencahayaan backlight studio bersih...',
    placeholderEn:
      'Example: Render the package in translucent sage-tinted frosted glass with delicate condensation beads and crisp backlit studio reflections...',
  },
  '3d-country-travel-guide': {
    descOverrideId:
      'Buat poster infografis peta 3D timbul lengkap ikon landmark & kuliner (bisa unggah foto landmark/peta opsional).',
    descOverrideEn:
      'Create a raised 3D terrain travel-guide map poster with landmarks & cuisine (optional reference photo).',
    inputGuideId: 'Disarankan isi Nama Negara/Pulau, Landmark Ikonik & Kuliner Khas (Wajib jika tanpa foto)',
    inputGuideEn: 'Specify Country/Island Name, Landmarks & Local Dishes (Required if no photo uploaded)',
    placeholderId:
      'Contoh: Negara: INDONESIA (Pulau Bali) — tampilkan miniatur 3D Pura Ulun Danu Beratan, sawah terasering Ubud, tebing Nusa Penida, kuliner Babi Guling & Es Kelapa, judul atas "BALI TRAVEL GUIDE"...',
    placeholderEn:
      'Example: Destination: JAPAN — raised 3D island terrain featuring Mount Fuji, Fushimi Inari torii gates, Tokyo Tower, Shinkansen train, ramen & sushi miniatures, title "JAPAN"...',
  },
  'minimalist-black-white-illustration': {
    descOverrideId:
      'Ubah foto subjek atau aktivitas Anda menjadi ilustrasi garis hitam-putih minimalis bergaya editorial.',
    descOverrideEn:
      'Convert your uploaded subject photo into a clean Notion-style black-and-white editorial illustration.',
    inputGuideId: 'Opsional — jelaskan aksi/aktivitas subjek dan properti sederhana yang dipegang',
    inputGuideEn: 'Optional — describe the action/activity and simple props held by the subject',
    placeholderId:
      'Contoh: Ilustrasikan subjek dari foto sedang duduk bekerja fokus dengan laptop & secangkir kopi, garis tinta hitam bersih di atas latar putih polos tanpa gradasi...',
    placeholderEn:
      'Example: Illustrate the uploaded person working calmly at a desk with a laptop and coffee mug, crisp black ink lines on pure white background...',
  },
  'fictional-world-3d-map-generator': {
    descOverrideId:
      'Buat peta infografis dunia fiksi/game 3D timbul dari sketsa peta opsional atau deskripsi dunia Anda.',
    descOverrideEn:
      'Build a raised 3D world-map infographic from an optional map sketch/moodboard or world description.',
    inputGuideId: 'Disarankan isi Nama Dunia/Game/Cerita & Wilayah Utama (Wajib jika tanpa foto)',
    inputGuideEn: 'Specify World/Universe Name & Key Regions (Required if no photo uploaded)',
    placeholderId:
      'Contoh: Dunia fantasi "NUSANTARA CHRONICLES" — wilayah Utara: Pegunungan Berapi Naga, Tengah: Kerajaan Candi Emas terapung, Selatan: Pelabuhan Kapal Layar Kuno, judul atas "NUSANTARA"...',
    placeholderEn:
      'Example: Fictional world "AETHERIA" — Northern Frost Citadel, Central Floating Crystal Isles, Southern Clockwork Harbor, clean title header "AETHERIA"...',
  },
  'giant-fountain-pen-fantasy-artwork': {
    descOverrideId:
      'Karya surealis pena tinta raksasa yang melahirkan dunia/subjek imajinatif dari foto referensi opsional atau teks.',
    descOverrideEn:
      'Surreal giant fountain-pen artwork where a miniature world emerges from flowing ink (optional reference photo).',
    inputGuideId: 'Disarankan isi adegan/bangunan yang muncul dari aliran tinta (Wajib jika tanpa foto)',
    inputGuideEn: 'Describe the miniature scene emerging from the ink stream (Required if no photo uploaded)',
    placeholderId:
      'Contoh: Dari ujung pena emas raksasa mengalir tinta biru malam yang berubah menjadi miniatur Candi Borobudur berkabut pagi, perahu sungai bercahaya, dan burung bangau terbang...',
    placeholderEn:
      'Example: Midnight-blue ink flowing from the giant brass nib transforms into a glowing miniature Venice canal with gondolas, arched bridges, and warm lanterns...',
  },
  '3d-plush-character-generator': {
    descOverrideId:
      'Ubah foto orang, karakter, atau hewan peliharaan Anda menjadi boneka plush 3D bertekstur kain jahit lembut.',
    descOverrideEn:
      'Turn your uploaded person, character, or pet photo into a detailed soft-fabric 3D plush toy.',
    inputGuideId: 'Opsional — tambahkan detail pakaian boneka, jahitan benang, atau warna latar',
    inputGuideEn: 'Optional — add plush outfit details, visible stitching, or studio background color',
    placeholderId:
      'Contoh: Ubah subjek foto menjadi boneka plush beludru lembut dengan mata kancing mengilap, jahitan tepi rapi, mengenakan sweater rajut mini, latar krem hangat...',
    placeholderEn:
      'Example: Turn the uploaded subject into a soft fleece plush doll with glossy button-like eyes, neat seam stitching, mini knit sweater, warm cream studio backdrop...',
  },
  'anthropomorphic-streetwear-pet': {
    descOverrideId:
      'Ubah foto hewan peliharaan Anda menjadi karakter 3D berdiri keren lengkap dengan busana streetwear modern.',
    descOverrideEn:
      'Transform your uploaded pet photo into a full-body 3D anthropomorphic streetwear character.',
    inputGuideId: 'Opsional — pilih gaya hoodie/jaket, sneakers, dan aksesori streetwear hewan Anda',
    inputGuideEn: 'Optional — pick hoodie/jacket color, chunky sneakers, and streetwear accessories',
    placeholderId:
      'Contoh: Pertahankan warna bulu & corak wajah kucing/anjing di foto, pakaikan hoodie oversized hijau sage, celana kargo hitam, sneakers putih-oranye, dan kacamata hitam reflektif...',
    placeholderEn:
      'Example: Preserve the pet’s exact coat markings and breed features, wearing an oversized sage hoodie, black cargo pants, chunky sneakers, and reflective sunglasses...',
  },
  'notebook-breakout-3d-illusion': {
    descOverrideId:
      'Buat ilusi 3D kreatif di mana subjek dari foto Anda tampak keluar hidup dari lembaran buku catatan.',
    descOverrideEn:
      'Create a playful 3D illusion where your uploaded subject steps out of a spiral notebook page.',
    inputGuideId: 'Opsional — tambahkan tulisan judul tangan di atas buku & aksi keluar halaman',
    inputGuideEn: 'Optional — add handwritten header text on the notebook page and breakout pose',
    placeholderId:
      'Contoh: Subjek foto melompat ceria keluar dari sketsa pensil di buku tulis bergaris di atas meja kayu, tulisan tangan di bagian atas halaman: "Mimpi Jadi Nyata!"...',
    placeholderEn:
      'Example: Uploaded person stepping cheerfully out of a pencil sketch on a spiral notebook on a sunlit wooden desk, handwritten note at top: "Dream Big!"...',
  },
  'brand-logo-ice-sculpture': {
    descOverrideId:
      'Ubah gambar logo atau simbol brand Anda menjadi pahatan es kristal 3D fotorealistis di meja bar/studio.',
    descOverrideEn:
      'Turn your uploaded brand logo into a photorealistic crystal-clear 3D ice sculpture.',
    inputGuideId: 'Opsional — tulis Nama Brand & suasana permukaan meja (kayu gelap / batu es / bar)',
    inputGuideEn: 'Optional — add Brand Name and surface setting (dark slate / cocktail bar / snow)',
    placeholderId:
      'Contoh: Pahatan es kristal bening berbentuk persis logo terlampir dengan retakan es alami & tetesan air dingin di atas meja batu tulis hitam, pencahayaan rim biru-amber...',
    placeholderEn:
      'Example: Crystal-clear carved ice sculpture matching the uploaded logo with micro frost cracks and melting droplets on dark wet slate, cool cyan and warm amber rim light...',
  },
  '3d-translucent-anatomy-visualization': {
    descOverrideId:
      'Visualisasikan foto objek, produk, atau organ referensi menjadi model 3D polikarbonat semi-transparan.',
    descOverrideEn:
      'Render your uploaded object or device in semi-translucent frosted polycarbonate 3D design.',
    inputGuideId: 'Opsional — tentukan warna pendaran inti dalam dan nuansa material translusen',
    inputGuideEn: 'Optional — specify inner core glow color and frosted translucent finish',
    placeholderId:
      'Contoh: Ubah objek pada foto menjadi material polikarbonat buram putih susu dengan struktur komponen internal berpendar oranye lembut, latar studio minimalis bersih...',
    placeholderEn:
      'Example: Render the uploaded object in milky frosted polycarbonate revealing a subtle warm-amber glowing internal structure on a clean light studio background...',
  },
  'bobblehead-collectible-character': {
    descOverrideId:
      'Ubah foto wajah & gaya berpakaian subjek menjadi patung koleksi bobblehead detail tinggi.',
    descOverrideEn:
      'Turn your uploaded person photo into a highly detailed collectible bobblehead figurine.',
    inputGuideId: 'Opsional — tulis teks plakat alas patung, pakaian, atau properti mini di tangan',
    inputGuideEn: 'Optional — specify base nameplate text, outfit, or mini prop in hand',
    placeholderId:
      'Contoh: Figur bobblehead di atas alas bundar kayu dengan plakat emas bertuliskan "FOUNDER OF THE YEAR", mengenakan jas biru navy sambil memegang cangkir kopi mini...',
    placeholderEn:
      'Example: Collectible bobblehead standing on a wooden display base with brass plaque "BEST CREATOR", wearing navy blazer and holding a tiny microphone...',
  },

  // ── 3. Product & Brand (16 tools) ──
  'ai-product-flat-lay-generator': {
    inputGuideId: 'Opsional — sebutkan bahan pendukung di sekeliling produk & warna permukaan meja',
    inputGuideEn: 'Optional — list surrounding props/ingredients and surface material',
    placeholderId:
      'Contoh: Tata botol skincare di tengah permukaan batu travertine krem, kelilingi dengan irisan lemon segar, kelopak bunga chamomile putih, dan tetesan serum berkilau...',
    placeholderEn:
      'Example: Center the uploaded bottle on warm cream travertine stone surrounded by fresh lemon slices, white chamomile blossoms, and glossy serum droplets...',
  },
  '9-panel-product-campaign-generator': {
    inputGuideId: 'Opsional — tulis tema kampanye brand, palet warna utama, dan target audiens',
    inputGuideEn: 'Optional — specify brand campaign theme, color palette, and mood',
    placeholderId:
      'Contoh: Kampanye peluncuran parfum mewah bernuansa emas hangat & hitam obsidian, 9 panel menampilkan close-up botol, semprotan kabut halus, tekstur kaca, dan model elegan...',
    placeholderEn:
      'Example: Luxury fragrance launch in warm gold and obsidian tones across 9 distinct panels: macro nozzle mist, glass refraction, silk drape, editorial hand hold...',
  },
  'product-identity-protection-ad': {
    inputGuideId: 'Opsional — jelaskan latar iklan komersial tanpa mengubah bentuk/label asli produk',
    inputGuideEn: 'Optional — describe commercial ad backdrop while locking product label & form',
    placeholderId:
      'Contoh: Kunci 100% bentuk botol & teks label asli, letakkan di atas podium batu alam basah dengan latar air terjun hutan tropis blur lembut dan sinar matahari pagi...',
    placeholderEn:
      'Example: Strictly preserve bottle shape and label text, placed on a wet natural stone podium with soft-focus tropical waterfall mist and morning sunbeams...',
  },
  'multi-view-product-reference-sheet': {
    inputGuideId: 'Opsional — tambahkan catatan material produk (kulit/logam/kaca) untuk 4 sudut pandang',
    inputGuideEn: 'Optional — note surface materials (leather/metal/glass) for multi-angle views',
    placeholderId:
      'Contoh: Lembar referensi katalog putih bersih menampilkan produk dari tampak depan, samping 45 derajat, belakang, dan close-up tekstur material kulit jahitan tangan...',
    placeholderEn:
      'Example: Clean white studio reference sheet showing front view, three-quarter view, side profile, and macro material detail of stitched leather...',
  },
  'product-jar-hero-advertisement': {
    inputGuideId: 'Opsional — sebutkan buah/bahan segar yang melayang & warna gradasi latar',
    inputGuideEn: 'Optional — specify floating fresh ingredients and background gradient color',
    placeholderId:
      'Contoh: Toples produk tampak heroik dari sudut rendah dikelilingi buah stroberi segar utuh, daun mint hijau, embun dingin di kaca, latar gradasi merah beri segar...',
    placeholderEn:
      'Example: Low-angle hero shot of the uploaded jar surrounded by fresh strawberries, mint leaves, cold condensation droplets, vibrant berry-red gradient...',
  },
  'luxury-skincare-campaign': {
    inputGuideId: 'Opsional — tentukan nuansa mewah (emas/perak/minimalis putih) & elemen air/cahaya',
    inputGuideEn: 'Optional — choose luxury palette (champagne gold/minimal white) & water ripples',
    placeholderId:
      'Contoh: Botol skincare berdiri di atas permukaan air tenang beriak halus dengan pantulan cahaya kaustik keemasan, kelopak mawar putih, estetika iklan butik Paris...',
    placeholderEn:
      'Example: Uploaded skincare bottle standing on calm rippling water with golden caustic light reflections and soft ivory silk backdrop...',
  },
  'cloud-shaped-brand-logo': {
    descOverrideId:
      'Bentuk formasi awan putih surealis di langit cerah mengikuti siluet gambar logo brand Anda.',
    descOverrideEn:
      'Sculpt a surreal fluffy cloud formation in a clear sky matching your uploaded brand logo.',
    inputGuideId: 'Opsional — atur waktu langit (biru siang cerah / sunset keemasan) & lanskap bawah',
    inputGuideEn: 'Optional — customize sky time of day (crisp blue noon / golden sunset) & horizon',
    placeholderId:
      'Contoh: Awan cumulus putih lembut di langit biru cerah membentuk siluet persis logo terlampir secara alami, diambil dari sudut pandang padang rumput hijau luas...',
    placeholderEn:
      'Example: Fluffy sunlit cumulus cloud naturally forming the exact silhouette of the uploaded logo against a deep cerulean afternoon sky...',
  },
  'monumental-3d-brand-sculpture': {
    descOverrideId:
      'Wujudkan gambar logo brand Anda menjadi monumen patung arsitektural 3D raksasa di ruang publik/alam.',
    descOverrideEn:
      'Transform your uploaded brand logo into a monumental physical 3D sculpture in an iconic setting.',
    inputGuideId: 'Opsional — pilih material patung (logam krom / marmer / kaca) & lokasi penempatan',
    inputGuideEn: 'Optional — pick sculpture material (brushed titanium / marble / glass) & location',
    placeholderId:
      'Contoh: Patung monumen setinggi 8 meter berbentuk logo terlampir dari material titanium brushed & emas satin di tengah plaza batu minimalis dengan orang berjalan kecil di bawahnya...',
    placeholderEn:
      'Example: Massive 8-meter brushed titanium sculpture of the uploaded logo standing in a sunlit minimalist architectural courtyard with tiny pedestrians for scale...',
  },
  'brand-semantic-editorial-campaign': {
    descOverrideId:
      'Susun poster kampanye editorial berlapis (sandwich layering) menggunakan foto produk Anda.',
    descOverrideEn:
      'Compose a layered semantic editorial campaign built around your uploaded product.',
    inputGuideId: 'Disarankan tulis Nama Brand & elemen motif visual yang mewakili karakter produk',
    inputGuideEn: 'Recommended: enter Brand Name & visual motifs matching your product story',
    placeholderId:
      'Contoh: Nama Brand: "KAWA ROASTERY" — tampilkan kemasan kopi terlampir berlapis tipografi besar di belakang produk, dikelilingi biji kopi panggang & uap hangat keemasan...',
    placeholderEn:
      'Example: Brand: "KAWA ROASTERY" — layer bold editorial serif type behind the uploaded coffee bag with roasted beans and warm golden aroma mist...',
  },
  'integrated-brand-campaign-visual': {
    descOverrideId:
      'Padukan foto produk Anda ke dalam poster iklan komersial 2D+3D lengkap dengan headline dan tombol CTA.',
    descOverrideEn:
      'Fuse your uploaded product into an integrated 2D-and-3D commercial poster with headline & CTA.',
    inputGuideId: 'Disarankan isi format: Nama Brand | Headline Utama | Sub-teks | Tombol CTA',
    inputGuideEn: 'Recommended: enter Brand Name | Main Headline | Sub-copy | CTA label',
    placeholderId:
      'Contoh: Brand: "VELOCE" | Headline: "LARI TANPA BATAS" | Sub-teks: "Bantalan karbon ultra-ringan untuk rekor barumu" | CTA: "BELI SEKARANG", warna aksen oranye elektrik...',
    placeholderEn:
      'Example: Brand: "VELOCE" | Headline: "RUN BEYOND LIMITS" | Subtext: "Ultra-light carbon cushioning" | CTA: "SHOP NOW", electric orange accents...',
  },
  'low-angle-hero-product-campaign': {
    descOverrideId:
      'Buat foto kampanye fashion sudut rendah dramatis dengan model menyodorkan produk Anda dekat ke kamera.',
    descOverrideEn:
      'Create a dramatic low-angle fashion campaign with a model holding your uploaded product toward the lens.',
    inputGuideId: 'Opsional — deskripsikan gaya model, busana pendukung, dan lokasi pemotretan',
    inputGuideEn: 'Optional — describe model styling, outfit, and urban/studio backdrop',
    placeholderId:
      'Contoh: Model streetwear muda berpose keren memegang produk terlampir dekat ke lensa wide-angle dari sudut bawah, latar gedung beton modern & langit biru kontras tinggi...',
    placeholderEn:
      'Example: Confident streetwear model holding the uploaded product close to a wide low-angle lens against brutalist concrete architecture and crisp blue sky...',
  },
  'typography-mask-brand-poster': {
    descOverrideId:
      'Buat poster tipografi tebal di mana foto produk & suasana brand tampil di balik potongan huruf raksasa.',
    descOverrideEn:
      'Create a bold typographic window-mask poster featuring your uploaded product & brand name.',
    inputGuideId: 'Disarankan isi Nama Brand singkat (4–10 huruf) atau Slogan yang menjadi masker huruf',
    inputGuideEn: 'Recommended: enter short Brand Name (4–10 letters) or Slogan for the type mask',
    placeholderId:
      'Contoh: Teks masker huruf tebal raksasa: "PURE GLOW", tampilkan produk terlampir menonjol keluar sebagian secara 3D dari huruf di atas kanvas krem bersih...',
    placeholderEn:
      'Example: Giant ultra-bold sans-serif mask text: "PURE GLOW", with the uploaded product breaking slightly out of the letterforms in crisp 3D depth...',
  },
  'macro-embroidered-textile-campaign': {
    descOverrideId:
      'Ubah gambar logo atau simbol brand Anda menjadi fotografi makro bordir benang mewah di atas kain premium.',
    descOverrideEn:
      'Render your uploaded brand logo as a luxury macro embroidered stitch on fine textile fabric.',
    inputGuideId: 'Opsional — pilih jenis kain (linen/kasmir/katun tebal) dan warna benang bordir',
    inputGuideEn: 'Optional — choose fabric texture (linen/cashmere/heavy cotton) and thread color',
    placeholderId:
      'Contoh: Bordir timbul presisi tinggi berbentuk logo terlampir menggunakan benang sutra emas kusam di atas kain kasmir krem bertekstur serat alami, cahaya miring makro...',
    placeholderEn:
      'Example: Raised satin-stitch embroidery of the uploaded logo in muted gold thread on heavy cream cashmere fabric, raking macro side light showing fibers...',
  },
  'product-ingredient-flat-lay': {
    descOverrideId:
      'Tata foto produk Anda di tengah komposisi flat-lay atas lengkap bahan alami segar & cipratan air beku.',
    descOverrideEn:
      'Center your uploaded product in a dynamic overhead flat-lay with fresh ingredients and water splash.',
    inputGuideId: 'Disarankan sebutkan bahan/komposisi utama produk (buah, bunga, rempah, es)',
    inputGuideEn: 'Recommended: list the key natural ingredients surrounding the product',
    placeholderId:
      'Contoh: Produk terlampir di tengah atas latar pastel hijau mint, dikelilingi potongan lidah buaya segar, daun teh hijau basah, mentimun iris, dan cipratan air jernih...',
    placeholderEn:
      'Example: Uploaded product centered on soft mint backdrop surrounded by fresh aloe vera slices, wet green tea leaves, cucumber rounds, and crystal water splash...',
  },
  'pov-retail-advertisement-poster': {
    descOverrideId:
      'Buat poster iklan retail bergaya POV berani dengan produk Anda, headline besar, dan kode edisi.',
    descOverrideEn:
      'Generate a bold POV-style retail poster featuring your uploaded product and oversized typography.',
    inputGuideId: 'Disarankan isi Headline Besar, Tagline Brand, dan warna aksen poster',
    inputGuideEn: 'Recommended: enter Oversized Headline, Brand Tagline, and poster accent color',
    placeholderId:
      'Contoh: Headline atas besar: "DROP 04 // READY", tagline bawah: "STREET ESSENTIALS 2026", tampilkan produk terlampir dari sudut rendah dramatis dengan aksen merah terang...',
    placeholderEn:
      'Example: Oversized headline: "DROP 04 // LIVE NOW", tagline: "BUILT FOR EVERYDAY MOTION", dramatic low-angle presentation of the uploaded product...',
  },
  'minimal-warm-studio-product-photography': {
    descOverrideId:
      'Tempatkan foto produk Anda di studio minimalis hangat dengan bayangan sinar matahari sore alami.',
    descOverrideEn:
      'Stage your uploaded product in a warm minimalist studio bathed in directional sunlight.',
    inputGuideId: 'Opsional — pilih material alas meja (kayu/batu/travertine) dan bayangan tanaman',
    inputGuideEn: 'Optional — choose tabletop surface (travertine/oak/plaster) and window shadow',
    placeholderId:
      'Contoh: Produk berdiri di atas balok batu kapur krem bertekstur dengan dinding plester hangat di belakang dan bayangan panjang sinar matahari jendela sore...',
    placeholderEn:
      'Example: Uploaded product resting on a warm travertine block against a beige plaster wall with long soft afternoon window-blind shadows...',
  },

  // ── 4. Food & Drink (13 tools) ──
  'food-identity-preservation-ad': {
    inputGuideId: 'Opsional — atur latar iklan dan efek uap/pencahayaan tanpa mengubah isi hidangan asli',
    inputGuideEn: 'Optional — set commercial backdrop and steam/lighting while preserving exact dish',
    placeholderId:
      'Contoh: Pertahankan 100% isi mangkuk & topping asli dari foto, tambahkan kepulan uap panas tipis, meja kayu gelap restoran, dan pencahayaan hangat menggugah selera...',
    placeholderEn:
      'Example: Strictly keep exact bowl contents and toppings from photo, add delicate rising steam, dark rustic wood table, and appetizing warm backlight...',
  },
  'taco-commercial-recomposition': {
    inputGuideId: 'Opsional — sesuaikan permukaan meja restoran, saus pendamping, dan pencahayaan komersial',
    inputGuideEn: 'Optional — customize tabletop setting, side garnish, and commercial lighting',
    placeholderId:
      'Contoh: Pertahankan bentuk & isian makanan di foto, tata ulang dari sudut 3/4 rendah di atas piring keramik hitam doff dengan irisan jeruk nipis segar di latar blur...',
    placeholderEn:
      'Example: Keep exact food structure and fillings, recompose from a low 3/4 hero angle on a matte black ceramic plate with fresh lime wedges softly blurred behind...',
  },
  'chocolate-bar-hero-advertisement': {
    inputGuideId: 'Opsional — tambahkan efek lelehan/potongan bahan rasa (cokelat/kacang/karamel/buah)',
    inputGuideEn: 'Optional — add dynamic ingredient splashes (melted chocolate/nuts/caramel/fruit)',
    placeholderId:
      'Contoh: Tampilkan kemasan produk camilan terlampir secara heroik dengan pecahan cokelat leleh kental, taburan kacang almond panggang melayang, pencahayaan studio mewah...',
    placeholderEn:
      'Example: Hero shot of the uploaded snack/bar accompanied by rich glossy melted chocolate swirls and roasted almond pieces suspended mid-air...',
  },
  'food-photo-to-poster-generator': {
    inputGuideId: 'Disarankan isi Judul Menu, Harga/Promo (opsional), dan nuansa warna poster kuliner',
    inputGuideEn: 'Recommended: enter Menu Title, Promo/Price (optional), and poster color theme',
    placeholderId:
      'Contoh: Judul atas tegas: "AYAM GEPREK SAMBAL BAWANG", sub-teks: "Pedas Gurih Bikin Nagih · Mulai Rp 18.000", latar merah marun gelap hangat dengan percikan cabai segar...',
    placeholderEn:
      'Example: Bold poster headline: "SIGNATURE SMASH BURGER", subtext: "100% Angus Beef · Fresh Daily", warm dark charcoal backdrop with appetizing rim light...',
  },
  'indonesian-food-explainer-infographic': {
    descOverrideId:
      'Ubah foto hidangan kuliner Anda menjadi poster infografis realistis lengkap garis penunjuk komponen bahan.',
    descOverrideEn:
      'Turn your uploaded dish photo into a photorealistic Indonesian culinary infographic with ingredient callouts.',
    inputGuideId: 'Disarankan tulis Nama Hidangan & 4–6 komponen bahan utama yang ingin diberi label panah',
    inputGuideEn: 'Recommended: enter Dish Name & 4–6 key ingredients for the callout labels',
    placeholderId:
      'Contoh: Hidangan: "SOTO BETAWI ASLI" — beri garis penunjuk bahan: Daging Sapi Empuk, Kuah Santan Rempah, Kentang Goreng, Tomat Segar, Emping Melinjo, dan Bawang Goreng...',
    placeholderEn:
      'Example: Dish: "NASI GORENG KAMPUNG" — annotate pointers for: Sunny-Side Egg, Caramelized Spiced Rice, Chicken Satay Skewers, Prawn Crackers, and Acar Pickles...',
  },
  'cinematic-food-advertising': {
    descOverrideId:
      'Angkat foto makanan/minuman Anda menjadi visual iklan kuliner sinematik berdetail tajam sekelas restoran bintang lima.',
    descOverrideEn:
      'Elevate your uploaded food or beverage photo into an 8K cinematic commercial food advertisement.',
    inputGuideId: 'Opsional — jelaskan atmosfer restoran/meja, uap panas, atau kesegaran es',
    inputGuideEn: 'Optional — describe dining ambiance, hot steam, or chilled condensation',
    placeholderId:
      'Contoh: Tampilkan hidangan terlampir dengan kilau saus menggoda dan kepulan uap lembut, di atas meja batu hitam fine-dining dengan cahaya spotlight dramatis hangat...',
    placeholderEn:
      'Example: Present the uploaded dish with glossy glaze highlights and gentle steam on a dark slate fine-dining table under dramatic warm directional lighting...',
  },
  'technical-food-infographic': {
    descOverrideId:
      'Buat infografis bedah komponen teknis & nutrisi langsung di atas foto makanan atau minuman Anda.',
    descOverrideEn:
      'Create a clean technical breakdown infographic with annotation lines over your uploaded food photo.',
    inputGuideId: 'Disarankan tulis Nama Menu & label lapisan/nutrisi (misal Kalori, Protein, Lapisan Rasa)',
    inputGuideEn: 'Recommended: list Menu Name & technical/macro callouts (layers, calories, protein)',
    placeholderId:
      'Contoh: Menu: "ES KOPI SUSU GULA AREN" — beri garis anotasi rapi: Espresso Arabika 100%, Susu Segar Creamy, Sirup Gula Aren Murni, Es Kristal (Total 165 kkal)...',
    placeholderEn:
      'Example: Menu: "MATCHA CLOUD LATTE" — clean callout lines pointing to Ceremonial Uji Matcha Foam, Oat Milk Layer, Honey Drizzle (140 kcal)...',
  },
  'hyper-realistic-commercial-food-photography': {
    descOverrideId:
      'Tingkatkan foto menu biasa menjadi fotografi makanan komersial studio bertekstur tajam dan menggugah selera.',
    descOverrideEn:
      'Upgrade an uploaded menu photo into razor-sharp hyper-realistic commercial food photography.',
    inputGuideId: 'Opsional — pilih piring/wadah saji, garnish segar, dan warna latar studio/kafe',
    inputGuideEn: 'Optional — specify plating dishware, fresh garnish, and background surface',
    placeholderId:
      'Contoh: Pertahankan menu asli di foto, tata rapi di atas piring keramik artisan krem, pencahayaan jendela samping cerah alami, latar meja kayu ek hangat...',
    placeholderEn:
      'Example: Preserve the exact menu item, plated on handmade stoneware ceramic with crisp natural side window light and warm oak table surface...',
  },
  'pizza-cheese-pull-macro': {
    descOverrideId:
      'Buat foto close-up makro menggugah selera dengan efek lelehan/tarikan tekstur dramatis dari foto makanan Anda.',
    descOverrideEn:
      'Create an appetizing macro close-up highlighting dramatic melted cheese or rich texture from your food photo.',
    inputGuideId: 'Opsional — jelaskan bagian makanan yang diangkat/dipotong & lelehan saus/kejunya',
    inputGuideEn: 'Optional — describe the lifted slice/piece and melted cheese or sauce stretch',
    placeholderId:
      'Contoh: Tampilkan satu potong hidangan terangkat ke atas dengan tarikan keju mozzarella leleh panjang berkilau, taburan oregano hijau segar, cahaya hangat tungku panggangan...',
    placeholderEn:
      'Example: Close-up of one hot slice lifted upward with silky melted mozzarella strands stretching, glistening crust, warm wood-fired oven glow...',
  },
  'iced-tea-donut-flat-lay': {
    descOverrideId:
      'Tata foto minuman es, kopi, atau kue camilan Anda ke dalam flat-lay meja kayu kafe pagi yang estetik.',
    descOverrideEn:
      'Stage your uploaded drink or pastry photo in a cozy overhead café wooden-table flat-lay.',
    inputGuideId: 'Opsional — tambahkan properti meja kafe (buku catatan, tanaman kecil, serbet linen)',
    inputGuideEn: 'Optional — add cozy table props (linen napkin, open book, small succulent)',
    placeholderId:
      'Contoh: Letakkan minuman/kue dari foto di atas meja kayu rustic terang, ditemani serbet linen krem, irisan lemon segar, tanaman sukulen mungil, dan sinar matahari pagi...',
    placeholderEn:
      'Example: Arrange the uploaded drink/pastry on a rustic wooden café table alongside a crumpled linen napkin, fresh lemon slices, and soft morning sunlight...',
  },
  'minimalist-recipe-infographic': {
    descOverrideId:
      'Susun foto hidangan jadi Anda menjadi poster infografis resep bergaya Skandinavia minimalis bersih.',
    descOverrideEn:
      'Compose your uploaded finished dish into a clean Scandinavian-style recipe infographic.',
    inputGuideId: 'Disarankan tulis Judul Resep & daftar takaran bahan singkat (misal 200g, 2 sdm)',
    inputGuideEn: 'Recommended: enter Recipe Title & concise measured ingredient list',
    placeholderId:
      'Contoh: Judul: "SALMON PANGGANG MADU LEMON" — tampilkan hidangan utama beserta bahan tertata rapi berlabel: 200g Fillet Salmon, 2 sdm Madu, 1 bh Lemon, Bawang Putih, Rosemary...',
    placeholderEn:
      'Example: Title: "HONEY GARLIC GLAZED SALMON" — clean layout featuring the dish and labeled ingredients: 200g Salmon Fillet, 2 tbsp Honey, Lemon, Garlic, Thyme...',
  },
  'weekly-meal-prep-visual-planner': {
    descOverrideId:
      'Ubah foto menu sehat/katering Anda menjadi poster perencana meal-prep mingguan rapi lengkap info makro.',
    descOverrideEn:
      'Turn your uploaded healthy meal photo into a structured weekly meal-prep poster with macro callouts.',
    inputGuideId: 'Disarankan tulis Nama Paket Katering/Diet & estimasi Kalori/Protein per porsi',
    inputGuideEn: 'Recommended: enter Meal Plan Name & target Calories/Macros per container',
    placeholderId:
      'Contoh: Judul: "HIGH-PROTEIN MEAL PREP 5 HARI" — tata kotak makan bersih berisi variasi menu terlampir dengan label info "480 kkal · 42g Protein · Rendah Gula"...',
    placeholderEn:
      'Example: Title: "5-DAY CLEAN EATING PLAN" — neatly arranged meal-prep containers inspired by the uploaded dish with clean badge "480 kcal · 42g Protein"...',
  },
  'step-by-step-recipe-visual': {
    descOverrideId:
      'Buat infografis visual tahapan memasak langkah demi langkah yang menghasilkan hidangan pada foto Anda.',
    descOverrideEn:
      'Create a top-down step-by-step cooking infographic leading up to your uploaded dish.',
    inputGuideId: 'Disarankan tulis Nama Masakan & 3–4 tahapan singkat proses memasaknya',
    inputGuideEn: 'Recommended: enter Dish Name & 3–4 brief cooking steps',
    placeholderId:
      'Contoh: Resep: "MIE GORENG SPESIAL" — Langkah 1: Siapkan mie, telur & bumbu halus; Langkah 2: Tumis bumbu & udang; Langkah 3: Aduk mie & kecap manis; Hasil Akhir sesuai foto...',
    placeholderEn:
      'Example: Recipe: "CREAMY MUSHROOM PASTA" — Step 1: Prep ingredients; Step 2: Sauté garlic & mushrooms; Step 3: Toss pasta in cream sauce; Final plated dish matching photo...',
  },

  // ── 5. Poster Design (11 tools) ──
  'personal-high-fashion-poster': {
    inputGuideId: 'Opsional — tambahkan teks judul majalah/poster, gaya busana, dan warna aksen',
    inputGuideEn: 'Optional — add magazine/poster title text, wardrobe styling, and accent color',
    placeholderId:
      'Contoh: Pertahankan wajah asli subjek, kenakan setelan jas avant-garde hitam, tambahkan tipografi judul editorial ramping "ATELIER 2026" di bagian atas poster...',
    placeholderEn:
      'Example: Preserve exact face, dressed in sculptural black editorial tailoring with sleek masthead typography "ATELIER 2026" across the top...',
  },
  'oversized-product-fashion-poster': {
    inputGuideId: 'Opsional — jelaskan gaya model yang berinteraksi dengan produk versi ukuran raksasa',
    inputGuideEn: 'Optional — describe model pose & styling interacting with the oversized product',
    placeholderId:
      'Contoh: Tampilkan produk pada foto dalam ukuran raksasa setinggi manusia di tengah studio putih cerah, dengan model modis bersandar ceria di samping produk...',
    placeholderEn:
      'Example: Scale the uploaded product up to giant human-height in a bright high-key studio with a stylish model leaning playfully beside it...',
  },
  'model-reference-fashion-campaign': {
    inputGuideId: 'Opsional — atur warna outfit kampanye, pose di atas kubus studio, atau nama koleksi',
    inputGuideEn: 'Optional — specify campaign outfit colors, cube pose, or collection title',
    placeholderId:
      'Contoh: Pertahankan wajah model foto, kenakan jaket kemeja hijau olive & celana chino krem duduk santai di atas kubus putih matte, pencahayaan komersial bersih...',
    placeholderEn:
      'Example: Keep model’s exact identity, wearing an olive overshirt and cream tailored trousers seated on a matte white studio cube...',
  },
  'vehicle-reference-social-poster': {
    inputGuideId: 'Opsional — tulis judul poster otomotif/seri mobil dan nuansa lokasi jalanan/garasi',
    inputGuideEn: 'Optional — enter automotive headline/model badge and urban/circuit backdrop',
    placeholderId:
      'Contoh: Pertahankan bodi & velg kendaraan asli di foto, tempatkan di jalanan pegunungan berkabut saat senja dengan judul poster tajam "PURE DRIVING SPIRIT"...',
    placeholderEn:
      'Example: Preserve exact vehicle body, paint, and wheels, staged on a moody twilight mountain pass with crisp poster headline "PURE DRIVING SPIRIT"...',
  },
  'character-and-background-composite': {
    inputGuideId: 'Opsional — jelaskan posisi subjek di dalam latar & penyelarasan warna cahaya keduanya',
    inputGuideEn: 'Optional — describe subject placement and lighting match with the background',
    placeholderId:
      'Contoh: Gabungkan subjek Foto 1 berdiri natural di tengah lokasi Foto 2, sesuaikan arah bayangan kaki dan suhu warna cahaya sore agar menyatu mulus fotorealistis...',
    placeholderEn:
      'Example: Seamlessly place Character (Ref 1) in the center foreground of Background (Ref 2), matching warm golden-hour rim light and ground contact shadow...',
  },
  'sports-tribute-double-exposure-poster': {
    descOverrideId:
      'Ubah foto atlet atau tokoh olahraga menjadi poster tribute berlapis gaya double-exposure profesional.',
    descOverrideEn:
      'Transform an uploaded athlete/player photo into a layered sports tribute double-exposure poster.',
    inputGuideId: 'Disarankan tulis Nama Atlet/Pemain, Cabang Olahraga, Nomor Punggung & Warna Tim',
    inputGuideEn: 'Recommended: enter Athlete Name, Sport, Jersey Number & Team Colors',
    placeholderId:
      'Contoh: Nama: "RIZKY PRATAMA #10" — cabang sepak bola, warna dominan merah-putih garuda, padukan potret close-up tegas dengan siluet aksi menendang bola di stadion penuh lampu...',
    placeholderEn:
      'Example: Name: "ALEXANDER #23" — basketball tribute in crimson and gold, blending an intense close-up portrait with mid-air dunk silhouette and arena lights...',
  },
  'youth-brand-digital-collage': {
    descOverrideId:
      'Rangkai foto model atau produk Anda ke dalam poster kolase digital dinamis bergaya kampanye sosial Gen-Z.',
    descOverrideEn:
      'Build a vibrant youth-brand digital collage poster featuring your uploaded model or product.',
    inputGuideId: 'Disarankan tulis Nama Brand/Kampanye, Slogan pendek, dan palet warna energik',
    inputGuideEn: 'Recommended: enter Brand/Campaign Name, short Slogan, and vibrant color palette',
    placeholderId:
      'Contoh: Brand: "SUNDAE CLUB" — slogan "GOOD VIBES ONLY", kolase potongan kertas tekstur halftone, stiker bintang krom Y2K, warna biru kobalt & kuning cerah...',
    placeholderEn:
      'Example: Brand: "SUNDAE CLUB" — slogan "STAY CURIOUS", mixed-media cutout collage with halftone textures, chrome Y2K stickers, cobalt blue and acid yellow...',
  },
  'fragmented-paper-portrait-poster': {
    descOverrideId:
      'Rekonstruksi foto potret wajah Anda menjadi poster seni potongan kertas geometris berlapis sinematik.',
    descOverrideEn:
      'Reconstruct your uploaded portrait photo out of layered geometric torn-paper fragments.',
    inputGuideId: 'Opsional — tentukan palet warna kertas artistik dan teks judul minimalis di bawah',
    inputGuideEn: 'Optional — choose paper color palette and minimal poster title at the bottom',
    placeholderId:
      'Contoh: Pertahankan ciri wajah potret terlampir, susun dari potongan kertas bertekstur palet terracotta, krem tua, dan biru arang dengan bayangan kedalaman nyata...',
    placeholderEn:
      'Example: Reconstruct the uploaded face from tactile layered paper fragments in terracotta, warm cream, and charcoal slate with crisp drop shadows...',
  },
  'fashion-social-editorial-poster': {
    descOverrideId:
      'Bingkai foto model dan busana Anda ke dalam layout poster editorial media sosial modern yang rapi.',
    descOverrideEn:
      'Frame your uploaded model & outfit photo inside a clean social-media fashion editorial poster.',
    inputGuideId: 'Opsional — tulis teks caption/nama koleksi & warna bingkai grafis sosial media',
    inputGuideEn: 'Optional — add collection caption/handle text and graphic frame accent color',
    placeholderId:
      'Contoh: Bingkai editorial putih modern dengan label koleksi "RAYA COLLECTION 2026 · VOL. 01", pertahankan wajah & busana asli dari foto dengan tone warna hangat bersih...',
    placeholderEn:
      'Example: Clean white editorial frame with minimal typography "AUTUMN CAPSULE · 2026", preserving exact model identity and outfit from the photo...',
  },
  'futuristic-civilization-worldbuilding': {
    descOverrideId:
      'Bangun papan konsep visual peradaban masa depan (arsitektur, busana, teknologi) dari referensi opsional/teks.',
    descOverrideEn:
      'Create a cohesive futuristic civilization worldbuilding board (optional architecture/moodboard photo).',
    inputGuideId: 'Disarankan jelaskan tema peradaban, sumber energi & lingkungan (Wajib jika tanpa foto)',
    inputGuideEn: 'Describe civilization theme, energy source & biome (Required if no photo uploaded)',
    placeholderId:
      'Contoh: Peradaban kepulauan tropis masa depan bertenaga surya & arus laut, arsitektur bambu-kaca melengkung hijau subur (solarpunk), perahu terbang hidrofoil, busana tenun futuristik...',
    placeholderEn:
      'Example: Solarpunk archipelago civilization powered by tidal & solar glass sails, lush terraced bio-towers, hydrofoil craft, and futuristic woven attire...',
  },
  'geometric-high-end-advertisement': {
    descOverrideId:
      'Tata foto produk Anda secara simetris di atas komposisi bidang geometris minimalis sekelas brand desainer.',
    descOverrideEn:
      'Stage your uploaded product on a symmetrical minimalist geometric high-end ad canvas.',
    inputGuideId: 'Opsional — pilih warna blok geometris tengah & teks nama brand minimalis kecil',
    inputGuideEn: 'Optional — pick center geometric block color & subtle minimal brand wordmark',
    placeholderId:
      'Contoh: Kanvas putih murni dengan bidang persegi membulat warna hijau zamrud tua di tengah, tempatkan produk terlampir tepat simetris dengan bayangan lembut elegan...',
    placeholderEn:
      'Example: Pure white canvas with a centered deep emerald rounded square framing the uploaded product symmetrically, ultra-clean luxury minimalism...',
  },

  // ── 6. UI & Graphic (8 tools) ──
  'product-reference-9-panel-storyboard': {
    inputGuideId: 'Opsional — tulis alur cerita iklan singkat untuk ke-9 panel storyboard produk Anda',
    inputGuideEn: 'Optional — outline the brief commercial story across the 9 storyboard panels',
    placeholderId:
      'Contoh: Storyboard iklan 9 panel konsisten untuk produk minuman terlampir: mulai dari embun kaleng dingin, dibuka menyegarkan, diminum atlet setelah lari pagi, hingga packshot akhir...',
    placeholderEn:
      'Example: 9-panel commercial storyboard for the uploaded beverage: macro cold droplets, crisp tab open, runner taking a refreshing sip at sunrise, final hero packshot...',
  },
  'typographic-portrait-from-user-photo': {
    inputGuideId: 'Disarankan tulis kata-kata inspiratif / nama / kutipan yang menyusun tekstur wajah',
    inputGuideEn: 'Recommended: enter words, name, or quote phrases used to form the portrait',
    placeholderId:
      'Contoh: Bentuk potret wajah dari rangkaian kata tipografi: "KREATIF · BERANI · FOKUS · KARYA TANPA HENTI · VISI MASA DEPAN", kontras hitam-putih tajam di latar gelap...',
    placeholderEn:
      'Example: Form the portrait entirely out of expressive typography repeating words: "CREATE · INSPIRE · VISION · COURAGE · CRAFT", crisp high-contrast monochrome...',
  },
  'logo-to-soap-sculpture-generator': {
    inputGuideId: 'Opsional — atur warna busa sabun (putih bersih / pastel) & latar ubin kamar mandi/spa',
    inputGuideEn: 'Optional — customize soap foam tint and spa/ceramic tile setting',
    placeholderId:
      'Contoh: Bentuk busa sabun putih lembut bergelembung mikro mengikuti persis bentuk logo terlampir di atas meja marmer putih spa yang basah dengan cahaya pagi bersih...',
    placeholderEn:
      'Example: Fluffy white micro-bubble soap foam sculpted in the exact shape of the uploaded logo resting on sunlit wet white spa marble...',
  },
  'isometric-technical-infographic': {
    descOverrideId:
      'Ubah foto produk, mesin, atau perangkat Anda menjadi infografis teknis 3D isometrik 45° lengkap label komponen.',
    descOverrideEn:
      'Turn your uploaded device, shoe, or product photo into a 45° isometric technical infographic with callouts.',
    inputGuideId: 'Disarankan tulis Nama Produk/Perangkat & 3–5 bagian komponen yang ingin diberi label',
    inputGuideEn: 'Recommended: enter Device/Product Name & 3–5 component labels to annotate',
    placeholderId:
      'Contoh: Produk: "MESIN ESPRESSO PRO" — sudut isometrik 45°, beri garis label teknis bersih ke: Pressure Gauge, Portafilter Stainless 58mm, Steam Wand, dan Water Tank...',
    placeholderEn:
      'Example: Object: "WIRELESS ANC HEADPHONES" — 45° isometric angle with crisp technical callout lines for: 40mm Titanium Driver, Memory Foam Cushion, Active Mic Array...',
  },
  '3d-kinetic-brand-typography': {
    descOverrideId:
      'Kembangkan gambar logo atau identitas brand Anda menjadi patung tipografi 3D kinetik krom & warna vibrant.',
    descOverrideEn:
      'Transform your uploaded brand logo/mark into bold 3D kinetic chrome & vivid sculpture typography.',
    inputGuideId: 'Disarankan tulis Teks Nama Brand & warna utama material 3D (krom/emas/neon)',
    inputGuideEn: 'Recommended: enter Brand Name text & primary 3D material colors',
    placeholderId:
      'Contoh: Teks 3D "FIXPROM" berpadu bentuk logo terlampir dalam material logam krom cair & aksen kaca oranye amber mengilap, pencahayaan studio futuristik bersih...',
    placeholderEn:
      'Example: Bold 3D lettering "NOVA" integrated with the uploaded logo mark in liquid silver chrome and translucent electric-blue acrylic...',
  },
  'glassmorphism-ui-mockup-generator': {
    descOverrideId:
      'Rancang mockup antarmuka aplikasi Glassmorphism modern dari screenshot/wireframe opsional atau deskripsi fitur.',
    descOverrideEn:
      'Design a polished modern Glassmorphism app UI mockup (optional wireframe/screenshot/logo reference).',
    inputGuideId: 'Disarankan jelaskan jenis aplikasi, layar utama & metrik/fitur UI (Wajib jika tanpa foto)',
    inputGuideEn: 'Describe app type, screen purpose & key UI cards (Required if no photo uploaded)',
    placeholderId:
      'Contoh: Dashboard aplikasi dompet keuangan pribadi "FINFLOW" — kartu saldo kaca buram (glassmorphism), grafik pengeluaran mingguan hijau zamrud, daftar transaksi bersih, palet putih-hangat...',
    placeholderEn:
      'Example: Personal finance mobile & desktop UI "FINFLOW" — frosted glass balance card, smooth weekly spending chart, recent transactions list, soft pastel gradient...',
  },
  'object-meets-hand-drawn-doodle-ad': {
    descOverrideId:
      'Padukan foto objek atau produk nyata Anda dengan ilustrasi coretan tangan (doodle) tinta hitam kreatif di latar putih.',
    descOverrideEn:
      'Integrate your uploaded real object/product photo into a playful hand-drawn black-ink doodle ad.',
    inputGuideId: 'Disarankan jelaskan ide coretan doodle lucu/kreatif yang berinteraksi dengan objek foto',
    inputGuideEn: 'Recommended: describe the playful ink doodle interacting with your uploaded object',
    placeholderId:
      'Contoh: Gunakan foto botol/cangkir kopi terlampir di atas kanvas putih bersih, tambahkan gambar coretan garis tinta hitam berupa karakter kartun lucu yang sedang mengisi ulang energi...',
    placeholderEn:
      'Example: Place the uploaded earbuds on a pure white canvas and integrate playful black-ink line doodles of musical notes and a tiny cartoon character dancing...',
  },
  'typographic-object-silhouette': {
    descOverrideId:
      'Bentuk siluet persis objek/produk dari foto referensi Anda yang tersusun penuh dari rangkaian huruf slogan.',
    descOverrideEn:
      'Form the exact silhouette of your uploaded object/product using bold expressive slogan typography.',
    inputGuideId: 'Disarankan tulis Slogan / Kata-Kata Utama yang akan mengisi bentuk siluet objek',
    inputGuideEn: 'Recommended: enter the Slogan / Words that fill the object silhouette',
    placeholderId:
      'Contoh: Gunakan bentuk siluet sepatu/botol dari foto terlampir, susun penuh bagian dalamnya dari tipografi tebal artistik bertuliskan "MELANGKAH LEBIH JAUH SETIAP HARI"...',
    placeholderEn:
      'Example: Match the exact silhouette of the uploaded sneaker/bottle filled edge-to-edge with bold hand-crafted lettering reading "MOVE FORWARD EVERY SINGLE DAY"...',
  },
};
