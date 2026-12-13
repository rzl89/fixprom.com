/**
 * Fixprom — Single Source of Truth for SEO Topic-Clusters, Dynamic Route Metadata,
 * Visible Landing Page FAQ (100% synced with JSON-LD FAQPage), and Build-Time Static Pre-Rendering.
 *
 * Primary Focus:
 *  - Cluster 1: AI Video Prompt Generator & Character Consistency (Google Veo 3.1, Google Flow, Kling 3.0, Seedance 2.5, OpenAI Sora 2, Runway Gen-4.5)
 *  - Cluster 3: Viral Short-Form Creator Formats (Time Travel Historical VLOG, 3D Kids Animation, Stickman Storytime, Interactive First-Person POV, 31 Categories)
 *  - Language Priority: Bahasa Indonesia Primary + English International Support
 */

import { LONGTAIL_VIRAL_CATEGORY_GUIDES } from './seo-longtail-category-guides.mjs';

export const SEO_LAST_UPDATED = '2026-12-08';
export const SITE_ORIGIN = 'https://www.fixprom.com';
export const DEFAULT_INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const NOINDEX_ROBOTS = 'noindex, nofollow';

export const LANDING_FAQ_ITEMS = [
  {
    id: 'faq-what-is-fixprom',
    questionId: 'Apa itu Fixprom dan bagaimana cara membuat prompt video AI yang konsisten?',
    answerId:
      'Fixprom adalah studio generator prompt video AI dan storyboard visual 8/9 panel untuk kreator TikTok, YouTube Shorts, dan Instagram Reels. Anda cukup memilih 1 dari 31 kategori konten viral, memilih gaya sinematik dari 26 gaya visual, opsional mengunggah foto referensi wajah (IMAGE_A), lalu Fixprom otomatis menyusun gambar storyboard serta kode JSON Image-to-Video siap tempel ke Google Veo 3.1 (Google Flow), Kling 3.0, Seedance 2.5, OpenAI Sora 2, dan Runway Gen-4.5.',
    questionEn: 'What is Fixprom and how do I create consistent AI video prompts?',
    answerEn:
      'Fixprom is an AI video prompt generator and 8/9-panel visual storyboard studio for TikTok, YouTube Shorts, and Instagram Reels creators. Pick 1 of 31 viral content categories, choose from 26 cinematic visual styles, optionally attach a face reference photo (IMAGE_A), and Fixprom compiles both a visual storyboard contact sheet and synchronized Image-to-Video JSON prompts for Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, OpenAI Sora 2, and Runway Gen-4.5.',
  },
  {
    id: 'faq-character-consistency',
    questionId: 'Bagaimana cara menjaga wajah dan pakaian karakter tetap konsisten di semua adegan video AI?',
    answerId:
      'Fixprom mengatasi masalah wajah berubah (character drift) melalui tiga lapisan pengunci: (1) Canonical Anchor Description yang menyalin deskripsi fisik, usia, warna kulit, gaya rambut/hijab, dan kostum secara verbatim ke seluruh panel dan timeline video; (2) Kunci Wajah IMAGE_A (REF_CHARACTER_01) dengan pilihan Kostum Utuh atau Kostum Adaptif Lintas Era; serta (3) Lembar Storyboard Visual 8/9 Panel sebagai referensi gambar tunggal sebelum dianimasikan menjadi video.',
    questionEn: 'How does Fixprom keep character faces and outfits consistent across AI video scenes?',
    answerEn:
      'Fixprom prevents character drift through a 3-layer lock: (1) Canonical Anchor Description injected verbatim across every panel and video timeline action; (2) IMAGE_A (REF_CHARACTER_01) Face Identity Lock supporting full outfit lock or era-adaptive wardrobe; and (3) an 8/9-panel visual storyboard contact sheet used as a unified Image-to-Video source.',
  },
  {
    id: 'faq-supported-ai-models',
    questionId: 'Generator AI video apa saja yang didukung oleh compiler prompt Fixprom?',
    answerId:
      'Fixprom mendukung kompilasi sintaks khusus untuk 12 engine video & gambar AI populer: Google Veo 3.1 & Google Flow (4K optical capture + dialog Bahasa Indonesia), Kling 3.0 Omni (multi-speaker lip-sync & kontrol kamera), ByteDance Seedance 2.5 (multi-scene character continuity), OpenAI Sora 2, Runway Gen-4.5, Alibaba Wan 2.2, Luma Ray 3.2, MiniMax Hailuo 2.3, PixVerse v4, Pika 2.2, Midjourney v6.1 (--cref), dan Flux.',
    questionEn: 'Which AI video and image models does Fixprom support?',
    answerEn:
      'Fixprom compiles native vendor-aligned prompts for Google Veo 3.1 & Google Flow, Kling 3.0 Omni, ByteDance Seedance 2.5, OpenAI Sora 2, Runway Gen-4.5, Alibaba Wan 2.2, Luma Ray 3.2, MiniMax Hailuo 2.3, PixVerse v4, Pika 2.2, Midjourney v6.1 (--cref), and Flux.',
  },
  {
    id: 'faq-viral-creator-formats',
    questionId: 'Format konten kreator viral apa saja yang bisa dibuat di Fixprom?',
    answerId:
      'Fixprom menyediakan 31 kategori konten berbasis riset tren TikTok, Reels, dan YouTube Shorts, termasuk VLOG Perjalanan Waktu & POV Sejarah Nusantara (Majapahit, Sunda Kelapa, Borobudur), Animasi 3D Edukasi & Cerita Anak bergaya Pixar + ASMR, Animasi Stickman Storytime Komedi, Pengalaman First-Person POV Interaktif, Microdrama Plot-Twist, Simulasi Sains Bagaimana Jika, hingga Iklan Produk & Affiliate UGC.',
    questionEn: 'What viral short-form creator formats can I build with Fixprom?',
    answerEn:
      'Fixprom covers 31 research-backed short-form categories including Historical Time-Travel Selfie Vlogs & POV, Stylized 3D Pixar Kids Animation with ASMR, Relatable Stickman Storytime Comedy, Interactive First-Person POV, Vertical Microdrama, 3D Science What-If Explainers, Satisfying ASMR Restoration, and UGC Product Ads.',
  },
  {
    id: 'faq-indonesian-voiceover',
    questionId: 'Apakah Fixprom mendukung prompt dialog dan voiceover Bahasa Indonesia yang natural?',
    answerId:
      'Ya. Fixprom mendukung dialog karakter langsung (on-camera lip-sync) maupun narasi voiceover dalam Bahasa Indonesia kontemporer, Bahasa Inggris, Bahasa Jawa, Bahasa Sunda, serta mode Tanpa Suara (Visual & ASMR SFX murni). Batas jumlah kata dihitung otomatis menyesuaikan durasi 10, 15, 30, hingga 60 detik agar suara tidak terpotong di akhir video.',
    questionEn: 'Does Fixprom support natural Bahasa Indonesia dialogue and voiceover prompts?',
    answerEn:
      'Yes. Fixprom supports both on-camera character lip-sync dialogue and narrator voiceover in natural Indonesian, English, Javanese, Sundanese, or pure silent ASMR/SFX mode, automatically budgeting word counts across 10s, 15s, 30s, and 60s timelines so speech never cuts off abruptly.',
  },
  {
    id: 'faq-mcp-integration',
    questionId: 'Bagaimana cara menghubungkan Fixprom ke ChatGPT, Claude, dan Gemini?',
    answerId:
      'Fixprom menyediakan Remote MCP Server resmi di https://www.fixprom.com/api/mcp dengan autentikasi OAuth 2.1 dan API Key Creator Pro. Anda dapat langsung memilih dari 31 kategori konten, mengunci karakter, menghasilkan storyboard JSON tervalidasi, serta mendapatkan paket prompt per-panel langsung di dalam ChatGPT, Claude, maupun Gemini.',
    questionEn: 'How do I connect Fixprom to ChatGPT, Claude, and Gemini via MCP?',
    answerEn:
      'Fixprom provides an official Remote MCP Server at https://www.fixprom.com/api/mcp secured with OAuth 2.1 and Creator Pro API Keys, enabling interactive 31-category selection, character locking, deterministic JSON validation, and per-panel image/video prompts inside ChatGPT, Claude, and Gemini.',
  },
];

export const SEO_ROUTE_META = {
  '/': {
    path: '/',
    titleId:
      'Fixprom — Generator Prompt Video AI Konsisten Karakter & Storyboard Viral (Veo 3.1, Kling 3.0, Sora 2)',
    titleEn:
      'Fixprom — Consistent Character AI Video Prompt Generator & 9-Panel Storyboard Studio (Veo 3.1, Kling 3.0, Sora 2)',
    descriptionId:
      'Generator prompt video AI Bahasa Indonesia dengan pengunci wajah & konsistensi karakter otomatis untuk Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, dan Sora 2. Dilengkapi 31 kategori konten viral (Time Travel Sejarah, Animasi 3D Anak, Stickman, POV), 26 gaya visual, dan MCP ChatGPT/Claude/Gemini.',
    descriptionEn:
      'AI video prompt generator and 8/9-panel visual storyboard studio with automatic face & character consistency lock for Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, and OpenAI Sora 2 across 31 viral TikTok, Reels & YouTube Shorts categories.',
    keywords:
      'generator prompt video ai, prompt google veo 3.1 bahasa indonesia, prompt google flow, prompt kling 3.0 konsisten karakter, prompt seedance 2.5, prompt sora 2, cara konsisten wajah di video ai, prompt ai time travel sejarah indonesia, prompt animasi 3d anak ai, prompt animasi stickman, prompt pov tiktok viral, storyboard video ai, fixprom',
  },
  '/katalog-kategori': {
    path: '/katalog-kategori',
    titleId:
      '31 Kategori Ide Konten TikTok, Reels & Shorts Viral + 26 Gaya Visual Video AI — Fixprom',
    titleEn:
      '31 Viral TikTok, Reels & Shorts Content Categories + 26 AI Video Visual Styles — Fixprom',
    descriptionId:
      'Katalog lengkap 31 kategori ide konten video pendek viral dan 26 gaya visual sinematik di Fixprom: Time Travel Sejarah Nusantara, Animasi 3D Anak, Stickman Storytime, First-Person POV, Microdrama, Simulasi Sains 3D, hingga Iklan Affiliate.',
    descriptionEn:
      'Explore all 31 viral short-form video categories and 26 cinematic AI visual styles in Fixprom, from Historical Time-Travel Vlogs, 3D Pixar Kids Animation, and Stickman Comedy to First-Person POV and Product Ads.',
    keywords:
      'ide konten tiktok viral, ide konten youtube shorts, kategori konten reels viral, gaya visual video ai, storyboard ai 9 panel, prompt time travel sejarah, prompt animasi 3d anak, prompt stickman storytime',
  },
  '/pricing': {
    path: '/pricing',
    titleId: 'Harga & Paket Kredit Generator Prompt Video AI & Storyboard Visual — Fixprom',
    titleEn: 'Pricing & AI Credit Plans — Fixprom AI Video Storyboard & Prompt Studio',
    descriptionId:
      'Mulai gratis di Fixprom atau tingkatkan ke Creator Pro & Studio Business untuk akses penuh 31 kategori viral, render gambar storyboard 8/9 panel, kunci wajah IMAGE_A, 77 AI Visual Tools, dan konektor MCP ChatGPT/Claude/Gemini.',
    descriptionEn:
      'Start free on Fixprom or upgrade to Creator Pro & Studio Business for all 31 viral categories, direct 8/9-panel visual storyboard rendering, IMAGE_A face lock, 76 AI Visual Tools, and MCP integration.',
    keywords:
      'harga fixprom, langganan generator prompt video ai, paket kreator video ai indonesia, studio storyboard ai pro',
  },
  '/help': {
    path: '/help',
    titleId: 'Pusat Bantuan, Tutorial Storyboard AI & Kontak Resmi — Fixprom',
    titleEn: 'Help Center, AI Storyboard Tutorials & Support — Fixprom',
    descriptionId:
      'Panduan lengkap penggunaan Content Idea Studio Fixprom, cara mengunci konsistensi wajah karakter di Google Flow / Veo 3.1 & Kling 3.0, integrasi MCP OAuth 2.1, serta layanan dukungan resmi.',
    descriptionEn:
      'Complete documentation and support for Fixprom Content Idea Studio, character face consistency locking in Veo 3.1 & Kling 3.0, and MCP OAuth 2.1 setup.',
    keywords: 'bantuan fixprom, tutorial fixprom, cara pakai generator prompt video ai, kontak fixprom',
  },
  '/privacy': {
    path: '/privacy',
    titleId: 'Kebijakan Privasi & Keamanan Data Enkripsi BYOK — Fixprom',
    titleEn: 'Privacy Policy & BYOK Encryption Security — Fixprom',
    descriptionId:
      'Kebijakan privasi resmi Fixprom: perlindungan data kreator dengan Row-Level Security (RLS) Supabase dan enkripsi kunci API sisi klien AES-256-GCM.',
    descriptionEn:
      'Official Fixprom Privacy Policy covering creator data isolation with Supabase RLS and client-side AES-256-GCM BYOK encryption.',
    keywords: 'kebijakan privasi fixprom, keamanan data fixprom, byok aes-256-gcm',
  },
};

export const PILLAR_SEO_GUIDES = [
  {
    slug: 'prompt-video-ai',
    path: '/panduan/prompt-video-ai',
    clusterBadgeId: 'Panduan Utama • Engine Video AI 2026',
    clusterBadgeEn: 'Pillar Guide • 2026 AI Video Engines',
    recommendedCategoryId: 'time-travel',
    titleId:
      'Generator Prompt Video AI Bahasa Indonesia: Panduan Sintaks Google Veo 3.1, Google Flow, Kling 3.0, Seedance 2.5 & Sora 2',
    titleEn:
      'AI Video Prompt Generator Guide: Native Syntax for Google Veo 3.1, Google Flow, Kling 3.0, Seedance 2.5 & Sora 2',
    metaTitleId:
      'Generator Prompt Video AI Bahasa Indonesia (Veo 3.1, Google Flow, Kling 3.0, Sora 2) — Fixprom',
    metaTitleEn:
      'AI Video Prompt Generator for Google Veo 3.1, Flow, Kling 3.0, Seedance 2.5 & Sora 2 — Fixprom',
    metaDescriptionId:
      'Pelajari rumus struktur prompt video AI dan contoh JSON siap salin untuk Google Veo 3.1 (Google Flow), Kling 3.0 Omni, Seedance 2.5, dan OpenAI Sora 2 lengkap dengan dialog Bahasa Indonesia natural & pergerakan kamera sinematik.',
    metaDescriptionEn:
      'Master native AI video prompt structures and copy ready-to-use JSON prompts for Google Veo 3.1 (Flow), Kling 3.0 Omni, Seedance 2.5, and OpenAI Sora 2 with synchronized dialogue and camera motion.',
    keywords:
      'generator prompt video ai, prompt google veo 3.1 bahasa indonesia, cara membuat prompt google flow, prompt kling 3.0 omni, prompt seedance 2.5, prompt sora 2, contoh prompt video ai sinematik',
    tldrId:
      'Setiap model AI video membaca struktur prompt secara berbeda: Google Veo 3.1 & Google Flow mengutamakan optik kamera 4K dan dialog natural terintegrasi, Kling 3.0 membutuhkan prefix [Camera: ...] dan pemisahan aksi subjek, sedangkan Seedance 2.5 mengandalkan tag [Subject Continuity] lintas adegan. Fixprom mengompilasi 1 ide cerita menjadi paket Storyboard Visual + JSON Video spesifik model dalam hitungan detik.',
    tldrEn:
      'Every AI video engine parses prompts differently: Google Veo 3.1 & Flow prioritize optical lens cues and native lip-sync audio, Kling 3.0 requires explicit [Camera: ...] prefixes, and Seedance 2.5 leverages [Subject Continuity] across cuts. Fixprom automatically compiles one story idea into model-native storyboard and video JSON prompts.',
    comparisonTitleId: 'Perbandingan Struktur Prompt 5 Model Video AI Terbaik',
    comparisonTitleEn: 'Prompt Syntax Comparison Across Top 5 AI Video Models',
    comparisonRows: [
      {
        model: 'Google Veo 3.1 / Google Flow',
        strengthId: 'Realisme optik 4K, dialog Bahasa Indonesia native & foley lingkungan akurat',
        strengthEn: '4K optical realism, native Indonesian/English dialogue & accurate environmental Foley',
        syntaxCue: 'High-definition 4K optical capture + Ingredients [REF_CHARACTER_01] + Dialog ~130 WPM',
      },
      {
        model: 'Kling 3.0 Omni',
        strengthId: 'Kontrol lintasan kamera presisi, multi-speaker lip-sync & ekspresi mikro manusia',
        strengthEn: 'Precision camera trajectory control, multi-speaker lip-sync & micro-expressions',
        syntaxCue: '[Camera: Slow push-in] + Subject Action + --camera slow_push_in --cfg 0.5',
      },
      {
        model: 'ByteDance Seedance 2.5',
        strengthId: 'Konsistensi wajah & pakaian karakter multi-adegan untuk video cerita 15–60 detik',
        strengthEn: 'Multi-scene character face & outfit continuity for 15–60s narrative videos',
        syntaxCue: '[Subject Continuity] + Canonical Character Anchor + Multi-shot timeline slots',
      },
      {
        model: 'OpenAI Sora 2',
        strengthId: 'Simulasi fisika dunia 3D kompleks, kedalaman volumetrik & koreografi kamera panjang',
        strengthEn: 'Complex 3D world physics simulation, volumetric depth & long camera choreography',
        syntaxCue: 'Cinematic 3D-consistent shot + Volumetric depth interaction + World physics rule',
      },
      {
        model: 'Runway Gen-4.5',
        strengthId: 'Vektor gerak sinematik mulus untuk B-roll komersial, transisi lembut & film pendek',
        strengthEn: 'Fluid motion vectors for commercial B-roll, smooth transitions & short cinema',
        syntaxCue: '[Camera Movement / Framing]: ...; [Subject Action]: ...; [Atmosphere / Lighting]: ...',
      },
    ],
    sections: [
      {
        headingId: '1. Mengapa Prompt Satu Kalimat Sering Gagal di Veo 3.1 & Kling 3.0?',
        headingEn: '1. Why Single-Sentence Prompts Fail in Veo 3.1 & Kling 3.0',
        bodyId:
          'Kesalahan paling umum kreator saat membuat video AI adalah mengetik deskripsi terlalu abstrak seperti "buatkan video sinematik seseorang berjalan di pasar kuno". Tanpa jangkar identitas fisik (anchor description), ukuran lensa kamera, pencahayaan spesifik, serta pemisahan antara suara dialog on-camera vs voiceover off-camera, model AI akan mengubah wajah karakter di tengah klip atau menghasilkan gerakan bibir palsu saat karakter membelakangi kamera.',
        bodyEn:
          'The most common mistake creators make is writing vague one-liners without locking physical subject anchors, lens focal lengths, directional lighting, and on-camera vs off-camera speech rules—causing mid-clip face morphing and unnatural lip movements.',
      },
      {
        headingId: '2. Rumus 6 Elemen Prompt Video AI Ber-Retensi Tinggi di Fixprom',
        headingEn: '2. The 6-Element High-Retention AI Video Prompt Formula',
        bodyId:
          'Compiler Fixprom menyusun setiap panel dan timeline video menggunakan 6 komponen wajib: (1) Visual Style & Optik Lensa (misal IMAX 65mm atau Stylized 3D Pixar), (2) Canonical Character Anchor 40–65 kata bahasa Inggris murni, (3) Gerak Kamera Terukur (handheld selfie vlog 22mm, eye-level POV, atau floating gimbal dolly), (4) Aksi Fisik & Mikro-Ekspresi Berdialog Natural (anti-senyum-kaku studio), (5) Desain Audio Foley -8 dB & Dialog Bahasa Indonesia -14 LUFS (~2 kata/detik), serta (6) Negative Prompt berlapis anti-distorsi.',
        bodyEn:
          'Fixprom compiles every panel using 6 mandatory layers: (1) Visual Style & Lens Optics, (2) 40–65 word pure English Canonical Character Anchor, (3) Calibrated Camera Movement, (4) Candid Mid-Dialogue Physical Action, (5) -8 dB Ducked Foley + -14 LUFS Spoken Dialogue (~2 words/sec), and (6) Layered Negative Prompts.',
      },
    ],
    samplePrompts: [
      {
        badgeId: 'Contoh Siap Salin • Google Veo 3.1 / Google Flow (9:16)',
        badgeEn: 'Ready-to-Copy Sample • Google Veo 3.1 / Google Flow (9:16)',
        titleId: 'Adegan VLOG Sinematik dengan Dialog Bahasa Indonesia Natural',
        titleEn: 'Cinematic Handheld Vlog with Natural Indonesian Dialogue',
        code: `High-definition 4K optical capture: [I2V Mode: First frame / Ingredient = IMAGE_A (REF_CHARACTER_01)] Cinematic sequence in bustling 1350 AD Trowulan Majapahit red-brick market archway at golden sunrise. Camera movement: Handheld selfie vlog arm's-length 22mm wide walk-and-talk. Young Indonesian female vlogger Nadia, 24, warm olive skin, shoulder-length dark hair, wearing terracotta batik shawl, walks forward pointing toward towering Candi Bentar gate while mid-sentence with lively natural brow motion (never a frozen studio pose). Lighting: Warm golden volumetric sunbeams through morning market mist. Character speaks naturally (~130 WPM, balanced -14 LUFS Bahasa Indonesia): "Gila guys, kita beneran mendarat di Pasar Agung Majapahit tahun seribu tiga ratus lima puluh!" | SFX (-8 dB ducked): wooden cart wheels, distant gamelan chimes, lively morning market chatter. Negative: blurry, extra fingers, morphed face, subtitle banners, garbled text, rushed cut-off speech.`,
      },
      {
        badgeId: 'Contoh Siap Salin • Kling 3.0 Omni / Seedance 2.5 (9:16)',
        badgeEn: 'Ready-to-Copy Sample • Kling 3.0 Omni / Seedance 2.5 (9:16)',
        titleId: 'Interaksi Dua Arah & Konsistensi Subjek Lintas Shot',
        titleEn: 'Two-Way Character Interaction & Cross-Shot Subject Continuity',
        code: `[Camera: Smooth over-the-shoulder tracking push-in] [Subject Continuity] Young Indonesian female vlogger Nadia, 24, warm olive skin, shoulder-length dark hair, wearing terracotta batik shawl, examines two ancient bronze gobog coins handed by an elderly Majapahit terracotta potter with grey headband and warm weathered smile. Authentic candid curiosity, natural fabric physics, shallow 35mm f/2.0 depth of field. Spoken Bahasa Indonesia dialogue: "Koin gobog bolong ini beneran dipakai belanja rempah tiap pagi, Pak?" --camera smooth_push_in --cfg 0.5`,
      },
    ],
    faqs: [
      {
        qId: 'Mengapa deskripsi visual prompt memakai Bahasa Inggris sedangkan dialognya Bahasa Indonesia?',
        aId: 'Model video AI global (Veo 3.1, Kling 3.0, Sora 2, Runway) dilatih memahami istilah sinematografi, pencahayaan, dan anatomi paling akurat dalam Bahasa Inggris, sementara teks di dalam tanda kutip dialog/VO tetap dalam Bahasa Indonesia agar pelafalan lip-sync terdengar fasih sebagai penutur asli Indonesia.',
        qEn: 'Why are visual descriptions written in English while spoken dialogue stays in Bahasa Indonesia?',
        aEn: 'Video AI engines understand cinematography, optics, and anatomy most accurately in English, while keeping quoted dialogue in Bahasa Indonesia ensures native Indonesian pronunciation and lip-sync.',
      },
      {
        qId: 'Bagaimana agar kalimat voiceover Bahasa Indonesia tidak terpotong di akhir video 15 detik?',
        aId: 'Fixprom menghitung anggaran kata secara otomatis (~2,0 kata per detik) dan mengosongkan buffer pendaratan minimal 1,2–1,5 detik di panel penutup sehingga kalimat selesai diucapkan secara utuh sebelum video berakhir.',
        qEn: 'How do I prevent Indonesian voiceover lines from cutting off at the end of a 15-second video?',
        aEn: 'Fixprom budgets ~2.0 spoken words per second and reserves a 1.2–1.5s landing buffer on the closing panel so every word finishes cleanly.',
      },
    ],
  },
  {
    slug: 'konsistensi-karakter-ai',
    path: '/panduan/konsistensi-karakter-ai',
    clusterBadgeId: 'Panduan Teknis • Face & Character Lock',
    clusterBadgeEn: 'Technical Guide • Face & Character Lock',
    recommendedCategoryId: 'microdrama',
    titleId:
      'Cara Menjaga Konsistensi Wajah & Karakter di Video AI (Kunci Wajah IMAGE_A & Storyboard 8/9 Panel)',
    titleEn:
      'How to Lock Character Face & Outfit Consistency Across Multi-Scene AI Videos (IMAGE_A & Storyboard Grid)',
    metaTitleId:
      'Cara Konsisten Wajah & Karakter di Video AI (Veo 3.1, Kling 3.0, Midjourney) — Fixprom',
    metaTitleEn:
      'How to Keep Consistent Characters & Faces in AI Video (Veo 3.1, Kling 3.0, Flow) — Fixprom',
    metaDescriptionId:
      'Solusi lengkap mengatasi wajah karakter berubah-ubah di video AI. Pelajari teknik Canonical Anchor Verbatim, Kunci Wajah IMAGE_A (Kostum Utuh vs Kostum Adaptif), dan alur Storyboard Grid 8/9 Panel di Fixprom.',
    metaDescriptionEn:
      'Eliminate character face morphing in AI videos using Fixprom Canonical Verbatim Anchors, IMAGE_A Face Identity Lock (Full Outfit vs Adaptive Era Wardrobe), and 8/9-panel visual storyboard sheets.',
    keywords:
      'cara konsisten wajah di video ai, konsistensi karakter video ai, kunci wajah ai, karakter konsisten google veo, karakter konsisten kling ai, character consistency ai video, midjourney cref konsisten karakter',
    tldrId:
      'Wajah karakter berubah antar-klip karena generator AI tidak memiliki memori antar-prompt bila deskripsi fisik ditulis berbeda walau satu kata. Untuk mencapai konsistensi 95–100%, gunakan kombinasi: (1) Foto Referensi IMAGE_A sebagai Ingredient REF_CHARACTER_01, (2) Kalimat Anchor Fisik 45–65 kata yang disalin 100% identik (verbatim) di setiap panel, serta (3) Render Grid Storyboard 8/9 Panel dalam satu kanvas sebelum diubah menjadi video.',
    tldrEn:
      'Characters morph between clips whenever physical descriptions vary by even a few words. Achieve consistent multi-scene identity by combining: (1) an IMAGE_A photo reference (REF_CHARACTER_01), (2) a 45–65 word Canonical Anchor copied verbatim into every panel, and (3) a single-canvas 8/9-panel storyboard contact sheet.',
    comparisonTitleId: '2 Mode Kunci Wajah Karakter (IMAGE_A) di Fixprom',
    comparisonTitleEn: 'Two Character Reference Lock Modes (IMAGE_A) in Fixprom',
    comparisonRows: [
      {
        model: 'Wajah + Pakaian Utuh (face_and_outfit)',
        strengthId: 'Mengunci 100% struktur wajah, gaya rambut/hijab, warna kulit, sekaligus pakaian asli dari foto',
        strengthEn: 'Locks 100% facial identity, hairstyle/hijab, skin tone, and exact original outfit',
        syntaxCue: 'Cocok untuk: Microdrama, Vlog Harian, Edukasi Presenter, Review & Iklan Produk',
      },
      {
        model: 'Wajah Saja • Kostum Adaptif (face_only_adaptive)',
        strengthId: 'Mengunci 100% identitas wajah foto asli, namun pakaian otomatis menyesuaikan zaman/dunia cerita',
        strengthEn: 'Locks 100% facial identity while dynamically adapting wardrobe to historical/fantasy eras',
        syntaxCue: 'Cocok untuk: Time Travel Sejarah (Majapahit/1945), Fantasi Mitologi & Masa Depan (--cw 0)',
      },
      {
        model: 'Outfit 3 Quarter View (3 Sudut Studio)',
        strengthId: 'Menggabungkan foto wajah model + foto pakaian ke lembar referensi Kiri, Depan, Kanan di latar putih',
        strengthEn: 'Fuses face photo + garment photo into a Left/Front/Right studio turnaround sheet on #FFFFFF',
        syntaxCue: 'Cocok untuk: Lookbook Fashion, Katalog Busana & Iklan Pakaian Konsisten',
      },
    ],
    sections: [
      {
        headingId: '1. Teknik Verbatim Anchor Lock untuk Cerita Panjang Multi-Panel',
        headingEn: '1. Verbatim Anchor Lock for Long Multi-Panel Stories',
        bodyId:
          'Saat membuat cerita panjang 40–72 detik (di mana Panel 01 sampai Panel 09 di-generate menjadi gambar resolusi penuh satu per satu lalu dianimasikan masing-masing 5–8 detik), jangan pernah menyingkat nama karakter menjadi sekadar "Nadia kembali berjalan". Di baik Web Studio maupun MCP Server Fixprom, setiap prompt gambar dan video per-panel otomatis menyertakan seluruh detail fisik karakter secara utuh ditambah jembatan kontinuitas (Continuity Bridge) dari panel sebelumnya.',
        bodyEn:
          'When generating 40–72 second multi-clip stories (rendering Panels 01–09 as individual full-resolution frames and animating each for 5–8 seconds), never abbreviate character descriptions to just a name. Fixprom automatically embeds the complete physical anchor plus a panel-to-panel Continuity Bridge inside every single panel prompt.',
      },
      {
        headingId: '2. Menghindari Ekspresi Senyum Kaku Studio (Anti-Frozen Smile Rule)',
        headingEn: '2. Eliminating Stiff Studio Smiles During Spoken Scenes',
        bodyId:
          'Foto selfie yang diunggah sebagai referensi biasanya menampilkan senyum menghadap kamera. Jika tidak diberi instruksi khusus, AI akan menempelkan senyum kaku tersebut bahkan pada adegan tegang, terkejut, atau sedang berbicara. Engine AI Vision Fixprom memisahkan geometri wajah permanen dari ekspresi sesaat, sehingga karakter tampil hidup dengan gerak bibir berdialog natural (candid mid-dialogue acting).',
        bodyEn:
          'Uploaded reference selfies usually feature a posed camera smile. Fixprom AI Vision separates permanent facial bone structure from temporary pose expressions, directing candid mid-dialogue lip articulation and authentic emotional reactions.',
      },
    ],
    samplePrompts: [
      {
        badgeId: 'Template Siap Salin • Canonical Character Anchor + Continuity Bridge',
        badgeEn: 'Ready-to-Copy Template • Canonical Character Anchor + Continuity Bridge',
        titleId: 'Prompt Gambar Single-Frame Per-Panel dengan Kunci Karakter Penuh',
        titleEn: 'Single-Frame Per-Panel Image Prompt with Full Character Lock',
        code: `[PANEL 03 — Rising Tension Discovery | Single Full-Frame Still Image | Aspect Ratio: 9:16] Visual Style: Hyper-Realistic Cinema — 35mm ARRI Alexa natural film grain, shallow depth of field. Character & Subject Consistency Lock: [IMAGE_A Full Subject & Outfit Lock] Indonesian male architect Raka, 28 years old, sharp jawline, warm tan skin, neat short black hair, subtle mole below left eye, wearing olive-green utility field jacket over charcoal crew-neck tee with silver wristwatch across all nine frames. Reference Assets: REF_CHARACTER_01 (IMAGE_A). Scene Composition & Action: Medium Close-Up, over-the-shoulder angle; Raka kneels beside rain-wet wooden chest, fingers brushing brass lock with parted lips mid-whisper and focused furrowed brows (never a static studio smile). Story Continuity: Seamless continuation from Panel 02 preserving exact wet sleeve texture and lantern key light from the right. Negative Prompt: no multi-panel grid, no split-screen collage, no face morphing, no outfit color shift, no extra fingers, no watermark.`,
      },
    ],
    faqs: [
      {
        qId: 'Apakah saya tetap bisa menjaga karakter konsisten tanpa mengunggah foto wajah?',
        aId: 'Bisa. Jika Anda tidak mengunggah foto IMAGE_A (mode 3 Kredit), Fixprom otomatis merancang Character Bible lengkap dengan Canonical English Anchor 45–65 kata yang dikunci identik di seluruh 8/9 panel gambar maupun video.',
        qEn: 'Can I keep characters consistent even without uploading a reference photo?',
        aEn: 'Yes. In 3-Credit prompt mode without an uploaded photo, Fixprom generates a hyper-specific 45–65 word Canonical English Character Bible Anchor and locks it verbatim across every panel.',
      },
    ],
  },
  {
    slug: 'prompt-time-travel-sejarah-ai',
    path: '/panduan/prompt-time-travel-sejarah-ai',
    clusterBadgeId: 'Format Viral #1 • Storytelling & Sejarah',
    clusterBadgeEn: 'Viral Format #1 • Historical Storytelling',
    recommendedCategoryId: 'time-travel',
    titleId:
      'Prompt AI Time Travel & VLOG Sejarah Indonesia Viral (Majapahit 1350, Sunda Kelapa, Borobudur & Masa Depan)',
    titleEn:
      'Viral AI Historical Time-Travel Vlog & First-Person POV Prompts (Majapahit, Nusantara & Future Worlds)',
    metaTitleId:
      'Prompt AI Time Travel VLOG Sejarah Indonesia Viral TikTok & Shorts — Fixprom',
    metaTitleEn:
      'Viral AI Time-Travel Historical Vlog & POV Prompts for TikTok & Shorts — Fixprom',
    metaDescriptionId:
      'Kumpulan rumus dan contoh prompt AI Time Travel VLOG sejarah Nusantara yang sedang viral di TikTok & YouTube Shorts: jalan-jalan di Pasar Majapahit 1350, Sunda Kelapa 1527, Borobudur, hingga Jakarta 2120 dengan interaksi warga lokal.',
    metaDescriptionEn:
      'Copy viral AI Time-Travel Historical Selfie Vlog and First-Person POV prompts exploring 1350 Majapahit, 1527 Sunda Kelapa, Borobudur, and 2120 futuristic cities with authentic local interactions.',
    keywords:
      'prompt ai time travel sejarah indonesia, prompt vlog sejarah ai, cara membuat video time travel tiktok, prompt ai kerajaan majapahit, prompt pov sejarah nusantara, ide konten sejarah viral youtube shorts',
    tldrId:
      'Rahasia video AI Time Travel yang menembus jutaan penonton di TikTok & Shorts bukanlah efek portal cahaya lambat, melainkan format Travel Vlogger Lintas Zaman: buka detik ke-0 langsung di tengah keramaian era sejarah (kamera selfie handheld 20–24mm atau First-Person POV), kunci wajah kreator dengan Kostum Adaptif Era, dan hadirkan dialog santai dua arah bersama warga/pedagang zaman tersebut.',
    tldrEn:
      'Viral AI Time-Travel videos skip slow portal intros and drop viewers at second 0 straight into a historical era using a 20–24mm handheld selfie vlog or First-Person POV, adaptive period attire on a locked creator face, and lively two-way banter with period locals.',
    comparisonTitleId: '2 Gaya Kamera Viral untuk Konten AI Time Travel',
    comparisonTitleEn: 'Two Viral Camera Perspectives for AI Time-Travel Videos',
    comparisonRows: [
      {
        model: 'Mode VLOG Host On-Camera (Selfie Handheld)',
        strengthId: 'Wajah kreator tampil memegang kamera selfie sambil berjalan & mengobrol langsung dengan warga kuno',
        strengthEn: 'Creator appears on-camera holding a selfie lens, walking and conversing face-to-face with locals',
        syntaxCue: 'Handheld selfie arm’s-length 22mm wide + IMAGE_A Face Lock (Kostum Adaptif Era) + Two-way banter',
      },
      {
        model: 'Mode First-Person POV Vlogger (Sudut Mata)',
        strengthId: 'Penonton melihat langsung dari mata penjelajah; warga zaman kuno menatap lurus ke lensa merespons suara kita',
        strengthEn: 'True eye-level first-person view; period locals make direct eye contact with the lens while responding',
        syntaxCue: 'True first-person eye-level 20mm POV + Hands entering lower frame + Direct lens eye-contact',
      },
    ],
    sections: [
      {
        headingId: '1. Riset 21 Lokasi Sejarah Agung Nusantara, Cerita Rakyat & Masa Depan',
        headingEn: '1. Built-In Research Presets Across Nusantara History, Folklore & Future Cities',
        bodyId:
          'Di kategori Perjalanan Waktu & POV Sejarah Fixprom, Anda tidak perlu meriset detail arsitektur dari nol. Tersedia katalog lokasi terverifikasi mulai dari Ibu Kota Majapahit Trowulan 1350 M (kanal bata merah terakota, koin kepeng/gobog, prajurit Bhayangkara), Pembangunan Candi Borobudur 825 M, Pelabuhan Rempah Sunda Kelapa 1527, Kedatuan Sriwijaya Sungai Musi 850 M, Pagi Proklamasi Pegangsaan Timur 56 (17 Agustus 1945), Pesisir Anyer Menjelang Krakatau 1883, hingga Megapolitan Hijau Nusantara masa depan.',
        bodyEn:
          'Fixprom includes curated historical, folklore, and futuristic destination presets—from 1350 AD Trowulan Majapahit brick canals and 825 AD Borobudur stonework to 1527 Sunda Kelapa spice ships and August 17, 1945 Jakarta—automatically injecting accurate period props and negative-prompt anachronism guards.',
      },
      {
        headingId: '2. Gaya Visual Terbaik: 25 — Hyper-Realistic Historical / IMAX 65mm',
        headingEn: '2. Recommended Style: 25 — Hyper-Realistic Historical / IMAX 65mm',
        bodyId:
          'Saat Anda mengeklik kategori Time Travel di Fixprom, sistem otomatis memilihkan gaya visual 25 — Hyper-Realistic Historical / IMAX 65mm lengkap dengan pelindung negative prompt anti-benda-modern (tanpa kabel listrik, tanpa mobil modern, tanpa gedung kaca, dan tanpa teks poster palsu) sehingga atmosfer era kuno terasa 100% autentik.',
        bodyEn:
          'Selecting Time Travel automatically activates Style 25 — Hyper-Realistic Historical / IMAX 65mm alongside strict anti-anachronism negative prompts (zero modern powerlines, cars, plastic props, or modern skyscrapers).',
      },
    ],
    samplePrompts: [
      {
        badgeId: 'Contoh Siap Salin • First-Person POV Sejarah Nusantara (9:16)',
        badgeEn: 'Ready-to-Copy Sample • First-Person Historical POV (9:16)',
        titleId: 'POV Menukar Koin Kuno & Mencicipi Jajanan Pasar Majapahit 1350 M',
        titleEn: 'First-Person POV Trading Ancient Coins in 1350 AD Majapahit Market',
        code: `High-definition 4K optical capture: True first-person eye-level POV (20mm wide lens from traveler's own eyes; traveler's right hand in woven lurik sleeve enters lower frame holding two perforated bronze gobog coins). Bustling 1350 AD Trowulan Majapahit royal market under carved teakwood stall roof, red-brick split gate Candi Bentar glowing in misty morning sunbeams. Friendly Javanese market vendor woman in traditional kemben batik looks directly into the camera lens with amused curiosity while handing over warm green klepon rice cakes on fresh banana leaf. Volumetric woodsmoke and spice dust, ARRI Alexa 65mm historical cinema realism. Off-camera First-Person Vlogger VO (Bahasa Indonesia): "Guys, cuma modal dua koin gobog perunggu ini kita udah dapet klepon hangat langsung di ibu kota Majapahit!" | Negative: third-person cameraman visible, selfie stick, modern plastic, powerlines, modern buildings, subtitles.`,
      },
    ],
    faqs: [
      {
        qId: 'Bagaimana agar pakaian foto selfie modern saya otomatis berubah jadi pakaian zaman Majapahit?',
        aId: 'Saat mengunggah foto wajah di Fixprom, pilih opsi "Wajah Saja (Kostum Adaptif)". Sistem akan mengunci 100% struktur wajah Anda tetapi menyesuaikan pakaian secara otomatis dengan busana era sejarah yang dipilih.',
        qEn: 'How do I keep my own face from a modern selfie while wearing authentic historical clothing?',
        aEn: 'Select "Face Only (Adaptive Era Costume)" when attaching your photo in Fixprom; your facial identity stays 100% locked while attire adapts naturally to the chosen historical period.',
      },
    ],
  },
  {
    slug: 'prompt-animasi-3d-stickman-pov',
    path: '/panduan/prompt-animasi-3d-stickman-pov',
    clusterBadgeId: 'Format Viral #2 • Animasi & POV Faceless',
    clusterBadgeEn: 'Viral Format #2 • Faceless Animation & POV',
    recommendedCategoryId: 'kids-animation',
    titleId:
      'Prompt Video AI Animasi 3D Pixar Anak, Stickman Storytime & First-Person POV Viral Tanpa Tampil Wajah',
    titleEn:
      'Faceless Viral AI Video Prompts: 3D Pixar Kids Animation, Stickman Storytime & Interactive POV',
    metaTitleId:
      'Prompt Animasi 3D Anak AI, Stickman Storytime & Video POV Viral — Fixprom',
    metaTitleEn:
      '3D Pixar Kids Animation, Stickman Storytime & POV AI Video Prompts — Fixprom',
    metaDescriptionId:
      'Panduan lengkap membuat channel faceless TikTok & YouTube Shorts ber-retensi tinggi dengan prompt Animasi 3D Cerita Anak + ASMR, Animasi Stickman Storytime komedi relatable, dan Pengalaman POV Orang Pertama.',
    metaDescriptionEn:
      'Build high-retention faceless TikTok & YouTube Shorts channels using structured prompts for Stylized 3D Kids Animation with ASMR, Stickman Storytime Comedy, and First-Person POV.',
    keywords:
      'prompt animasi 3d anak bahasa indonesia, cara membuat animasi pixar ai, prompt animasi stickman storytime, ide konten youtube shorts tanpa wajah, prompt video pov orang pertama, faceless youtube shorts ai prompt',
    tldrId:
      'Tiga kategori channel tanpa wajah (faceless) dengan tingkat tonton ulang (rewatch loop) tertinggi di YouTube Shorts & TikTok adalah: (1) Animasi 3D Cerita Hewan/Anak dengan kombinasi dialog ceria Bahasa Indonesia + suara ASMR taktil, (2) Animasi Stickman Storytime komedi keseharian dengan hook kekacauan di detik pertama, serta (3) Pengalaman First-Person POV yang menempatkan penonton langsung sebagai pelaku utama.',
    tldrEn:
      'The three highest-retention faceless formats on YouTube Shorts and TikTok are: (1) Stylized 3D Cute Animal/Kids Stories pairing cheerful dialogue with tactile ASMR Foley, (2) Relatable Stickman Storytime Comedy opening mid-chaos at 0–2s, and (3) Immersive First-Person POV.',
    comparisonTitleId: 'Perbandingan 3 Format Konten Faceless Paling Cepat Monetisasi',
    comparisonTitleEn: 'Comparison of Top 3 Monetizable Faceless Short-Form Formats',
    comparisonRows: [
      {
        model: 'Animasi 3D Edukasi & Cerita Anak (kids-animation)',
        strengthId: 'Nilai tonton ulang sangat tinggi (ramah keluarga & anak), memadukan visual 3D CGI lembut + efek ASMR alami',
        strengthEn: 'Massive family rewatch value pairing soft subsurface-scattered 3D CGI with crisp ASMR Foley',
        syntaxCue: 'Gaya 12: Stylized Pixar 3D Character + Cast Lock + ASMR Foley & Dialog Ceria ID',
      },
      {
        model: 'Animasi Stickman Storytime (stickman)',
        strengthId: 'Viral lewat komedi relatable keseharian (gajian, kantor, sekolah) & produksi multi-klip sangat ringan',
        strengthEn: 'High shareability via relatable daily life satire, exaggerated slapstick & punchy voiceover',
        syntaxCue: 'Gaya 11: Stickman Minimalist 2D + 0-2s Mid-Action Hook + Monolog Komedi Deadpan',
      },
      {
        model: 'Pengalaman First-Person POV (pov-experience)',
        strengthId: 'Memicu komentar tinggi ("kalau gue di posisi itu...") karena penonton merasakan langsung dari sudut mata pelaku',
        strengthEn: 'Triggers massive comment engagement by placing viewers directly behind the protagonist’s eyes',
        syntaxCue: '18-24mm First-Person Eye-Level POV + Direct Lens Eye-Contact + Zero 3rd-Person Cut',
      },
    ],
    sections: [
      {
        headingId: '1. Mengunci Gaya 3D CGI Murni Tanpa Bocor Garis Komik 2D',
        headingEn: '1. Locking Pure 3D CGI Animation Without 2D Comic Line Drift',
        bodyId:
          'Ketika membuat cerita animasi 3D menggunakan grid storyboard, generator gambar sering keliru mengubahnya menjadi komik 2D bergaris tinta hitam. Fixprom menyematkan pelindung gaya otomatis pada kode gaya 12 (Stylized Pixar / 3D Character): subsurface scattering pada kulit/bulu halus, pencahayaan rim volumetrik hangat, serta negative prompt tegas (no 2D comic art, no flat illustration, no heavy black ink outlines, no speech bubbles).',
        bodyEn:
          'When rendering 3D animated storyboards, generic prompts often drift into flat 2D comic ink lines. Fixprom enforces volumetric 3D CGI shaders, subsurface scattering, and strict anti-2D negative prompts across all panels.',
      },
      {
        headingId: '2. Rumus Seamless Loop (Panel Penutup Menyambung Kembali ke Panel 1)',
        headingEn: '2. Seamless Rewatch Loop Engineering (Panel 8/9 Back into Panel 1)',
        bodyId:
          'Algoritma YouTube Shorts dan TikTok mendorong video yang memiliki rasio tonton di atas 100%. Baik pada kategori Animasi Anak, Stickman, maupun Visual Scenic & Estetik di Fixprom, panel terakhir dirancang memiliki loop cue visual dan kalimat penutup yang menyambung mulus kembali ke detik pertama.',
        bodyEn:
          'Short-form algorithms reward >100% average view duration. Fixprom engineers closing panels with visual and narrative loop cues that flow seamlessly back into Panel 1’s opening hook.',
      },
    ],
    samplePrompts: [
      {
        badgeId: 'Contoh Siap Salin • Animasi 3D Anak + ASMR (9:16)',
        badgeEn: 'Ready-to-Copy Sample • 3D Pixar Kids Animation + ASMR (9:16)',
        titleId: 'Petualangan Gajah Kecil & Bebek Kecil dengan Suara ASMR Alami',
        titleEn: 'Adorable 3D Baby Elephant & Baby Duck Adventure with ASMR Foley',
        code: `[SCENE 01 / PANEL 01 — Giant Watermelon Discovery | Aspect Ratio: 9:16 | Target Model: google-veo-3-1] Visual Style: Stylized Pixar / 3D CGI Animated Film — volumetric 3D render, soft subsurface scattering, fluffy feather micro-detail, warm morning rim lighting. Character Consistency Lock: Adorable chubby blue-grey Baby Elephant with big expressive brown eyes and warm pink inner ears AND fluffy round yellow Baby Duck with tiny orange beak and orange feet. Motion & Action: Low eye-level close-up; Baby Duck taps a dewy giant striped watermelon with its tiny wing while Baby Elephant leans in widening big sparkling eyes in joyful surprise. Audio & ASMR SFX: Crisp ASMR water droplet plink, hollow watermelon tap, soft grass rustle (-8 dB ducked) | Dialogue (Bahasa Indonesia): "Wah, semangkanya gede banget! Ayo kita bagi bareng teman-teman!" | Negative: no 2D comic art, no flat 2D illustration, no black ink outlines, no speech bubbles, no scary shadows.`,
      },
      {
        badgeId: 'Contoh Siap Salin • Animasi Stickman Storytime Viral (9:16)',
        badgeEn: 'Ready-to-Copy Sample • Viral Stickman Storytime Comedy (9:16)',
        titleId: 'Hook 0–2 Detik Komedi Relatable Anak Kos / Pekerja',
        titleEn: '0–2s Pattern-Interrupt Hook for Relatable Stickman Comedy',
        code: `[SCENE 01 / PANEL 01 — Payday 3-Day Disaster Hook | Aspect Ratio: 9:16 | Target Model: kling-3-0] Visual Style: Clean 2D minimalist stickman storytime animation on warm off-white paper canvas (#FAF8F5), bold consistent black line weight, expressive round white head, wearing signature oversized red hoodie. Motion & Action: Mid-chaos pattern-interrupt opener—stickman dramatic squash-and-stretch backwards leap as an empty wallet opens releasing a tiny fluttering moth while phone screen flashes bright amber notification. Audio & SFX: Cartoon elastic boing, paper flutter whoosh (-8 dB ducked) | VO Storytime (Bahasa Indonesia): "Pernah gak sih lo niat hemat awal bulan, tapi baru tanggal tiga dompet udah berdebu begini?" | Negative: no photorealism, no 3D human skin, no cluttered photo background, no burned-in paragraph text.`,
      },
    ],
    faqs: [
      {
        qId: 'Apakah karakter hewan animasi 3D di Fixprom aman dari klaim hak cipta YouTube?',
        aId: '100% aman. Seluruh desain karakter dan negative prompt Fixprom memblokir IP kartun berhak cipta dan membangun karakter orisinal milik proyek Anda sendiri yang aman untuk monetisasi YouTube Partner Program & TikTok Creativity Program.',
        qEn: 'Are 3D animated characters generated with Fixprom safe from copyright claims?',
        aEn: 'Yes. Fixprom generates 100% original character bibles while actively blocking copyrighted cartoon IPs via negative prompts, making your videos safe for monetization.',
      },
    ],
  },
];

export const LONGTAIL_SEO_GUIDES = LONGTAIL_VIRAL_CATEGORY_GUIDES;

export const SEO_TOPIC_GUIDES = [...PILLAR_SEO_GUIDES, ...LONGTAIL_SEO_GUIDES];

export function getSeoGuideBySlug(slug = '') {
  const clean = String(slug || '').trim().toLowerCase();
  return SEO_TOPIC_GUIDES.find((g) => g.slug === clean) || null;
}

const CATEGORY_TO_GUIDE_OVERRIDE = {
  'stickman': 'prompt-animasi-3d-stickman-pov',
  'pov-experience': 'prompt-animasi-3d-stickman-pov',
  'relatable-animated': 'prompt-komedi-meme-relatable-harian-ai',
  'educational-facts': 'prompt-fakta-unik-edukasi-sains-3d',
  'howto-science': 'prompt-fakta-unik-edukasi-sains-3d',
  'howto-cooking': 'prompt-kuliner-masak-makanan-asmr-ai',
  'howto-diy': 'prompt-tutorial-diy-lifehacks-howto-ai',
  'howto-repair': 'prompt-tutorial-diy-lifehacks-howto-ai',
  'howto-gardening': 'prompt-tutorial-diy-lifehacks-howto-ai',
  'howto-productivity': 'prompt-tutorial-diy-lifehacks-howto-ai',
};

export function getSeoGuideByCategoryId(categoryId = '') {
  const clean = String(categoryId || '').trim().toLowerCase();
  if (!clean) return null;
  if (CATEGORY_TO_GUIDE_OVERRIDE[clean]) {
    return getSeoGuideBySlug(CATEGORY_TO_GUIDE_OVERRIDE[clean]);
  }
  // Prefer specific long-tail category guide first, then pillar guide
  return (
    LONGTAIL_SEO_GUIDES.find((g) => g.recommendedCategoryId === clean) ||
    PILLAR_SEO_GUIDES.find((g) => g.recommendedCategoryId === clean) ||
    null
  );
}

const ROUTE_ALIAS_CANONICAL_MAP = {
  '/kategori': '/katalog-kategori',
  '/harga': '/pricing',
  '/fitur': '/',
  '/demo': '/',
  '/contact': '/help',
  '/kontak': '/help',
  '/bantuan': '/help',
  '/privacy-policy': '/privacy',
  '/kebijakan-privasi': '/privacy',
  '/panduan': '/panduan/prompt-video-ai',
};

export function resolveRouteSeoMeta(pathname = '/', lang = 'id') {
  const cleanPath = ('/' + String(pathname || '/').replace(/^\/+/, '').replace(/\/+$/, '')) || '/';
  const normalized = cleanPath === '//' ? '/' : cleanPath;

  // 1. Topic-Cluster Guide Pages (/panduan/:slug)
  if (normalized.startsWith('/panduan/')) {
    const slug = normalized.replace('/panduan/', '').split('/')[0];
    const guide = getSeoGuideBySlug(slug);
    if (guide) {
      return {
        canonicalUrl: `${SITE_ORIGIN}${guide.path}`,
        title: lang === 'en' ? guide.metaTitleEn : guide.metaTitleId,
        description: lang === 'en' ? guide.metaDescriptionEn : guide.metaDescriptionId,
        keywords: guide.keywords,
        robots: DEFAULT_INDEX_ROBOTS,
        isIndexable: true,
      };
    }
    // Unknown /panduan/* slug -> 404 (noindex, self-canonical so Google never treats it as homepage duplicate)
    return {
      canonicalUrl: `${SITE_ORIGIN}${normalized}`,
      title: lang === 'en' ? 'Page Not Found — Fixprom' : 'Halaman Tidak Ditemukan — Fixprom',
      description:
        lang === 'en'
          ? 'The requested guide page could not be found on Fixprom.'
          : 'Halaman panduan yang Anda cari tidak ditemukan di Fixprom.',
      keywords: SEO_ROUTE_META['/'].keywords,
      robots: NOINDEX_ROBOTS,
      isIndexable: false,
    };
  }

  // 2. Canonical Indexable Public SEO Pages (/, /katalog-kategori, /pricing, /help, /privacy)
  if (SEO_ROUTE_META[normalized]) {
    const direct = SEO_ROUTE_META[normalized];
    return {
      canonicalUrl: `${SITE_ORIGIN}${direct.path === '/' ? '/' : direct.path}`,
      title: lang === 'en' ? direct.titleEn : direct.titleId,
      description: lang === 'en' ? direct.descriptionEn : direct.descriptionId,
      keywords: direct.keywords,
      robots: DEFAULT_INDEX_ROBOTS,
      isIndexable: true,
    };
  }

  // 3. Known Public Route Aliases (redirected 301 at edge, mapped cleanly if hit client-side)
  if (ROUTE_ALIAS_CANONICAL_MAP[normalized]) {
    const targetPath = ROUTE_ALIAS_CANONICAL_MAP[normalized];
    return resolveRouteSeoMeta(targetPath, lang);
  }

  // 4. Auth, Protected Studio Workspace, Admin & 404 Routes -> strict noindex + self-referencing URL
  // Never point canonical back to https://www.fixprom.com/ to prevent GSC "Alternate page with proper canonical tag"
  const fallback = SEO_ROUTE_META['/'];
  return {
    canonicalUrl: `${SITE_ORIGIN}${normalized}`,
    title:
      normalized === '/login'
        ? lang === 'en'
          ? 'Sign In — Fixprom Studio'
          : 'Masuk Akun Kreator — Fixprom Studio'
        : normalized === '/signup'
          ? lang === 'en'
            ? 'Create Free Account — Fixprom Studio'
            : 'Daftar Akun Kreator — Fixprom Studio'
          : lang === 'en'
            ? fallback.titleEn
            : fallback.titleId,
    description: lang === 'en' ? fallback.descriptionEn : fallback.descriptionId,
    keywords: fallback.keywords,
    robots: NOINDEX_ROBOTS,
    isIndexable: false,
  };
}
