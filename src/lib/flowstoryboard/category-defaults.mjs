/**
 * Auto-synced 31-Category Default Prompt Matrix (5 columns + negativePrompt per category).
 * Used by client prompt compiler and server APIs (/api/generate, /api/v1-tools)
 * as the authoritative default when no admin override exists in Supabase.
 */

export const DEFAULT_CATEGORY_PROMPTS = {
  "time-travel": {
    "creativeFramework": "Alur 'portal ke era lain': (1) momen peralihan, cahaya dan suara berubah; (2) tiba di era itu, detail pertama terlihat lewat tangan dan pakaian sendiri; (3-4) menjelajah satu lokasi ikonik dan satu interaksi dengan warga setempat; (5-6) satu kejadian penting atau menegangkan di era itu; (7-8) puncak: momen sejarah atau futuristik paling mengesankan; (9) end frame berupa reaksi atau refleksi. Satu era, satu tempat, satu momen per video.",
    "hookStyle": "Dalam 3 detik pertama tampilkan transisi waktu yang jelas: tangan penonton menyentuh benda (jam, pintu, cermin retak) lalu dunia berganti era. Panel 1 adalah momen tiba yang mengejutkan, bukan establishing shot biasa. Jangan buka dengan teks judul panjang.",
    "visualGuidance": "Kamera first-person setinggi mata (24-28mm) dengan ayunan ringan seperti kepala berjalan; tangan dan lengan baju era itu selalu terlihat di bagian bawah frame. Variasikan wide arrival, insert tangan memegang artefak, medium saat berinteraksi, dan wide di puncak. Cahaya motivated sesuai era: obor, lilin, matahari rendah; untuk masa depan, neon atau hologram bersih.",
    "globalGuidance": "Akurasi era: kostum, material, arsitektur, alat, dan bahasa tubuh harus sesuai periode dan wilayah. Jika pengguna tidak menyebut era, pilih satu era populer yang jelas (misalnya Majapahit, Mesir Kuno, Jakarta 1920-an, abad ke-22) dan pertahankan sepanjang video. Jangan menampilkan wajah tokoh sejarah nyata; pakai warga anonim. Konflik lewat suasana, bukan gore, dan jangan mengagungkan kekejaman.",
    "customDirective": "Wajib: tangan dan lengan baju penonton konsisten (warna kulit, perhiasan, kain) di semua panel. Dilarang: wajah penonton terlihat, refleksi wajah di cermin atau air, benda anachronistic (plastik, jam tangan modern) pada era lampau. Tanpa dialog; voiceover, jika aktif, berupa pikiran batin orang pertama. Teks layar maksimal 2: nama era atau tahun (panel 1) dan satu kalimat penutup (panel 9).",
    "negativePrompt": "anachronistic modern objects, smartphones, digital wristwatches, modern plastic items, visible camera owner face, mirror reflection of viewer face, third-person exterior shot, gore, graphic violence"
  },
  "stickman": {
    "creativeFramework": "Struktur komedi atau pesan: (1) papan bersih dan stickman utama dalam situasi sehari-hari; (2-3) tujuan atau masalah sederhana; (4-5) rencana yang makin keliru atau ekstrem; (6) benturan: kesalahan besar atau twist; (7-8) reaksi berantai hingga puncak; (9) punchline atau pesan moral dalam satu gambar. Satu pesan jelas per video, disampaikan lewat gerak, bukan dialog panjang.",
    "hookStyle": "Dalam 3 detik pertama tampilkan stickman melakukan gestur ekstrem atau situasi absurd yang langsung terbaca (jatuh, kaget, mengejar sesuatu). Mulai dari aksi, bukan perkenalan.",
    "visualGuidance": "Latar putih atau gelap polos dengan satu warna aksen. Garis tebal dan konsisten, kepala bulat polos, ekspresi dari alis dan mulut sederhana. Kamera statis atau push-in dan pan sederhana; komposisi di tengah dengan banyak ruang negatif; props dari bentuk dasar. Gunakan squash and stretch dan smear frame untuk gerak lucu.",
    "globalGuidance": "Dunia 2D minimalis tanpa kedalaman realistis dan tanpa anatomi manusia detail. Situasi harus relatable lintas budaya (kerja, sekolah, macet, dompet menipis), tanpa latar budaya spesifik. Hindari humor SARA, kekerasan grafis, dan merendahkan kelompok tertentu.",
    "customDirective": "Anchor: stickman dengan ketebalan garis, bentuk kepala, warna aksen, dan satu aksesori (topi, dasi, kacamata) yang tidak berubah. Maksimal 3 karakter. Dialog opsional: maksimal 3 kata, hanya di panel 1, 4, 5, 6, 9. Teks layar maksimal 3 item, masing-masing 6 kata atau kurang. Efek gerak (garis kecepatan, tanda seru, keringat) boleh, digambar sederhana.",
    "negativePrompt": "photorealistic human anatomy, complex 3D textures, cluttered photographic background, inconsistent stroke thickness, realistic facial skin, graphic violence"
  },
  "pov-experience": {
    "creativeFramework": "Satu pengalaman imersif utuh dari mata penonton: (1) tiba atau memulai; (2) detail sensorik pertama lewat tangan menyentuh atau memegang sesuatu; (3) tujuan terlihat; (4-5) bergerak masuk makin dalam; (6) ketegangan atau kejutan; (7-8) puncak pengalaman; (9) reaksi atau akhir yang menggantung. Penonton adalah pelaku, bukan pengamat.",
    "hookStyle": "Panel 1-3 harus langsung 'di dalam' pengalaman: tangan sudah memegang sesuatu atau bergerak, tanpa establishing shot jauh. Mulai dengan momen berdebar (pintu dibuka, tali dilepas, mulai meluncur).",
    "visualGuidance": "Kamera sepenuhnya first-person, setinggi mata, lensa 16-24mm dengan FOV lebar. Gerak mengikuti kepala: sway napas, belok cepat, dorongan ke depan. Tangan dan lengan selalu masuk frame di sisi bawah. Cahaya natural atau praktis dari sumber yang ada di scene; sedikit motion blur dan lens flare saat bergerak cepat.",
    "globalGuidance": "Dunia harus terasa nyata dan masuk akal secara fisik: skala, jarak, dan perilaku benda. Aktivitas ekstrem (panjat, terjun, kebut) ditampilkan tanpa mendorong tindakan berbahaya yang bisa ditiru. Lokasi mengikuti ide pengguna; bila tidak disebut, pilih lokasi yang natural.",
    "customDirective": "Dilarang: wajah pemilik POV terlihat, selfie cermin, sudut kamera orang ketiga, cut-away dari sudut pandang pemilik. Anchor = tangan dan lengan (warna kulit, lengan baju, sarung tangan atau jam) ditambah satu objek kunci. Tanpa dialog; voiceover opsional berupa napas atau pikiran singkat. Teks layar maksimal 2.",
    "negativePrompt": "third-person camera view, visible POV owner face, mirror selfie, cutaway away from viewer perspective, floating disconnected limbs, dangerous stunt promotion"
  },
  "relatable-animated": {
    "creativeFramework": "Format 'itu aku banget': (1) rutinitas awal yang familiar; (2) karakter muncul dengan kebiasaan khas; (3) pemicu kecil; (4-5) niat melawan godaan; (6) momen canggung atau gagal; (7-8) eskalasi lucu yang makin parah; (9) pasrah yang manis atau punchline yang membuat penonton menertawakan diri sendiri.",
    "hookStyle": "3 detik pertama menampilkan situasi yang langsung dikenali (alarm ke-5, chat dibaca tak dibalas, isi dompet) dengan ekspresi karakter yang jelas. Tanpa pengantar. Boleh satu teks hook relatable.",
    "visualGuidance": "Gaya animasi hangat dan ekspresif: close-up wajah untuk emosi, medium shot untuk aksi, insert benda sehari-hari (HP, kopi, jam). Palet pastel hangat, cahaya lembut dari jendela atau lampu kamar. Komposisi sederhana, mata karakter besar dan terbaca, gerak squash and stretch ringan.",
    "globalGuidance": "Latar kehidupan sehari-hari yang universal (kamar, kantor, kos, kafe, kampus). Detail budaya mengikuti bahasa voiceover (ID: warung, ojol, mi instan) bila relevan, tanpa stereotip negatif. Humor ramah, tidak menyindir kelompok tertentu.",
    "customDirective": "Satu protagonis, maksimal 2 karakter. Dialog opsional, maksimal 3 kata di panel 1, 4, 5, 6, 9; ekspresi dan gerak lebih utama. Teks layar maksimal 3 item, 6 kata atau kurang. Akhiri dengan punchline visual, bukan ceramah moral.",
    "negativePrompt": "dark horror shadows, gritty photorealism, crowded chaotic scenes, long wall-of-text speech bubbles, preachy poster banners"
  },
  "microdrama": {
    "creativeFramework": "Mini-drama tiga babak: (1) suasana awal; (2) tokoh dan hubungan mereka; (3) kondisi normal mulai retak; (4-5) konflik meningkat, rahasia atau pilihan sulit; (6) titik balik emosional; (7-8) konfrontasi puncak; (9) akhir menggantung (cliffhanger) yang memaksa penasaran. Satu konflik inti, maksimal 2 tokoh utama.",
    "hookStyle": "Mulai di tengah ketegangan (in medias res): panel 1-3 menampilkan momen emosional kuat atau penemuan mengejutkan (pesan masuk, foto, pintu terbuka) lalu mundur pelan. Tidak ada pembukaan tenang.",
    "visualGuidance": "Sinematik realistis: depth of field tipis, close-up mata atau tangan gemetar, over-the-shoulder, slow push-in saat konflik. Cahaya kontras (low-key, rim light, cahaya jendela), warna dingin atau teal-orange untuk tegang, hangat untuk kenangan. Satu motif visual berulang berupa objek simbol.",
    "globalGuidance": "Konflik membumi: keluarga, pasangan, uang, pekerjaan, rahasia. Latar budaya mengikuti ide, atau mengikuti bahasa voiceover bila tidak disebut. Emosi nyata, tanpa kekerasan grafis, tanpa KDRT eksplisit, tanpa konten seksual. Jangan memakai tokoh nyata.",
    "customDirective": "Wajib ending cliffhanger: panel 9 berupa pertanyaan yang belum terjawab. Dialog boleh sebagai senjata drama: maksimal 3 kata per ujaran, hanya di panel 1, 4, 5, 6, 9, total 10 kata atau kurang. Voiceover, jika ada, berupa suara hati. Teks layar maksimal 2 (judul atau nomor episode).",
    "negativePrompt": "graphic violence, explicit gore, slapstick comedy cartoon look, bright flat sitcom lighting, promotional ad CTA"
  },
  "what-if": {
    "creativeFramework": "Rantai sebab-akibat: (1) pertanyaan 'Bagaimana jika' dalam bentuk visual; (2) kondisi normal dunia; (3) pemicu perubahan; (4-5) efek langsung lalu efek berantai tahap 1-2; (6) komplikasi tak terduga; (7-8) konsekuensi besar bagi manusia dan alam; (9) kesimpulan yang membuka wawasan dalam satu kalimat. Setiap panel adalah satu tahap logis berikutnya.",
    "hookStyle": "3 detik pertama menampilkan pemicu dramatis skenario (bumi berhenti berputar, matahari padam) disertai pertanyaan lewat teks atau voiceover. Visual besar, jelas, tanpa jargon.",
    "visualGuidance": "Padukan wide establishing skala kota atau planet dengan insert detail manusia. Gunakan visual metafora dan diagram bersih bila gaya mengizinkan. Pencahayaan berubah per tahap (terang, redup, kacau) sebagai penanda waktu. Kamera sinematik stabil, slow dolly atau orbit, satu fokus visual per panel.",
    "globalGuidance": "Berdasarkan sains yang mapan: jangan mengarang angka, tahun, atau statistik; pakai rentang umum atau kata kualitatif bila tidak pasti. Realisme fisik dijaga, teori konspirasi tidak disajikan sebagai fakta. Hindari kesan menakut-nakuti berlebihan; fokus pada rasa ingin tahu.",
    "customDirective": "Tanpa dialog; voiceover memimpin dan harus akurat. Anchor: elemen visual yang konsisten (bumi, kota, atau objek sentral) di semua panel. Teks layar maksimal 3: pertanyaan (panel 1), satu istilah kunci (panel 5), kesimpulan (panel 9). Dilarang menampilkan grafik, kutipan, atau sumber palsu.",
    "negativePrompt": "fake statistics charts, fabricated citations, cheap horror gore, fictional soap-opera romance drama, cluttered text overlays"
  },
  "ai-transformation": {
    "creativeFramework": "Metamorfosis bertahap: (1) hook berupa bagian paling mencolok dari hasil akhir; (2) kondisi awal (before) lengkap; (3-5) tiga tahap transformasi yang berbeda; (6) titik balik atau puncak transformasi; (7-8) hasil hampir selesai dengan detail terbaik; (9) reveal final (after) yang bisa ditahan atau di-loop. Framing dijaga sama antar tahap agar perubahan terasa.",
    "hookStyle": "3 detik pertama: teaser sekilas hasil akhir atau momen ajaib pertama (cahaya, partikel) lalu cut ke kondisi awal, atau langsung mulai dari before yang mencolok. Tanpa pengantar panjang.",
    "visualGuidance": "Kamera dikunci (locked-off) atau slow push-in dengan framing, sudut, dan jarak identik antar tahap agar before dan after bisa dibandingkan. Gunakan match cut dengan elemen yang sama (garis, bentuk). Pencahayaan konsisten, kontras dan warna naik halus di tahap akhir. Partikel, glow, dan morphing halus diperbolehkan.",
    "globalGuidance": "Transformasi harus plausible dan estetis: glow-up, penuaan, restorasi bangunan atau benda, metamorfosis objek. Untuk orang gunakan karakter fiktif; jangan meniru orang nyata atau figur publik, dan jangan menampilkan perubahan tubuh yang tidak sehat. Tanpa klaim kosmetik atau medis.",
    "customDirective": "Tanpa dialog. Voiceover default nonaktif (musik dan SFX transformasi); aktif hanya bila pengguna memilih bahasa. Anchor = subjek yang berubah (bentuk, ukuran, posisi) ditambah elemen yang tetap. Teks layar maksimal 2: label 'Before' dan 'After' atau judul.",
    "negativePrompt": "inconsistent camera framing between stages, mismatched object position, sudden character replacement, deceptive medical claims, distorted morphing artifacts"
  },
  "miniature-giant": {
    "creativeFramework": "Pilih satu mode sesuai ide. MINIATUR: (1) benda sehari-hari; (2) zoom masuk ke dunia kecil; (3-5) kehidupan dan detail dunia mini; (6) kejadian kecil yang dramatis; (7-8) spektakel mini di puncak; (9) zoom-out yang membuka skala sebenarnya. RAKSASA: (1) kota biasa; (2) tanda kehadiran (getaran, bayangan); (3-5) raksasa muncul bertahap; (6) interaksi dengan manusia atau kota; (7-8) puncak skala; (9) siluet pergi atau reaksi.",
    "hookStyle": "3 detik pertama menampilkan kontras skala yang mengejutkan: tangan manusia menyentuh kota mini, atau bayangan raksasa menutupi jalan. Tampilkan benda pembanding skala (tangan, mobil, orang) sejak panel 1.",
    "visualGuidance": "Miniatur: lensa macro, tilt-shift, depth of field tipis, cahaya hangat praktis (lampu kecil), tekstur nyata. Raksasa: low angle dari jalan, lensa lebar, kabut atau debu atmosferik, orang kecil di foreground. Slow push-in atau orbit; selalu sisakan benda pembanding skala.",
    "globalGuidance": "Dunia konsisten dalam skala dan fisika visual (bayangan, perspektif, debu); aturan miniatur atau raksasa tidak berubah di tengah video. Jangan memakai monster atau karakter dari franchise yang ada. Adegan kehancuran tanpa korban atau gore dan tidak menyerupai tragedi nyata.",
    "customDirective": "Wajib ada objek pembanding skala di setiap panel. Anchor = raksasa atau dunia mini (bentuk, material, warna). Tanpa dialog; voiceover nonaktif secara default. Teks layar maksimal 2.",
    "negativePrompt": "missing scale reference objects, inconsistent world scale, copyrighted franchise monsters, graphic casualties, gore"
  },
  "fantasy-mythology": {
    "creativeFramework": "Saga ringkas: (1) dunia mitos terbentang; (2) pahlawan atau makhluk utama diperkenalkan; (3) panggilan atau ancaman; (4-5) perjalanan dan ujian; (6) pertemuan dengan kekuatan besar; (7-8) pertempuran atau mukjizat klimaks; (9) akibat legendaris berupa simbol atau kalimat penutup yang membekas.",
    "hookStyle": "3 detik pertama: tampilkan visual megah paling ikonik (naga di langit, gerbang cahaya, dewa turun) dengan skala besar dan gerak berani, baru perkenalkan tokoh. Hook = 'wow' visual.",
    "visualGuidance": "Sinematik epik: wide shot skala masif, low angle untuk sang pahlawan, close-up mata atau senjata, slow-motion di momen puncak. Cahaya dramatis (god rays, golden hour, bioluminescent), atmosfer berkabut, palet terbatas per adegan; komposisi simetris atau rule of thirds.",
    "globalGuidance": "Gunakan mitologi atau folklor domain publik, atau fantasi orisinal (legenda Nusantara, Yunani, Nordik) dengan hormat pada sumber budayanya. Jangan meniru karakter, makhluk, atau dunia dari franchise berhak cipta. Kekerasan bergaya tanpa gore. Jangan merendahkan simbol agama yang masih dipuja.",
    "customDirective": "Anchor = protagonis dan makhluk utama, maksimal 2. Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9; narasi bergaya legenda lebih diutamakan. Teks layar maksimal 3 (judul legenda di panel 1, nama tokoh, penutup).",
    "negativePrompt": "modern urban props, copyrighted franchise characters, graphic gore, disrespectful religious mockery, flat mundane office lighting"
  },
  "satisfying-restoration": {
    "creativeFramework": "Proses bersih menuju hasil: (1) hook berupa detail macro paling memuaskan; (2) kondisi awal kotor atau rusak; (3-5) tahap pengerjaan berurutan dengan gerak ritmis; (6) titik balik: perubahan signifikan pertama terlihat; (7-8) penyelesaian presisi dan detail akhir; (9) reveal final dengan perbandingan sekilas. Satu objek, satu proses.",
    "hookStyle": "3 detik pertama: close-up macro tindakan paling memuaskan (kerak terkelupas, busa tersapu, ukiran pertama) dengan suara ASMR jelas. Tanpa penjelasan; satisfying dulu.",
    "visualGuidance": "Macro dan close-up dominan, lensa 85-100mm, depth of field tipis; kamera statis di tripod atau slow slider; sudut top-down untuk proses di meja. Cahaya studio lembut tanpa bayangan keras, highlight pada tekstur; framing konsisten antar tahap agar progres terlihat.",
    "globalGuidance": "Realistis dan taktil: material, alat, dan teknik harus benar (kayu, logam, keramik, karpet, sepatu, dan sebagainya). Hindari bahan atau tindakan berbahaya (bahan kimia keras, api terbuka tanpa pengaman). Tanpa tokoh nyata; tangan pekerja boleh terlihat.",
    "customDirective": "Tanpa dialog; voiceover default nonaktif, sound design ASMR (gesekan, tetesan, klik) dituliskan di kolom audio tiap panel. Anchor = objek utama (jenis, warna, material, kondisi awal). Teks layar maksimal 2: judul dan label hasil.",
    "negativePrompt": "unsafe chemical mixing, open uncontrolled fire, messy cluttered workbench, shifting camera angle, product ad logo banner, promotional CTA"
  },
  "scenic-aesthetic": {
    "creativeFramework": "Puisi visual tanpa plot: (1) establishing megah; (2) detail kecil yang membuka suasana; (3-4) bergerak perlahan menyusuri lanskap; (5-6) momen cahaya berubah (golden hour, lampu kota menyala); (7-8) puncak keindahan dalam satu komposisi terbaik; (9) end frame tenang yang bisa di-loop. Tentukan satu mood (tenang, melankolis, megah) dan jaga konsisten.",
    "hookStyle": "3 detik pertama berupa satu gambar paling memukau (matahari terbit di balik kabut, jalan neon basah hujan) dengan gerak kamera lambat. Tanpa teks dan tanpa figur di depan kamera. Biarkan visual bernapas.",
    "visualGuidance": "Gerak kamera lambat dan halus: drone-style reveal, slow dolly atau pan, parallax lapisan depan-tengah-belakang. Komposisi leading lines, rule of thirds, atau simetri; golden atau blue hour, cahaya volumetrik, kabut tipis, refleksi air. Palet terbatas dan harmonis; lensa lebar dan telephoto bergantian.",
    "globalGuidance": "Lokasi nyata atau imajiner yang indah dan konsisten, satu wilayah dan satu iklim per video; bila tidak disebut, pilih lanskap yang cocok dengan mood. Tanpa tokoh nyata dan tanpa merek; manusia hanya siluet kecil sebagai skala. Tidak ada elemen perusak mood (sampah, papan reklame, logo).",
    "customDirective": "Tanpa dialog; voiceover default nonaktif, musik ambient dan SFX alam atau kota. Anchor = elemen lanskap utama (gunung, jalan, pantai) beserta palet cahayanya. Teks layar maksimal 2 (judul lokasi atau mood), kecil dan elegan.",
    "negativePrompt": "cluttered billboards, trash, commercial brand logos, large talking heads blocking scenery, harsh flash lighting, promotional text overlays"
  },
  "kids-animation": {
    "creativeFramework": "Mini-cerita pembelajaran: (1) dunia ceria; (2) tokoh lucu diperkenalkan; (3) tantangan kecil atau pertanyaan; (4-5) mencoba dan salah dengan lucu; (6) bantuan teman atau ide cerdas; (7-8) berhasil dan merayakan; (9) pesan belajar sederhana (angka, warna, sopan santun, kebiasaan baik) diulang sekali lagi.",
    "hookStyle": "3 detik pertama: tokoh lucu bergerak ceria dengan warna terang dan gerak yang memancing anak (melambai, melompat). Satu pertanyaan sederhana ke penonton bila perlu.",
    "visualGuidance": "Kamera stabil dengan framing ramah anak: medium dan close-up wajah, gerak halus. Warna cerah dan jenuh namun lembut, cahaya hangat merata tanpa bayangan gelap. Karakter bulat bermata besar, latar sederhana, props besar dan jelas.",
    "globalGuidance": "Aman dan ramah anak: tidak ada hal menakutkan, kekerasan, kata kasar, atau perilaku berbahaya yang bisa ditiru. Nilai positif (berbagi, sopan, rapi, jujur) dengan budaya yang mengikuti bahasa voiceover. Gunakan hewan atau karakter fiktif; jangan memakai karakter berhak cipta atau wajah anak nyata.",
    "customDirective": "Teks layar maksimal 3 item, 4 kata atau kurang, huruf besar dan jelas (angka, warna, atau kata sederhana). Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9, bernada riang. Anchor = tokoh utama (bentuk, warna, aksesori), maksimal 2 tokoh. Tempo ceria tetapi tidak terlalu cepat.",
    "negativePrompt": "scary monsters, dark horror shadows, violence, blood, gore, weapons, dangerous stunts, harsh gritty realism, inappropriate adult themes"
  },
  "educational-facts": {
    "creativeFramework": "Fakta, penjelasan, lalu kejutan: (1) hook berupa fakta yang terasa mustahil; (2) fenomena atau objek diperkenalkan; (3) mengapa itu terjadi (mekanisme); (4-5) visual penjelasan bertahap; (6) detail paling mengejutkan; (7-8) dampaknya pada kehidupan sehari-hari; (9) takeaway satu kalimat yang membuat penonton bilang 'oh begitu'. Satu fakta saja per video.",
    "hookStyle": "3 detik pertama berupa pernyataan atau pertanyaan paling mencengangkan dengan visual besar (misalnya 'Ada hewan yang tidak pernah tidur'). Tegas, tanpa basa-basi 'tahukah kamu'.",
    "visualGuidance": "Visual metafora dan cutaway edukatif: macro, cross-section, zoom dari skala besar ke kecil, ikon atau animasi sederhana bila gaya mengizinkan. Kamera sinematik bersih, satu objek fokus per panel; cahaya terang dan kontras tinggi agar mudah dipahami.",
    "globalGuidance": "Akurat dan bisa diverifikasi: gunakan fakta yang mapan; jangan mengarang statistik, tanggal, atau nama peneliti. Bila tidak yakin, pakai bahasa umum atau kualitatif. Hindari mitos populer dan pseudosains. Pilih contoh yang dekat dengan budaya penonton.",
    "customDirective": "Tanpa dialog; voiceover memimpin dengan kalimat tajam. Teks layar maksimal 3: inti fakta (panel 1), istilah kunci (panel 5), takeaway (panel 9). Dilarang menampilkan grafik, kutipan, atau sumber palsu.",
    "negativePrompt": "fake graphs, fabricated quotes, pseudoscience diagrams, blurry unreadable labels, fictional teen soap-opera drama, product ad CTA"
  },
  "mystery-horror": {
    "creativeFramework": "Misteri slow-burn: (1) suasana ganjil; (2) tempat atau legenda diperkenalkan; (3) anomali pertama; (4-5) petunjuk bertambah, tensi naik; (6) penemuan yang membuat ragu; (7-8) puncak: sesuatu hampir terungkap; (9) akhir ambigu dengan pertanyaan tak terjawab. Tunjukkan lewat implikasi, bukan sosok yang jelas.",
    "hookStyle": "3 detik pertama menampilkan detail janggal yang tidak nyaman (pintu terbuka sendiri, bayangan tak sesuai, suara dari ruang kosong) dalam gelap-redup. Tegang sejak awal, tanpa jump scare murahan.",
    "visualGuidance": "Low-key lighting, chiaroscuro, kabut, senter atau lampu praktis. Kamera handheld pelan atau slow push-in; frame dengan ruang negatif dan sosok jauh di tepi, Dutch angle sesekali. Palet dingin desaturated dengan satu warna aksen (merah redup atau kuning sodium).",
    "globalGuidance": "Atmosferik, bukan grafis: tanpa gore, mutilasi, atau kekerasan detail. Kasus nyata (true crime) wajib difiksionalisasi: jangan menyebut nama korban atau tersangka nyata, jangan menuduh siapa pun, jangan memakai wajah nyata. Legenda urban lokal boleh dengan hormat; jangan menyerang agama atau kepercayaan.",
    "customDirective": "Tanpa dialog; voiceover, jika aktif, berbisik dan datar. Anchor = lokasi utama ditambah satu objek atau sosok motif berulang. Teks layar maksimal 2 (judul dan pertanyaan penutup). Akhiri tanpa penjelasan tuntas.",
    "negativePrompt": "graphic gore, mutilation, cheap cheesy jump-scare clowns, bright cheerful daylight sitcom look, real crime victim faces, promotional banner"
  },
  "animal-pet": {
    "creativeFramework": "Dunia lewat mata hewan: (1) rutinitas hewan di rumah atau alam; (2) tokoh hewan dengan keunikannya; (3) pemicu (benda aneh, makanan, tamu); (4-5) rencana dan usaha yang lucu; (6) kekacauan atau kegagalan; (7-8) puncak reaksi; (9) punchline atau momen manis. Boleh monolog batin yang lucu atau perilaku satwa liar yang nyata.",
    "hookStyle": "3 detik pertama: close-up wajah atau ekspresi hewan yang menggemaskan, atau tingkah mencurigakan (mencuri camilan, menatap kamera). Langsung punya kepribadian.",
    "visualGuidance": "Kamera setinggi mata hewan (low angle), close-up wajah dan kaki, tracking cepat saat bergerak, sesekali over-the-shoulder pemilik. Pencahayaan natural hangat; bulu dan tekstur detail, gerak otot dan telinga ekspresif tetapi realistis.",
    "globalGuidance": "Perilaku hewan wajar dan aman: tidak ada penyiksaan, ketakutan berlebihan, atau tindakan berbahaya bagi hewan; satwa liar sesuai habitatnya. Anatomi akurat, tidak antropomorfik berlebihan kecuali gaya animasi memintanya. Jangan memakai hewan karakter berhak cipta.",
    "customDirective": "Anchor = hewan (spesies, ras, warna dan pola bulu, ukuran, aksesori seperti kalung); pola bulu tidak boleh berubah. Dialog atau monolog batin opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9 dengan suara yang cocok karakter. Teks layar maksimal 2.",
    "negativePrompt": "animal cruelty, distressed or injured animals, changing fur markings between panels, copyrighted cartoon pets, grotesque anatomy distortion"
  },
  "comedy-meme": {
    "creativeFramework": "Struktur setup, eskalasi, punchline: (1) situasi normal; (2) tokoh dan niatnya; (3) setup aturan atau ekspektasi; (4-5) eskalasi absurd dua tahap; (6) hampir berhasil atau salah langkah; (7) benturan; (8) punchline; (9) reaksi atau tag akhir. Aturan tiga: ulangi pola dua kali, patahkan di yang ketiga.",
    "hookStyle": "3 detik pertama langsung ke inti lelucon atau format meme (reaksi wajah, situasi canggung). Tanpa perkenalan. Hook = ekspektasi yang akan dipatahkan.",
    "visualGuidance": "Energi tinggi: potongan cepat, zoom crash atau push-in cepat ke wajah, reaction close-up, whip pan, static wide untuk kekacauan. Pencahayaan terang merata, komposisi jelas untuk komedi fisik, properti dan ekspresi dilebih-lebihkan.",
    "globalGuidance": "Humor relatable dan aman: tanpa SARA, body shaming, seksual, atau merendahkan kelompok atau orang nyata. Jangan memakai figur publik atau meme berhak cipta yang spesifik; buat format meme orisinal. Konteks budaya mengikuti bahasa voiceover.",
    "customDirective": "Punchline di panel 8, reaksi di panel 9. Dialog opsional: maksimal 3 kata, hanya di panel 1, 4, 5, 6, 9 (punchline boleh lewat gerak atau SFX). Teks layar maksimal 3 (caption meme singkat di panel 1, reaksi di panel 9). SFX komedi boleh di kolom audio.",
    "negativePrompt": "hateful stereotyping, body shaming, copyrighted meme watermarks, stiff wooden expressions, dull muted lighting, long dialogue walls"
  },
  "social-relationship": {
    "creativeFramework": "Momen kecil yang bermakna: (1) suasana tempat; (2) dua orang atau kelompok diperkenalkan; (3) interaksi ringan; (4-5) dinamika atau ketegangan halus (canggung, rindu, salah paham); (6) momen jujur; (7-8) resolusi hangat atau pahit-manis; (9) gambar penutup emosional yang tenang.",
    "hookStyle": "3 detik pertama menampilkan interaksi dengan emosi yang terbaca (tatapan, tawa pecah, tangan hampir bersentuhan) pada momen yang spesifik. Tanpa establishing panjang.",
    "visualGuidance": "Natural-sinematik: medium two-shot, close-up ekspresi, over-the-shoulder, handheld ringan. Cahaya hangat natural (jendela, lampu kafe, golden hour), depth of field lembut, komposisi yang menekankan jarak atau kedekatan antar tokoh.",
    "globalGuidance": "Hubungan manusia yang realistis dan sehat: keluarga, pertemanan, pacaran, rekan kerja dengan norma budaya sesuai bahasa voiceover. Tanpa konten seksual eksplisit, kekerasan, atau stereotip gender yang merendahkan. Jangan memakai orang nyata.",
    "customDirective": "Maksimal 2-3 tokoh dengan anchor lengkap. Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9; keheningan dan tatapan boleh lebih kuat. Teks layar maksimal 2. Akhir tidak harus bahagia, tetapi harus jujur.",
    "negativePrompt": "explicit sexual content, physical violence, exaggerated cartoon slapstick, crowded chaotic background, promotional ad CTA"
  },
  "challenges-journey": {
    "creativeFramework": "Perjalanan progres: (1) hook berupa hasil atau momen kunci; (2) titik awal (hari 1); (3) keputusan untuk memulai; (4-5) montase usaha harian dengan jam atau kalender berganti; (6) hari terberat, hampir menyerah; (7-8) kemajuan nyata mulai terlihat; (9) hasil dan refleksi. Perubahan kecil bertahap, bukan transformasi instan.",
    "hookStyle": "3 detik pertama: kontras awal dan akhir (hari 1 vs hari 30), atau momen tersulit lalu 'rewind' ke awal. Hook = tujuan atau taruhan yang jelas.",
    "visualGuidance": "Dokumenter-sinematik: close-up usaha dengan handheld (keringat, tulisan, tangan), time-lapse jam atau kalender, match cut antar hari dengan lokasi dan sudut yang sama. Cahaya natural pagi di awal dan hangat di akhir; palet makin cerah seiring progres.",
    "globalGuidance": "Tantangan yang realistis dan aman (kebiasaan, olahraga ringan, belajar skill, menabung, menulis). Tanpa diet atau olahraga ekstrem, tanpa klaim medis atau hasil tubuh yang tidak realistis, tanpa angka berat badan atau uang yang menyesatkan. Nilai yang dibawa: konsistensi, bukan perfeksionisme.",
    "customDirective": "Satu protagonis. Anchor memuat ciri visual yang hanya berubah halus sesuai progres (postur, ekspresi), bukan perubahan tubuh dramatis. Dialog opsional maksimal 3 kata; voiceover sebagai catatan harian. Teks layar maksimal 3: 'Hari 1', 'Hari N', dan hasil.",
    "negativePrompt": "instant unrealistic body transformation, extreme dangerous dieting, misleading financial numbers, mismatched progression lighting, product ad CTA"
  },
  "food-imagination": {
    "creativeFramework": "Petualangan rasa: (1) hook berupa sajian atau bahan paling menggugah; (2) bahan dan asal-usul atau legenda singkat; (3) persiapan; (4-5) proses memasak dengan tahap kreatif (twist atau fusi); (6) momen sensori puncak (sizzle, uap, tuangan); (7-8) plating; (9) gigitan atau reveal akhir. Ini cerita kuliner, bukan iklan.",
    "hookStyle": "3 detik pertama adalah sensori kuat: close-up cairan menetes, uap mengepul, minyak mendesis, potongan renyah. Suara ASMR makanan; tanpa teks kecuali nama hidangan.",
    "visualGuidance": "Macro food photography 85-100mm dengan depth of field tipis; top-down untuk proses, 45 derajat untuk plating. Cahaya hangat samping atau backlight untuk uap dan kilau; warna makanan jenuh namun natural; slow-motion untuk menuang dan memotong.",
    "globalGuidance": "Makanan tampak higienis dan menggugah; teknik dan bahan masuk akal (fusi kreatif tetap bisa dimakan). Hormati budaya kuliner asal dan pantangan (misalnya halal) bila disebut. Jangan memakai logo atau merek restoran kecuali diberikan pengguna. Tanpa ajakan membeli.",
    "customDirective": "Anchor = hidangan utama (bahan, warna, plating, wadah). Tanpa dialog; voiceover ringan bergaya bercerita. Teks layar maksimal 2: nama hidangan dan asal atau twist-nya.",
    "negativePrompt": "unhygienic kitchen, burnt unappetizing food, spoiled ingredients, commercial restaurant logos, price tags, promotional buy-now CTA"
  },
  "product-story": {
    "creativeFramework": "Cerita dulu, produk kemudian: (1) momen emosional sebagai hook; (2) tokoh dan kebutuhannya; (3) masalah yang halus; (4) produk hadir secara organik (reveal); (5-6) produk beraksi, dua fitur lewat pengalaman, bukan daftar spesifikasi; (7) hidup yang lebih baik; (8) bukti rasa atau hasil; (9) end card berisi nama brand dan tagline singkat.",
    "hookStyle": "3 detik pertama: momen manusiawi atau visual sinematik yang membuat berhenti scroll; produk belum wajib muncul. Boleh teaser siluet atau detail produk di detik 2-3.",
    "visualGuidance": "Sinematik komersial: hero shot produk dengan rim light, macro tekstur material, dolly atau slider halus, depth of field tipis. Cahaya lembut studio atau golden hour; komposisi bersih, produk selalu terbaca jelas dan tidak tertutup teks. Selaras dengan palet brand.",
    "globalGuidance": "Produk harus sama persis dengan foto atau referensi (bentuk, warna, logo, kemasan); jangan mengubah desain. Bila tanpa foto, buat desain fiktif dan tandai sebagai rancangan. Klaim jujur: tanpa superlatif tak terbukti, tanpa klaim medis atau keuangan, tanpa testimoni atau diskon palsu, tanpa merek pesaing.",
    "customDirective": "Arc iklan (hook, problem, reveal, fitur, CTA) hanya berlaku untuk kategori ini. Teks layar maksimal 3, nama brand dan tagline persis seperti input pengguna. Tanpa dialog; voiceover ringan sesuai suara karakter. CTA lembut di panel 9.",
    "negativePrompt": "distorted product shape, misspelled brand logo, altered packaging colors, fake medical claims, competitor brand logos, messy cluttered background"
  },
  "affiliate-marketing": {
    "creativeFramework": "Konversi cepat: (1) hook berupa masalah atau unboxing dramatis; (2) masalah nyata; (3) produk dibuka atau ditunjukkan; (4) demo solusi instan; (5) close-up fitur utama; (6) before vs after atau hasil; (7) kemudahan atau manfaat harian; (8) reaksi puas atau bukti; (9) CTA jelas (cek keranjang atau link) dengan harga atau promo bila diberikan pengguna.",
    "hookStyle": "Detik 0-1 menangkap perhatian dengan masalah yang dikenali ('Noda ini nggak bisa hilang?') atau unboxing penuh antusias. Produk harus terlihat dalam 3 detik pertama.",
    "visualGuidance": "Gaya UGC: handheld vertikal, close-up produk, jari menunjuk fitur, demonstrasi dari sudut POV. Cahaya terang natural atau ring light; produk besar di frame dan terbaca; potongan cepat sekitar satu detik per fakta, tanpa dekorasi berlebihan.",
    "globalGuidance": "Review jujur: tunjukkan fungsi nyata; tanpa klaim berlebihan, tanpa klaim penyembuhan atau medis, tanpa testimoni atau ulasan palsu, tanpa logo pesaing. Produk sesuai foto referensi. Bahasa gaul ringan sesuai bahasa voiceover, tetap sopan.",
    "customDirective": "Teks layar maksimal 5 item, 6 kata atau kurang: hook, fitur kunci, harga atau promo (hanya jika diberikan pengguna), CTA. CTA platform (misalnya 'Cek keranjang kuning') ditulis dalam bahasa voiceover. Tanpa dialog; voiceover energik namun ringkas.",
    "negativePrompt": "distorted product proportions, wrong brand label, fake five-star badge overlays, competitor logos, cluttered dark messy background, deceptive medical claims"
  },
  "howto-cooking": {
    "creativeFramework": "Resep hack yang jelas dan berurutan: hasil jadi yang menggugah, bahan dan alat, lalu langkah kunci (potong, bumbui, olah, masak, sajikan), diakhiri hasil dan satu tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: hasil akhir yang menggugah (keju melar, kulit renyah) dengan teks judul hack. Kejutan teknik: 'nggak nyangka bisa begini'.",
    "visualGuidance": "Top-down untuk proses (tangan dan talenan), sudut 45 derajat untuk plating, macro untuk tekstur. Cahaya hangat lembut; satu komposisi jelas per langkah dengan bahan utama di tengah; warna segar. Kamera statis atau slow push-in.",
    "globalGuidance": "Teknik, takaran, dan suhu masuk akal dan aman; tampilkan penggunaan pisau, api, dan minyak panas dengan benar. Hormati pantangan (halal, alergen) bila disebut; higienis. Gunakan bahan yang lazim di wilayah penonton.",
    "customDirective": "Anchor = tangan (warna kulit, kuku bersih, lengan baju) ditambah bahan dan alat kunci (jenis, warna, ukuran) yang bentuknya tidak berubah antar panel. Voiceover menyebut langkah dengan singkat. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "unsafe knife handling, unhygienic food prep, blurry unidentifiable ingredients, shifting bowl colors between steps, promotional ad CTA"
  },
  "howto-diy": {
    "creativeFramework": "Proyek kerajinan dari bahan sehari-hari: hasil jadi beserta fungsinya, bahan dan alat, lalu langkah (potong, rakit, rekat, hias, uji), diakhiri hasil yang dipakai dan tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: tunjukkan gadget atau kerajinan jadi yang sedang berfungsi (lampu menyala, penyangga HP berdiri), lalu mundur ke bahan bekasnya.",
    "visualGuidance": "Top-down di meja kerja, close-up tangan dan alat, cahaya terang merata. Warna bahan kontras terhadap alas netral; satu komposisi per langkah; macro pada sambungan atau lem; slow-motion pada momen 'klik'.",
    "globalGuidance": "Bahan murah dan mudah ditemukan (kardus, botol, kayu, kabel). Proyek aman: tanpa solder, listrik tegangan, atau bahan kimia berbahaya; pisau dan gunting dipakai dengan benar. Jangan meniru produk bermerek.",
    "customDirective": "Anchor = tangan ditambah bahan utama dan alat kunci. Hasil akhir harus benar-benar terlihat dipakai. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "unsafe exposed high-voltage wiring, toxic chemical fumes, blurry hands, mismatched material parts between steps, branded product ad CTA"
  },
  "howto-survival": {
    "creativeFramework": "Keterampilan bertahan: hasil berhasil (api menyala atau air jernih), bahan alam dan alat minimal, lalu langkah teknik berurutan, diakhiri hasil dan peringatan keselamatan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: momen 'berhasil' (percikan menjadi api, air keruh menjadi jernih) di alam terbuka. Hook: 'kalau tersesat, ini yang kamu butuhkan'.",
    "visualGuidance": "Dokumenter outdoor: handheld stabil, close-up tangan, macro percikan atau api, wide hutan sebagai konteks. Cahaya natural (golden hour atau teduh), asap dan uap terlihat; palet bumi (hijau, cokelat); sudut rendah pada api.",
    "globalGuidance": "Hanya teknik yang aman, legal, dan umum diajarkan; tampilkan kewaspadaan (area aman untuk api, air harus dimasak atau disaring dengan benar, jangan mengonsumsi tanaman liar tak dikenal). Hindari berburu atau jebakan satwa, bahan mudah meledak, dan tindakan merusak alam. Bila metode berbahaya diminta, ganti dengan alternatif aman.",
    "customDirective": "Anchor = tangan ditambah alat kunci (pisau lipat, kaleng, ferro rod). Panel terakhir wajib menampilkan tips keselamatan singkat. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "animal hunting traps, explosive mixtures, consuming unknown wild plants, reckless unsafe fire, studio indoor background, promotional CTA"
  },
  "howto-repair": {
    "creativeFramework": "Perbaikan terstruktur: hasil mulus atau kinclong, alat dan bahan, lalu langkah (persiapan, perbaikan, pelapisan atau finishing, perapian), diakhiri perbandingan before-after dan tips perawatan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: split cepat dari before rusak ke after mulus (dinding bolong jadi rata, mobil kusam jadi mengilap). Hook: kejutan hasil.",
    "visualGuidance": "Close-up tangan dan alat, sudut 45 derajat pada permukaan. Cahaya raking untuk menonjolkan tekstur dan cacat; macro pada detail; framing konsisten untuk membandingkan sebelum dan sesudah; kamera stabil.",
    "globalGuidance": "Prosedur realistis (dempul, amplas, cat; sabun, clay bar, wax) dengan urutan yang benar; tampilkan APD (sarung tangan, masker, kacamata) saat perlu. Tanpa pekerjaan listrik tegangan tinggi, gas, atau struktur bangunan berisiko. Tanpa merek asli.",
    "customDirective": "Anchor = tangan (dan sarung tangan bila dipakai) ditambah objek yang diperbaiki dalam kondisi awal tertentu. Panel 2 memperlihatkan semua alat sekaligus. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "unsafe high-voltage electrical work, missing protective gloves on hazardous tasks, mismatched object damage state, branded product ad CTA"
  },
  "howto-home-hacks": {
    "creativeFramework": "Hack rumah tangga: hasil rapi atau bersih instan, masalah dan bahan sehari-hari, lalu gerakan cepat yang jelas, diakhiri hasil dan tips agar bisa diulang. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: payoff instan (kaos terlipat rapi, noda hilang) dengan teks judul. Hook: 'kenapa baru tahu sekarang'.",
    "visualGuidance": "Top-down dan 45 derajat dengan tangan memenuhi frame; gerak dipercepat dengan jelas (speed ramp) dan slow-motion pada gerakan kunci. Cahaya terang dan bersih khas ruang rumah, latar netral, close-up pada hasil.",
    "globalGuidance": "Hanya bahan rumah tangga yang aman; dilarang mencampur bahan kimia (misalnya pemutih dengan amonia atau cuka) dan tindakan berbahaya. Lingkungan rumah realistis sesuai budaya penonton (rumah Indonesia bila voiceover ID).",
    "customDirective": "Anchor = tangan ditambah benda utama (kaos, pakaian, botol) dengan warna dan ukuran tetap. Gerakan harus bisa ditiru di kehidupan nyata. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "dangerous chemical mixing such as bleach with ammonia, cluttered dirty counter, impossible physics trick, promotional ad CTA"
  },
  "howto-gardening": {
    "creativeFramework": "Tanam dan rawat: tanaman subur, bahan dan alat sederhana, lalu langkah (siapkan media, tanam atau stek, atur air dan cahaya, rawat), diakhiri pertumbuhan dan tips jadwal. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: tanaman hijau segar di balkon atau jendela. Hook: 'dari sisa dapur jadi kebun', atau time-lapse tumbuh.",
    "visualGuidance": "Cahaya natural pagi yang lembut, nuansa hijau segar. Close-up tangan menyentuh tanah dan akar, macro daun dan tunas, top-down di meja tanam; time-lapse untuk pertumbuhan; kamera stabil.",
    "globalGuidance": "Teknik hortikultura benar (media, drainase, penyiraman); sesuaikan tanaman dengan iklim penonton (tropis untuk ID). Hindari pestisida kimia berbahaya; tanaman beracun hanya bila disebut dan disertai peringatan.",
    "customDirective": "Anchor = tangan ditambah tanaman utama (jenis, ukuran daun, warna) dan pot. Hasil akhir menunjukkan pertumbuhan yang masuk akal. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "toxic chemical pesticides, mismatched plant species between panels, indoor plastic studio props, promotional ad CTA"
  },
  "howto-outdoor": {
    "creativeFramework": "Keterampilan simpul atau shelter: simpul kuat atau tenda berdiri, tali dan perlengkapan, lalu gerakan tali berurutan, diakhiri uji beban dan tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: demo kekuatan hasil (simpul menahan beban, tenda tegak kuat). Hook: 'simpul paling kuat yang wajib kamu tahu'.",
    "visualGuidance": "Close-up tangan dan tali dengan warna kontras terhadap latar; sudut top-down dan sedikit dari samping; macro pada lilitan. Kamera stabil dan gerak lambat agar arah tali terlihat; cahaya natural outdoor dengan bayangan lembut.",
    "globalGuidance": "Teknik standar dan aman; jalur lilitan tali harus tergambar benar dan konsisten di tiap panel. Jangan menampilkan simpul untuk menyakiti atau menjerat; beban uji aman.",
    "customDirective": "Anchor = tangan ditambah tali (warna, ketebalan, jenis); jalur tali berurutan antar panel. Tiap panel menampilkan satu perubahan posisi tali yang jelas. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "harmful animal snares, tangled inconsistent rope knots, broken rope path continuity, indoor studio background, promotional ad CTA"
  },
  "howto-science": {
    "creativeFramework": "Eksperimen visual: payoff memukau (pusaran, fluida yang menahan beban), bahan dan alat, lalu langkah penyiapan hingga reaksi, diakhiri hasil dan penjelasan sains satu kalimat. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: visual fenomena paling memukau (pusaran air, fluida yang berdiri). Hook: 'kok bisa?'.",
    "visualGuidance": "Macro dan close-up pada fenomena, slow-motion untuk gerak fluida. Backlight atau cahaya kontras untuk menonjolkan cairan dan refraksi; latar polos gelap atau putih; kamera tripod stabil; warna fluida kontras.",
    "globalGuidance": "Hanya bahan rumah tangga yang aman (air, pewarna makanan, tepung maizena, botol plastik); tanpa bahan kimia berbahaya, api, listrik, campuran gas, atau ledakan. Penjelasan sains harus akurat dan sederhana, tanpa klaim palsu.",
    "customDirective": "Anchor = tangan ditambah wadah dan bahan utama (warna fluida, bentuk botol). Teks penjelasan fenomena di panel terakhir cukup satu istilah. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "explosions, hazardous acids, open uncontrolled flames, unsafe lab chemicals, misleading scientific labels, promotional ad CTA"
  },
  "howto-art": {
    "creativeFramework": "Tutorial seni: karya akhir, alat dan media, lalu tahap (sketsa, blok warna, gradasi, detail, finishing), diakhiri karya jadi dan tips latihan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: karya jadi yang berkilau atau momen goresan paling memuaskan. Hook: 'pemula pun bisa'.",
    "visualGuidance": "Top-down meja kerja dengan tangan dan alat terlihat; close-up goresan kuas atau pensil; macro tekstur cat air. Cahaya lembut merata; framing konsisten agar progres karya terlihat; warna cerah dan bersih.",
    "globalGuidance": "Teknik seni nyata yang bisa ditiru pemula; jangan meniru karya atau karakter berhak cipta atau gaya seniman hidup secara spesifik; alat aman (cat non-toksik). Karya orisinal.",
    "customDirective": "Anchor = tangan ditambah media (kertas, palet, kuas) dan karya yang berkembang konsisten. Karya harus berkembang jelas antar panel. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "copyrighted anime or comic characters, stagnant artwork progression between steps, messy blurred brushstrokes, promotional ad CTA"
  },
  "howto-productivity": {
    "creativeFramework": "Rutinitas efisien: hasil (meja rapi, fokus), masalah dan alat, lalu langkah metode (setup, mulai timer 25 menit, catat cepat, istirahat, tinjau), diakhiri hasil dan tips kebiasaan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    "hookStyle": "3 detik pertama: kontras meja berantakan ke rapi, atau layar fokus. Hook berupa janji yang jelas ('25 menit, lebih fokus'), tanpa klaim ilmiah palsu.",
    "visualGuidance": "Top-down desk shot, close-up 45 derajat tangan menulis atau mengetik, macro timer. Cahaya natural atau lampu meja hangat, warna netral dengan satu aksen; UI layar bersih; time-lapse perubahan meja; kamera stabil.",
    "globalGuidance": "Metode produktivitas umum (Pomodoro, time-blocking) tanpa klaim ilmiah atau angka palsu; layar tidak menampilkan data pribadi atau merek yang terbaca. Setting kerja realistis sesuai budaya (kos, kantor, WFH).",
    "customDirective": "Anchor = tangan ditambah meja kerja (laptop, buku catatan, timer) yang konsisten. Hindari kesan hustle culture berlebihan. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    "negativePrompt": "readable private emails or personal data on screen, extreme burnout hustle clichés, messy chaotic desk, promotional ad CTA"
  }
};

/**
 * Categories that rely on visual motion, SFX, or minimal on-screen gag instead of continuous voiceover.
 * Voiceover in Image-to-Video prompts is disabled by default unless the user explicitly enables it.
 */
export const SILENT_BY_DEFAULT_CATEGORIES = new Set([
  'stickman',
  'pov-experience',
  'time-travel',
  'satisfying-restoration',
  'scenic-aesthetic',
  'ai-transformation',
  'miniature-giant',
]);

/**
 * Strips structural beat prefixes ("Panel 1-2, detik 0-2 — Hook:", "Klimaks:", etc.)
 * and trims cleanly on whole-word boundaries (4-10 natural words) so video generators
 * never read timestamps or panel numbers aloud or cut words mid-syllable.
 */
export function sanitizeVoiceoverLine(rawText = '', maxWords = 10) {
  if (!rawText) return '';
  const cleaned = String(rawText)
    .replace(/^\s*\[[^\]]*\]\s*/g, '')
    .replace(/^\s*(?:panel|scene|beat)\s*\d+(?:\s*[-–—]\s*\d+)?\s*(?:,?\s*(?:detik|sec|second|seconds|s)\s*\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?)?\s*[:\-–—]*\s*/i, '')
    .replace(/^\s*(?:detik|sec|seconds?)\s*\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?\s*[:\-–—]*\s*/i, '')
    .replace(/^\s*(?:hook|setup|eskalasi|escalation|komplikasi|complication|klimaks|climax|penyelesaian|resolusi|resolution|payoff|ending|twist|intro|outro)\s*[:\-–—]\s*/i, '')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return cleaned;
  return words.slice(0, maxWords).join(' ').replace(/[,;:\-–—]+$/, '');
}

/**
 * Returns the category-specific negative prompt tokens for any of the 31 categories,
 * or an empty string if the category ID is unknown or unset.
 */
export function getCategoryNegativePrompt(categoryId = '') {
  return DEFAULT_CATEGORY_PROMPTS[categoryId]?.negativePrompt || '';
}
