/**
 * Fixprom — 31-Category Viral Social Media Parameter Presets, Narrative/Hook Archetypes & Closing Engine
 *
 * Calibrated from cross-platform viral retention patterns (TikTok, YouTube Shorts, Instagram Reels, Facebook Reels):
 *  1. Strictly isolates per-category "Arketipe Alur Konflik / Sudut Hook Viral" & "Gaya Cliffhanger / Penutup / CTA"
 *     across ALL 31 categories — eliminating zero-sense domestic/inheritance microdrama leakage into Kids Animation,
 *     Time Travel, Mystery/Horror, Fantasy, Pets, How-To, Scenic, or Affiliate categories.
 *  2. Provides a deterministic Viral Parameter Preset (`duration`, `cameraMode`, `dialogLanguage`, `dialogueMode`,
 *     `defaultEpisodes`, `storyboardType`, `defaultIdeaCount: 2`, `defaultTargetModel: 'universal-neutral'`, plus
 *     `recommendedVideoModelId` badge) for every single category.
 */

export const MICRODRAMA_CANONICAL_TROPES = Object.freeze([
  {
    id: 'auto',
    labelId: 'Otomatis Sesuai Kategori & Subkategori',
    labelEn: 'Auto by Category & Subcategory',
    promptRuleEn:
      'Select the highest-retention conflict engine matching the category and user premise with clear emotional stakes and visual proof.',
  },
  {
    id: 'hidden_identity_karma',
    labelId: 'Identitas Tersembunyi & Karma Elegan (Diremehkan → Bukti Status Asli)',
    labelEn: 'Hidden Identity & Instant Karma',
    promptRuleEn:
      'HIDDEN IDENTITY & POETIC KARMA ARC: Protagonist appears ordinary/underestimated and endures unfair arrogance until an undeniable physical signifier (VIP seal, ownership deed, master credential, or authority recognition) exposes their true status and flips power dynamics.',
  },
  {
    id: 'betrayal_comeback',
    labelId: 'Pengkhianatan & Kebangkitan Bermartabat (Dikhianati → Balikkan Keadaan)',
    labelEn: 'Betrayal & Dignified Comeback',
    promptRuleEn:
      'BETRAYAL & CALCULATED COMEBACK ARC: Protagonist discovers betrayal by a trusted partner/friend/colleague, stays composed instead of screaming melodramatically, gathers decisive proof, and executes an airtight dignified reversal.',
  },
  {
    id: 'family_inheritance_sandwich',
    labelId: 'Rahasia Keluarga, Warisan & Beban Sandwich Generation',
    labelEn: 'Family Secret, Inheritance & Sandwich Generation',
    promptRuleEn:
      'FAMILY SACRIFICE & HIDDEN TRUTH ARC: Grounded domestic tension around unspoken family sacrifice, unfair blame on the quiet provider (sandwich generation), inheritance/house-key conflict, and an emotional receipt/letter reveal that shatters assumptions.',
  },
  {
    id: 'secret_past_romance',
    labelId: 'Pertemuan Tak Terduga, Kontrak & Rahasia Masa Lalu',
    labelEn: 'Unexpected Reunion & Secret Past Romance',
    promptRuleEn:
      'UNEXPECTED REUNION & SECRET PAST ARC: High-chemistry interpersonal tension between two leads bound by an unresolved past promise, misunderstanding, or sudden collaboration where hidden devotion surfaces through subtle gestures and a shared keepsake.',
  },
  {
    id: 'psychological_evidence_mystery',
    labelId: 'Misteri Bukti Tersembunyi, Chat/CCTV Bocor & Plot-Twist Psikologis',
    labelEn: 'Hidden Evidence & Psychological Twist Mystery',
    promptRuleEn:
      'PSYCHOLOGICAL EVIDENCE & ANOMALY TWIST ARC: Every beat plants a concrete visual clue (timestamped chat, background reflection, missing key, altered document) leading to a sharp perspective-flipping revelation.',
  },
]);

export const MICRODRAMA_CANONICAL_CLIFFHANGERS = Object.freeze([
  {
    id: 'auto',
    labelId: 'Otomatis Sesuai Peran Episode',
    labelEn: 'Auto by Episode Role',
    promptRuleEn:
      'Match the ending cut to the episode role: hard unresolved interruption for non-finale episodes, cathartic payoff or comment-debate dilemma for finale/standalone.',
  },
  {
    id: 'identity_reveal_cut',
    labelId: 'Cut Tepat Saat Identitas / Rahasia Terbuka',
    labelEn: 'Hard Cut on Identity / Secret Reveal',
    promptRuleEn:
      'IDENTITY REVEAL HARD CUT: In the final panel, reveal the game-changing identity/truth and cut immediately on the opponent’s frozen shock reaction before they can finish responding.',
  },
  {
    id: 'shock_arrival',
    labelId: 'Kedatangan Tokoh / Saksi Kunci di Detik Terakhir',
    labelEn: 'Last-Second Witness / Key Character Arrival',
    promptRuleEn:
      'SHOCK ARRIVAL CLIFFHANGER: In the final panel, a door opens / voice interrupts / unexpected witness steps into frame holding the missing piece of the puzzle right at peak confrontation.',
  },
  {
    id: 'evidence_exposed',
    labelId: 'Bukti Fisik (Amplop / Layar HP / Cincin / Dokumen) Diletakkan di Meja',
    labelEn: 'Undeniable Physical Prop / Evidence Exposed',
    promptRuleEn:
      'PHYSICAL EVIDENCE SLAM CLIFFHANGER: Final panel focuses on a macro/tight reaction as the undeniable physical prop (document, phone chat, ring, recording, key) is placed in plain sight.',
  },
  {
    id: 'moral_dilemma_debate',
    labelId: 'Dilema Moral Dua Sisi (Pancing Debat Komentar)',
    labelEn: 'Two-Sided Moral Dilemma (Comment Debate Trigger)',
    promptRuleEn:
      'POLARIZING MORAL DILEMMA ENDING: Both characters hold understandable human motives; final panel lands on an agonizing choice that splits viewers 50/50 in the comments.',
  },
  {
    id: 'cathartic_finale_payoff',
    labelId: 'Karma Tuntas & Resolusi Memuaskan (Finale / Standalone)',
    labelEn: 'Cathartic Karma & Complete Payoff',
    promptRuleEn:
      'CATHARTIC FINALE PAYOFF: Deliver complete emotional justice, vindication, or heartfelt reconciliation in the final panel with a resonant visual callback.',
  },
]);

const TAXONOMY_PROFILES = Object.freeze({
  microdrama: {
    tropeFieldLabelId: 'Arketipe Alur Konflik Viral',
    tropeFieldLabelEn: 'Viral Conflict Arc Archetype',
    closingFieldLabelId: 'Gaya Cliffhanger & Penutup Episode',
    closingFieldLabelEn: 'Cliffhanger & Episode Ending Style',
    signaturePropDefaultId: 'Bukti fisik kunci (amplop dokumen / layar pesan HP / cincin / tanda identitas) yang terbaca jelas tanpa suara',
    signaturePropRuleEn:
      'Anchor tension around a mute-proof physical drama prop (document envelope, phone chat screen, heirloom ring, house key, VIP credential, or handwritten letter).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST open mid-conflict or at a razor-sharp confrontation, betrayal, or secret reveal with emotional stakes and the signature physical prop immediately visible—ZERO slow greetings or generic intro.',
    tropes: MICRODRAMA_CANONICAL_TROPES,
    closings: MICRODRAMA_CANONICAL_CLIFFHANGERS,
  },

  social_relationship: {
    tropeFieldLabelId: 'Arketipe Dinamika Hubungan Viral',
    tropeFieldLabelEn: 'Viral Relationship Arc Archetype',
    closingFieldLabelId: 'Gaya Klimaks & Penutup Emosional',
    closingFieldLabelEn: 'Emotional Climax & Closing Style',
    signaturePropDefaultId: 'Benda kenangan personal (bekal makanan / payung / jaket / pesan singkat / foto lama)',
    signaturePropRuleEn:
      'Anchor emotional subtext around an intimate everyday object (packed lunchbox, shared umbrella, handwritten note, worn jacket, or family keepsake).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST immediately establish the tender, unspoken, or heartbreaking human bond between recognizable characters with an intimate everyday prop and clear emotional subtext.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Sesuai Subkategori Hubungan', labelEn: 'Auto by Relationship Subcategory', promptRuleEn: 'Choose the most authentic, emotionally resonant interpersonal bond arc matching the premise.' },
      { id: 'unspoken_family_sacrifice', labelId: 'Kasih Sayang & Pengorbanan Diam-Diam Orang Tua / Keluarga', labelEn: 'Unspoken Parental & Family Devotion', promptRuleEn: 'UNSPOKEN PARENTAL/FAMILY CARE ARC: Reveal quiet love through small overlooked actions (tucked lunch money, waiting up late, repaired item) rather than melodramatic speeches.' },
      { id: 'true_friend_3am_loyalty', labelId: 'Ujian Solidaritas Sahabat Sejati di Saat Terpuruk', labelEn: '3 AM True Friendship Solidarity', promptRuleEn: 'TRUE FRIENDSHIP LOYALTY ARC: Contrast fair-weather acquaintances with the one loyal friend who shows up unexpectedly during a real breakdown or setback.' },
      { id: 'sweet_awkward_first_love', labelId: 'Momen Manis PDKT, Salah Tingkah & Kejujuran Perasaan', labelEn: 'Sweet Awkward Crush & Honest Moment', promptRuleEn: 'TENDER CRUSH & VULNERABILITY ARC: Build relatable romantic chemistry through subtle gestures, hesitant pauses, and one sincere breakthrough moment.' },
      { id: 'peaceful_closure_growth', labelId: 'Proses Mengikhlaskan, Reuni Dewasa & Berdamai dengan Masa Lalu', labelEn: 'Graceful Closure & Emotional Maturity', promptRuleEn: 'BITTERSWEET CLOSURE ARC: Two people face an unresolved memory with maturity, trading resentment for quiet gratitude and closure.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis Sesuai Emosi Cerita', labelEn: 'Auto by Story Emotion', promptRuleEn: 'Close on the most resonant human gesture or relatable emotional beat.' },
      { id: 'small_gesture_tearjerker', labelId: 'Detail Gestur Kecil yang Menghangatkan / Mengharukan Hati', labelEn: 'Quiet Gesture Emotional Reveal', promptRuleEn: 'QUIET GESTURE PAYOFF: Close on a macro detail of a caring gesture that recontextualizes the character’s earlier silence.' },
      { id: 'relatable_curhat_trigger', labelId: 'Dilema Perasaan Relatable (Pancing Curhat di Komentar)', labelEn: 'Relatable Feeling (Comment Story Trigger)', promptRuleEn: 'RELATABLE COMMENT TRIGGER: End on an honest unspoken moment that compels viewers to share their own experiences in comments.' },
      { id: 'warm_reconciliation_hold', labelId: 'Senyum Damai & Rekonsiliasi Hangat', labelEn: 'Warm Reconciliation & Peaceful Smile', promptRuleEn: 'HEARTFELT RECONCILIATION ENDING: Deliver earned warmth and mutual understanding in the final shot.' },
    ],
  },

  time_travel: {
    tropeFieldLabelId: 'Arketipe Alur Vlogger Lintas Zaman',
    tropeFieldLabelEn: 'Time-Travel Vlogger Arc Archetype',
    closingFieldLabelId: 'Gaya Twist & Penutup Sejarah',
    closingFieldLabelEn: 'Historical Twist & Ending Style',
    signaturePropDefaultId: 'Artefak autentik sesuai era (uang kepeng kuno / rempah & kuliner pasar kuno / prasasti / perangkat masa depan)',
    signaturePropRuleEn:
      'Anchor interaction around an authentic era-specific object (ancient kepeng coins, period street food, carved inscription, traditional craft tool, or futuristic 2120 transit device — strictly ZERO anachronistic modern paperwork in ancient eras!).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST immediately signal the cross-time / epoch anomaly in BOTH visual framing (authentic period monument, architecture, crowd attire, or temporal glow) AND opening spoken line so viewers instantly recognize a time-travel premise from second 0 rather than a generic forest or street vlog.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Sesuai Era & Lokasi Time Travel', labelEn: 'Auto by Historical/Future Era', promptRuleEn: 'Select the most immersive interactive time-travel vlogger or first-person POV angle for the chosen epoch.' },
      { id: 'culture_shock_local_banter', labelId: 'Kejutan Budaya: Vlogger Modern Ngobrol & Menawar ke Warga Era Kuno', labelEn: 'Culture Shock Vlog & Local Banter', promptRuleEn: 'HISTORICAL CULTURE-SHOCK VLOG ARC: Time-traveling vlogger casually chats, bargains, or asks everyday questions to expressive period locals, revealing fascinating authentic daily customs of that era.' },
      { id: 'eve_of_monumental_history', labelId: 'Tiba Tepat Menjelang Peristiwa Sejarah Agung Terjadi', labelEn: 'Arriving Minutes Before a Historic Milestone', promptRuleEn: 'EVE OF MONUMENTAL HISTORY ARC: Protagonist arrives right as a legendary Nusantara or world historical event unfolds around them, witnessing history firsthand from street level.' },
      { id: 'living_nusantara_folklore', labelId: 'Menyaksikan Langsung Asal-Usul Legenda & Cerita Rakyat Nusantara', labelEn: 'Witnessing Living Nusantara Folklore', promptRuleEn: 'LIVING FOLKLORE EXPEDITION ARC: Explorer steps directly into an iconic Indonesian legend setting at its decisive turning point with respectful awe and interactive dialogue.' },
      { id: 'future_2120_contrast', labelId: 'Jelajah Masa Depan 2120 & Kontras Kehidupan Nusantara Modern', labelEn: 'Exploring Year 2120 Futuristic Society', promptRuleEn: 'FUTURISTIC 2120 VLOG ARC: Explore believable high-tech Indonesian urban/ecological future while interviewing future citizens about what changed since the 2020s.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis Sesuai Momen Era', labelEn: 'Auto by Era Climax', promptRuleEn: 'End on an unforgettable historical spectacle, witty vlogger sign-off, or cliffhanger.' },
      { id: 'historic_spectacle_erupts', labelId: 'Momen Ikonik Era Tersebut Pecah Tepat di Belakang Kamera', labelEn: 'Iconic Historical Spectacle Unfolds Behind Camera', promptRuleEn: 'HISTORIC SPECTACLE CLIMAX: Final frame reveals the grand historical landmark, fleet, procession, or phenomenon in full awe-inspiring scale behind the explorer.' },
      { id: 'time_shift_urgent_cut', labelId: 'Waktu Berkedip / Harus Segera Pindah Era di Detik Kritis', labelEn: 'Time-Jump Flicker at Critical Moment', promptRuleEn: 'URGENT TIME-SHIFT CLIFFHANGER: Right as a local elder/guard reveals a startling secret or notices something odd, temporal light ripples force an urgent sign-off.' },
      { id: 'history_fact_debate_hook', labelId: 'Fakta Mengejutkan Zaman Itu (Pancing Diskusi Sejarah)', labelEn: 'Surprising Period Fact (History Discussion Trigger)', promptRuleEn: 'HISTORICAL CURIOSITY PAYOFF: Close on a concrete, lesser-known authentic detail of that era that sparks viewer fact-checking and lively discussion.' },
    ],
  },

  mystery_horror: {
    tropeFieldLabelId: 'Arketipe Alur Misteri & Investigasi',
    tropeFieldLabelEn: 'Mystery & Suspense Arc Archetype',
    closingFieldLabelId: 'Gaya Cliffhanger & Penutup Misteri',
    closingFieldLabelEn: 'Mystery Cliffhanger & Ending Style',
    signaturePropDefaultId: 'Petunjuk anomalis (senter redup / foto arsip tua / jam berhenti / rekaman CCTV / pintu ruang terlarang)',
    signaturePropRuleEn:
      'Anchor suspense around an eerie atmospheric clue (flashlight beam catching an anomaly, archival photograph detail, stopped clock, unexplained footprint, or ajar door — zero gore).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST immediately drop viewers into an eerie atmosphere with an unmistakable physical anomaly, timestamp/clue, or unsettling stillness—never a bright generic vlog opening.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Sesuai Subkategori Misteri', labelEn: 'Auto by Mystery Subcategory', promptRuleEn: 'Build eerie atmospheric suspense or factual case-file intrigue tailored to the premise without cheap gore.' },
      { id: 'unsolved_documented_case', labelId: 'Bedah Kasus Nyata & Jejak Hilang Tak Terpecahkan (Case File)', labelEn: 'Unsolved Real-World Case File', promptRuleEn: 'DOCUMENTED ENIGMA CASE-FILE ARC: Anomaly discovered → physical clues examined → competing explanations weighed → haunting unanswered question.' },
      { id: 'hidden_visual_anomaly_clue', labelId: 'Anomali Visual Tersembunyi (Detail Ganjil di Latar / CCTV)', labelEn: 'Hidden Background Anomaly & Glitch', promptRuleEn: 'SUBTLE VISUAL ANOMALY ARC: Everything seems ordinary at first glance until progressive closer inspection reveals an impossible detail in reflections, shadows, or timestamps.' },
      { id: 'nocturnal_forbidden_rules', labelId: 'Penelusuran Malam & Aturan Tempat Tua yang Dilanggar', labelEn: 'Nocturnal Exploration & Unspoken Rule', promptRuleEn: 'NOCTURNAL SUSPENSE ARC: Quiet night atmosphere escalates through sound, flickering practical lights, and one broken rule of an isolated location.' },
      { id: 'science_behind_eerie_phenomenon', labelId: 'Sisi Ilmiah Mengerikan di Balik Fenomena Tak Terjelaskan', labelEn: 'Chilling Real Science Behind Eerie Phenomena', promptRuleEn: 'EERIE SCIENTIFIC REALITY ARC: Unpack the unsettling acoustic, deep-ocean, neurological, or environmental truth behind a terrifying phenomenon.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Pertanyaan Menggantung / Twist)', labelEn: 'Auto Atmospheric Suspense Ending', promptRuleEn: 'End on lingering eerie suspense or an unresolved factual enigma that haunts viewers.' },
      { id: 'two_theories_viewer_vote', labelId: 'Dua Teori Berlawanan (Penonton Diminta Menebak di Komentar)', labelEn: 'Two Competing Theories (Viewer Debate)', promptRuleEn: 'COMPETING THEORIES DEBATE ENDING: Present two plausible explanations and leave the final visual clue open for viewers to debate in comments.' },
      { id: 'subtle_last_frame_chill', labelId: 'Detail Bayangan / Anomali Tertangkap Diam-Diam di Frame Akhir', labelEn: 'Subtle Background Detail in Final Frame', promptRuleEn: 'QUIET LAST-FRAME CHILL: Without any grotesque jump-scare face, place one unmistakable eerie anomaly in the background of the closing shot that rewards rewatching.' },
      { id: 'deeper_rabbit_hole_reveal', labelId: 'Bukti Terakhir Justru Membuka Misteri Baru yang Lebih Besar', labelEn: 'Final Clue Opens a Bigger Mystery', promptRuleEn: 'DEEPER ENIGMA CLIFFHANGER: Solving the initial question uncovers a second, far larger mystery.' },
    ],
  },

  fantasy_scale: {
    tropeFieldLabelId: 'Arketipe Alur Fantasi & Skala Visual',
    tropeFieldLabelEn: 'Fantasy & Scale Wonder Archetype',
    closingFieldLabelId: 'Gaya Klimaks & Penutup Spektakuler',
    closingFieldLabelEn: 'Epic Climax & Scale Reveal Style',
    signaturePropDefaultId: 'Pusaka berpendar / gerbang cahaya / objek pembanding skala (koin, cangkir kopi, pepohonan)',
    signaturePropRuleEn:
      'Anchor wonder around either a sacred mythic artifact/portal OR a crystal-clear real-world scale reference object (coin, teacup, tree line, rooftop) visible across frames.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST immediately showcase the awe-inspiring fantastical anomaly or impossible scale contrast alongside a real-world size anchor (coin, cup, treeline, or silhouette) right in frame one.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Sesuai Dunia Mitologi / Skala', labelEn: 'Auto Mythic or Scale Wonder', promptRuleEn: 'Craft awe-inspiring mythic world-building or physically plausible micro/colossal scale contrast.' },
      { id: 'awakening_nusantara_legend', labelId: 'Kebangkitan Penjaga / Makhluk Mitologi Nusantara & Dunia', labelEn: 'Awakening of a Legendary Guardian', promptRuleEn: 'MYTHIC AWAKENING ARC: Calm world → ancient omen → majestic appearance of the legendary creature/guardian → peak display of elemental awe.' },
      { id: 'hidden_miniature_civilization', labelId: 'Peradaban Miniatur Sibuk di Dalam Benda Sehari-hari', labelEn: 'Bustling Miniature World Inside Everyday Object', promptRuleEn: 'TILT-SHIFT MINIATURE CIVILIZATION ARC: Macro zoom into a familiar everyday object reveals tiny coordinated workers/inhabitants engineering an intricate world.' },
      { id: 'gentle_colossus_modern_world', labelId: 'Sosok / Objek Raksasa Kolosal Melintasi Kota & Alam Nyata', labelEn: 'Colossal Giant Traversing Real Landscapes', promptRuleEn: 'COLOSSAL SCALE CONTRAST ARC: Low-angle atmospheric perspective with realistic dust, mist, and mass as a colossal entity interacts peacefully or epically with a real environment.' },
      { id: 'portal_between_realms', labelId: 'Penemuan Gerbang Rahasia Menuju Dimensi / Kerajaan Kuno', labelEn: 'Threshold Portal to a Hidden Realm', promptRuleEn: 'HIDDEN REALM THRESHOLD ARC: Crossing from an ordinary natural landmark into a breathtaking enchanted or lost civilization.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Panorama Epik / Twist Skala)', labelEn: 'Auto Epic Panorama or Scale Twist', promptRuleEn: 'Close on maximum visual wonder or a mind-bending scale reveal.' },
      { id: 'mind_bending_zoom_out_scale', labelId: 'Zoom-Out Mengejutkan yang Mengungkap Skala Sebenarnya', labelEn: 'Mind-Bending Zoom-Out Scale Reveal', promptRuleEn: 'SCALE REVEAL TWIST: Pull back smoothly in the final shot to reveal the entire epic scene sits inside a raindrop, coffee cup, palm, or vast horizon.' },
      { id: 'majestic_horizon_aftermath', labelId: 'Panorama Megah & Pertanda Babak Legenda Baru', labelEn: 'Majestic Panorama & Mythic Omen', promptRuleEn: 'MAJESTIC MYTHIC AFTERMATH: Linger on a wide volumetric panorama that inspires awe and replay value.' },
      { id: 'seamless_scale_loop', labelId: 'Seamless Loop Visual Mikro-ke-Makro', labelEn: 'Seamless Micro-to-Macro Visual Loop', promptRuleEn: 'SEAMLESS SCALE LOOP: Match final frame geometry back to the opening shot for effortless infinite looping.' },
    ],
  },

  kids_cheerful: {
    tropeFieldLabelId: 'Arketipe Alur Cerita & Edukasi Anak',
    tropeFieldLabelEn: 'Kids Story & Learning Arc',
    closingFieldLabelId: 'Gaya Penutup & Pesan Budi Pekerti',
    closingFieldLabelEn: 'Cheerful Ending & Positive Lesson Style',
    signaturePropDefaultId: 'Benda petualangan ramah anak (buah warna-warni / bola / peta bintang / mainan edukatif)',
    signaturePropRuleEn:
      'Use bright, 100% child-safe playful story props (colorful fruit, star map, toy blocks, watering can, or friendly musical instrument — strictly ZERO adult drama props!).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST open in a bright, sunlit playful world introducing the friendly hero character(s), colorful signature prop, and simple joyful curiosity right in the first 3 seconds.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Ramah Anak (Ceria & Edukatif)', labelEn: 'Auto Child-Safe Cheerful Quest', promptRuleEn: 'Create a warm, colorful, 100% child-safe mini-adventure teaching one clear positive lesson through friendly actions and rhythm.' },
      { id: 'teamwork_helping_friends', labelId: 'Gotong Royong & Saling Menolong Bersama Sahabat Imut', labelEn: 'Teamwork & Helping Friends Fable', promptRuleEn: 'CHEERFUL TEAMWORK FABLE ARC: Two adorable friends face a playful oversized obstacle, try together, and succeed through sharing and cooperation.' },
      { id: 'good_daily_habits_adventure', labelId: 'Misi Menyenangkan Belajar Kebiasaan Baik & Sopan Santun', labelEn: 'Joyful Healthy Habits & Polite Manners', promptRuleEn: 'POSITIVE HABITS QUEST ARC: Turn an everyday child habit (tidying toys, sharing snacks, washing hands, saying thank you) into a joyful mini-celebration.' },
      { id: 'colors_numbers_nature_discovery', labelId: 'Petualangan Mengenal Warna, Angka, Suara & Alam Sekitar', labelEn: 'Colors, Numbers & Nature Discovery', promptRuleEn: 'EARLY LEARNING DISCOVERY ARC: Playful visual counting, color matching, or friendly nature exploration with clear repetition toddlers love.' },
      { id: 'clever_archipelago_fable', labelId: 'Dongeng Fabel Cerdik & Jujur Bergaya Ceria', labelEn: 'Clever & Honest Animal Fable', promptRuleEn: 'WHOLESOME ANIMAL FABLE ARC: Gentle wit, honesty, and kindness triumph peacefully with lots of expressive smiles and zero scary elements.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Pesan Positif & Tawa Bersama)', labelEn: 'Auto Joyful Lesson Recap', promptRuleEn: 'End on a warm, happy celebration reinforcing the single positive takeaway.' },
      { id: 'warm_lesson_group_cheer', labelId: 'Perayaan Gembira & Pesan Budi Pekerti yang Mudah Diingat', labelEn: 'Happy Celebration & Memorable Moral', promptRuleEn: 'JOYFUL MORAL CELEBRATION: Characters celebrate together peacefully, making the positive habit/lesson unmistakable and heartwarming.' },
      { id: 'interactive_playful_question', labelId: 'Pertanyaan Interaktif Ceria Mengajak Anak Menebak', labelEn: 'Playful Interactive Question for Kids', promptRuleEn: 'INTERACTIVE KID ENGAGEMENT ENDING: Close with a cheerful friendly wave or visual prompt encouraging children and parents to answer together.' },
      { id: 'next_sunny_adventure_hint', labelId: 'Kejutan Teman / Peta Baru untuk Episode Petualangan Berikutnya', labelEn: 'Cheerful Hint at Next Friendly Adventure', promptRuleEn: 'GENTLE ADVENTURE TEASER: Reveal a cute new rainbow path or friendly animal waving hello for the next episode—never scary or stressful.' },
    ],
  },

  comedy_relatable_pet: {
    tropeFieldLabelId: 'Arketipe Alur Komedi & Relatable Viral',
    tropeFieldLabelEn: 'Viral Comedy & Relatable Arc',
    closingFieldLabelId: 'Gaya Punchline & Penutup Komedi',
    closingFieldLabelEn: 'Comedic Punchline & Ending Style',
    signaturePropDefaultId: 'Objek komedi harian (dompet tipis / alarm HP / charger terakhir / mangkuk camilan anabul)',
    signaturePropRuleEn:
      'Use an instantly recognizable everyday comedic prop (empty wallet, tangled charger, snoozed alarm, coffee cup, or pet treat bowl) that sells the joke visually without text.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST trigger instant relatable comedic recognition—a bold deadpan expression, expectations clash, or adorable pet POV reaction paired with the everyday comedic prop in frame one.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Timing Komedi & Relatability Tertinggi)', labelEn: 'Auto High-Retention Comedy/Relatable', promptRuleEn: 'Pick the sharpest comedic or "this is so me!" relatable premise with fast escalation and zero filler.' },
      { id: 'expectation_vs_reality_fail', labelId: 'Ekspektasi Keren vs Realita Berantakan yang Mengocok Perut', labelEn: 'High Expectation vs Hilarious Reality', promptRuleEn: 'EXPECTATION VS REALITY CONTRAST ARC: Contrast polished confident expectation directly against chaotic, ultra-relatable everyday reality.' },
      { id: 'petty_issue_absurd_escalation', labelId: 'Masalah Sepele Harian Membesar Jadi Kekacauan Absurd', labelEn: 'Tiny Everyday Problem Escalates Absurdly', promptRuleEn: 'ABSURD ESCALATION COMEDY ARC: A tiny relatable annoyance snowballs rapidly into over-the-top serious action before a hilarious deflating punchline.' },
      { id: 'honest_inner_monologue_roast', labelId: 'Monolog Batin Jujur ("Itu Gue Banget!" / Pikiran Bos Anabul)', labelEn: ' brutally Honest Inner Monologue / Pet Boss POV', promptRuleEn: 'HONEST INNER-MONOLOGUE ARC: Pair deadpan or adorable facial expressions with hilariously accurate inner thoughts everyone recognizes.' },
      { id: 'clever_shortcut_backfire', labelId: 'Trik Sok Pintar yang Berujung Senjata Makan Tuan', labelEn: 'Overconfident Shortcut Backfires', promptRuleEn: 'CLEVER PLAN BACKFIRE ARC: Character invents a lazy/genius shortcut that almost works—until an ironic last-second backfire.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Punchline Tajam Tanpa Penjelasan)', labelEn: 'Auto Sharp Punchline Cut', promptRuleEn: 'Cut right on the comedic punchline reaction without over-explaining the joke.' },
      { id: 'deadpan_freeze_cut', labelId: 'Cut Cepat Tepat di Ekspresi Wajah Deadpan / Pasrah', labelEn: 'Hard Cut on Deadpan Reaction Face', promptRuleEn: 'DEADPAN REACTION CUT: Freeze/cut immediately on the character’s or pet’s priceless deadpan stare right as the punchline lands.' },
      { id: 'petty_plot_twist_reveal', labelId: 'Plot-Twist Receh ("Ternyata Dari Tadi Cuma Gara-Gara...")', labelEn: 'Ironic Petty Reveal Twist', promptRuleEn: 'PETTY TWIST PAYOFF: Reveal that all the dramatic tension was actually over something hilariously mundane.' },
      { id: 'share_to_friend_loop', labelId: 'Loop Kocak Kembali ke Kebiasaan Awal (Pancing Share ke Teman)', labelEn: 'Relatable Habit Loop (Share Trigger)', promptRuleEn: 'RELATABLE HABIT LOOP: Character vows "never again" and immediately repeats the exact habit 1 second later.' },
    ],
  },

  pov_challenge_journey: {
    tropeFieldLabelId: 'Arketipe Alur POV & Perjalanan Tantangan',
    tropeFieldLabelEn: 'POV Immersion & Challenge Journey Arc',
    closingFieldLabelId: 'Gaya Klimaks & Penutup Tantangan',
    closingFieldLabelEn: 'Climax & Journey Payoff Style',
    signaturePropDefaultId: 'Peralatan langsung di tangan pelaku (kemudi / alat latihan / jurnal progres Hari 1-30)',
    signaturePropRuleEn:
      'Keep hands-on equipment, progress object, or first-person interaction tool consistent across every stage.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST drop straight into immersive first-person POV hands/eye-line or crisp Day-1 / Hour-0 challenge stakes with real equipment and physical tension immediately visible.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis Sesuai Situasi POV / Tantangan', labelEn: 'Auto Immersive POV or Growth Arc', promptRuleEn: 'Place viewers viscerally inside the first-person moment or authentic day-by-day challenge progression.' },
      { id: 'adrenaline_first_person_moment', labelId: 'Momen Berdebar / Profesi Ekstrem Langsung dari Mata Pelaku', labelEn: 'First-Person High-Adrenaline Immersion', promptRuleEn: 'IMMERSIVE FIRST-PERSON SENSORY ARC: Immediate entry into a thrilling or rare perspective → rising sensory intensity → breathtaking peak.' },
      { id: 'awkward_social_twist_pov', labelId: 'POV Situasi Sosial Tak Terduga & Identitas Lawan Bicara Mengejutkan', labelEn: 'Unexpected Social Encounter POV Twist', promptRuleEn: 'INTERACTIVE SOCIAL POV TWIST ARC: Characters talk directly to the camera lens in an everyday scenario that suddenly flips with an unexpected reveal.' },
      { id: 'zero_to_mastery_honest_grind', labelId: 'Perjalanan Jujur Dari Nol, Sempat Gagal, Hingga Akhirnya Berhasil', labelEn: 'Honest Day-1 Struggle to Breakthrough Mastery', promptRuleEn: 'AUTHENTIC GROWTH DIARY ARC: Show stiff Day-1 struggle and mid-journey setback honestly before the earned visible breakthrough.' },
      { id: 'creative_constraint_sprint', labelId: 'Tantangan Batasan Unik 24 Jam / 7 Hari Penuh Kreativitas', labelEn: '24-Hour / 7-Day Resourceful Constraint Sprint', promptRuleEn: 'RESOURCEFUL CHALLENGE SPRINT ARC: Clear rule/constraint established in 3s → clever adaptation under pressure → surprising real outcome.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Payoff Imersif / Inspiratif)', labelEn: 'Auto Immersive or Inspiring Payoff', promptRuleEn: 'Deliver an earned breakthrough or interactive first-person cliffhanger.' },
      { id: 'what_would_you_do_choice', labelId: 'Cut di Momen Keputusan ("Kalau Kamu di Posisi Ini, Pilih Mana?")', labelEn: 'Interactive Viewer Choice Cut', promptRuleEn: 'VIEWER CHOICE DILEMMA CUT: Pause at the decisive first-person moment so viewers comment what they would do.' },
      { id: 'earned_transformation_proof', labelId: 'Kontras Bukti Hari ke-1 vs Hasil Akhir yang Menginspirasi', labelEn: 'Day-1 vs Final Breakthrough Proof', promptRuleEn: 'EARNED PROGRESS PAYOFF: Match the exact framing of the opening struggle to showcase genuine skill/habit mastery.' },
    ],
  },

  transform_culinary_sensory: {
    tropeFieldLabelId: 'Arketipe Alur Transformasi & Imajinasi Visual',
    tropeFieldLabelEn: 'Visual Metamorphosis & Sensory Arc',
    closingFieldLabelId: 'Gaya Reveal Akhir & Penutup Sensorik',
    closingFieldLabelEn: 'Final Reveal & Sensory Payoff Style',
    signaturePropDefaultId: 'Subjek utama / hidangan ikonik dengan framing & pencahayaan yang berevolusi tajam',
    signaturePropRuleEn:
      'Keep the core subject silhouette, camera framing, or hero dish plating 100% anchored while textures, steam, glaze, or architectural details transform dramatically.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST open with a stark humble/raw starting state or a mouthwatering macro sensory burst that locks visual contrast before metamorphosis begins.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Kontras Visual & Sensorik Tertinggi)', labelEn: 'Auto High-Contrast Metamorphosis / Sensory', promptRuleEn: 'Maximize visual awe through stark locked-frame transformation or mouthwatering culinary storytelling.' },
      { id: 'humble_to_masterpiece_morph', labelId: 'Kontras Ekstrem: Kondisi Sederhana Berubah Jadi Mahakarya Megah', labelEn: 'Humble Before to Masterpiece After', promptRuleEn: 'LOCKED-FRAME BEFORE-TO-MASTERPIECE ARC: Identical camera angle transforms step-by-step from worn/humble starting state into stunning 4K elegance.' },
      { id: 'era_and_style_progression', labelId: 'Evolusi Lintas Zaman, Usia, atau Gaya Artistik Secara Mulus', labelEn: 'Seamless Era, Age, or Art-Style Evolution', promptRuleEn: 'CHRONOLOGICAL / MULTIVERSE EVOLUTION ARC: Smooth progressive metamorphosis across eras or art mediums while keeping core identity recognizable.' },
      { id: 'heritage_sensory_food_lore', labelId: 'Kisah Filosofi Resep & Tekstur Kuliner Makro Menggugah Selera', labelEn: 'Sensory Culinary Craft & Heritage Lore', promptRuleEn: 'SENSORY CULINARY STORY ARC: Appetizing macro sizzle/steam hook → rare ingredient/heritage craft → signature plating moment.' },
      { id: 'creative_fusion_reimagination', labelId: 'Eksperimen Imajinatif Lintas Budaya / Konsep Tak Terduga', labelEn: 'Imaginative Cross-Culture Fusion Concept', promptRuleEn: 'IMAGINATIVE FUSION ARC: Reimagine a beloved local dish or familiar object across unexpected styles or regional variations.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Hero Reveal Tahan 1.5 Detik)', labelEn: 'Auto Hero Reveal Hold', promptRuleEn: 'Hold cleanly on the dazzling final reveal so viewers absorb every texture.' },
      { id: 'hero_glory_reveal_hold', labelId: 'Hero Shot Hasil Akhir dengan Pencahayaan Dramatis Memukau', labelEn: 'Dramatic Hero Reveal Shot', promptRuleEn: 'HERO REVEAL FINALE: Bathe the completed transformation or dish in rich rim lighting with a steady 1.5s hold.' },
      { id: 'vote_favorite_version_trigger', labelId: 'Pancing Penonton Memilih Versi/Tahap Favorit di Komentar', labelEn: 'Viewer Favorite-Stage Vote Trigger', promptRuleEn: 'FAVORITE VERSION ENGAGEMENT ENDING: Frame the final reveal to spark viewer votes on which stage/style won.' },
    ],
  },

  explanatory_science: {
    tropeFieldLabelId: 'Arketipe Sudut Hook Sains & Edukasi Viral',
    tropeFieldLabelEn: 'Viral Science & Fact Hook Archetype',
    closingFieldLabelId: 'Gaya Konklusi & Pemantik Diskusi',
    closingFieldLabelEn: 'Scientific Takeaway & Discussion Style',
    signaturePropDefaultId: 'Simulasi objek/fenomena sains utama (skala planet, penampang anatomi, mekanisme fisika nyata)',
    signaturePropRuleEn:
      'Keep the scientific phenomenon, physical simulation, or real-world mechanism as the visual star of every frame.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST open immediately on the striking scientific phenomenon, counter-intuitive "what if" anomaly, or tangible scale comparison that compels viewers to watch why.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Fakta Mengejutkan & Rantai Sebab-Akibat)', labelEn: 'Auto High-Curiosity Cause & Effect', promptRuleEn: 'Open with a striking counter-intuitive visual phenomenon and unpack the real cause-and-effect chain step by step.' },
      { id: 'domino_chain_reaction', labelId: 'Simulasi Rantai Domino Sebab-Akibat Detik demi Detik', labelEn: 'Step-by-Step Domino Cascade Simulation', promptRuleEn: 'CAUSAL DOMINO CASCADE ARC: 1 clear hypothetical/real trigger → immediate physical impact → systemic chain reaction → surprising global equilibrium.' },
      { id: 'everyday_myth_debunked', labelId: 'Membongkar Mitos Populer Harian dengan Bukti Ilmiah Visual', labelEn: 'Everyday Myth Busted Visually', promptRuleEn: 'MYTH-BUSTING VISUAL PROOF ARC: Challenge a widespread everyday misconception in 0-3s and demonstrate the real mechanism visually.' },
      { id: 'astonishing_scale_comparison', labelId: 'Perbandingan Skala, Waktu & Fakta Ekstrem yang Mencengangkan', labelEn: 'Mind-Blowing Scale & Extreme Fact Comparison', promptRuleEn: 'VISUAL SCALE COMPARISON ARC: Make abstract scientific/historical numbers tangible through vivid physical side-by-side visual scale.' },
      { id: 'hidden_inner_mechanism', labelId: 'Membedah Cara Kerja Tersembunyi di Dalam Tubuh / Alam / Teknologi', labelEn: 'Cutaway Inside Hidden Natural/Tech Mechanisms', promptRuleEn: 'CUTAWAY MECHANISM EXPLAINER ARC: Zoom inside the unseen biological, geological, or engineering process driving an everyday marvel.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Konklusi Tajam & Mind-Blowing)', labelEn: 'Auto Mind-Expanding Takeaway', promptRuleEn: 'Land on a memorable scientific insight that rewards rewatching and sharing.' },
      { id: 'paradox_rewatch_loop', labelId: 'Fakta Paradoks Penutup yang Menyambung ke Hook Awal (Loop)', labelEn: 'Paradox Insight Looping Back to Opening Hook', promptRuleEn: 'CIRCULAR INSIGHT LOOP: Frame the final scientific conclusion so it bridges seamlessly back into the opening question.' },
      { id: 'thought_provoking_debate_q', labelId: 'Pertanyaan Spekulatif Cerdas Pemantik Diskusi Komentar', labelEn: 'Thought-Provoking Question for Comments', promptRuleEn: 'INTELLECTUAL DEBATE TRIGGER: Close with one grounded follow-up "what if" question that invites smart comment discussion.' },
    ],
  },

  affiliate_direct: {
    tropeFieldLabelId: 'Arketipe Sudut Hook Affiliate & Review Produk',
    tropeFieldLabelEn: 'Affiliate Product Showcase & Review Hook',
    closingFieldLabelId: 'Fokus Akhir Produk',
    closingFieldLabelEn: 'Product Lock Focus',
    signaturePropDefaultId: 'Produk unggahan (warna asli, tekstur bahan, motif, potongan, dan detail kemasan terkunci 100%)',
    signaturePropRuleEn:
      'Keep the uploaded hero product geometry, true color, fabric/texture, stitching/pattern, packaging OCR, and hands-on demonstration physically accurate across every panel.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–2s) MUST immediately open ON the uploaded product with direct clear visual presentation + crisp benefit explanation — ZERO fictional storytelling, ZERO lobby drama, ZERO meandering intro.',
    tropes: [
      {
        id: 'auto',
        labelId: 'Otomatis (Showcase Produk Langsung & Spill Detail — Paling Viral)',
        labelEn: 'Auto Direct Viral Product Showcase & Detail Spill',
        promptRuleEn:
          'DIRECT VIRAL AFFILIATE SHOWCASE: Open at 0s showing & explaining the uploaded product directly, break down real material/cut/features via crisp macro & try-on/demo motion, keep VO concise (5-8 words/beat), with ZERO fictional storytelling or rambling.',
      },
      {
        id: 'direct_detail_and_material_spill',
        labelId: 'Bedah Detail Bahan, Potongan & Keunggulan Produk',
        labelEn: 'Direct Material, Silhouette & Key Feature Breakdown',
        promptRuleEn:
          'MATERIAL & FEATURE BREAKDOWN ARC: Show full uploaded product at 0s, inspect 2-3 concrete visual features (fabric texture, embroidery/buttons/formula, clean fit) in crisp close-ups, and state practical benefits directly.',
      },
      {
        id: 'try_on_wear_test_proof',
        labelId: 'Try-On / Tes Pemakaian Nyata & Uji Gerak',
        labelEn: 'Live Try-On Wear-Test & Movement Demo',
        promptRuleEn:
          'LIVE WEAR-TEST & HANDS-ON PROOF: Creator demonstrates the exact uploaded product worn or applied in fluid real movement (smooth 3-quarter turn, breathable drape flow, tactile usage), explaining comfort directly.',
      },
      {
        id: 'unboxing_first_impression',
        labelId: 'Spill Produk Asli & Tes Tekstur Jarak Dekat',
        labelEn: 'First-Look Product Spill & Macro Texture Inspection',
        promptRuleEn:
          'TACTILE FIRST-LOOK & MACRO INSPECTION: Present the real product immediately to camera, glide over genuine seams, texture, label details, and show how effortless it looks right away.',
      },
      {
        id: 'stress_test_quality_check',
        labelId: 'Uji Ketahanan & Pembuktian Kualitas Asli',
        labelEn: 'Live Quality & Durability Proof Demo',
        promptRuleEn:
          'LIVE QUALITY & PRACTICAL PROOF: Test real product strengths (drape bounce, anti-crease, breathability, smooth application, sturdy finish) directly in frame without hype or storytelling fluff.',
      },
    ],
    closings: [
      {
        id: 'auto',
        labelId: 'Otomatis (Lock Visual Produk Bersih & Padat)',
        labelEn: 'Auto Crisp Product Lock',
        promptRuleEn: 'Finish cleanly on a crisp hero view of the uploaded product with concise direct summary and zero pushy fluff.',
      },
      {
        id: 'clean_full_product_lock',
        labelId: 'Fokus Akhir Produk Utuh & Detail Rapi',
        labelEn: 'Clean Hero Product Finish',
        promptRuleEn: 'Settle on a balanced, clear final frame of the product in natural light.',
      },
    ],
  },

  commercial_affiliate: {
    tropeFieldLabelId: 'Arketipe Sudut Hook Iklan Komersial',
    tropeFieldLabelEn: 'Commercial Hook Archetype',
    closingFieldLabelId: 'Gaya Penutup & Trigger Konversi (CTA)',
    closingFieldLabelEn: 'Conversion Payoff & CTA Style',
    signaturePropDefaultId: 'Produk utama (kemasan, tekstur, & fitur pembeda terkunci 100% konsisten di tiap panel)',
    signaturePropRuleEn:
      'Keep the hero product geometry, material, colorway, and real hands-on demonstration physically accurate and identical in every panel.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST arrest attention with relatable everyday consumer friction or undeniable live product proof in action—hero product/problem in sharp focus with zero filler intro.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Konversi & Trust Tertinggi)', labelEn: 'Auto High-Trust Conversion Arc', promptRuleEn: 'Lead with relatable consumer friction, prove product value visually in action, and close with natural high-trust conversion.' },
      { id: 'pain_to_instant_3s_fix', labelId: 'Masalah Bikin Jengkel → Beres Seketika Saat Produk Dipakai', labelEn: 'Annoying Daily Friction → Instant Visual Fix', promptRuleEn: 'PROBLEM-TO-INSTANT-PROOF UGC ARC: Show relatable everyday frustration in 0-2s, introduce product immediately, and prove effortless resolution in one crisp take.' },
      { id: 'extreme_real_stress_test', labelId: 'Uji Ketahanan / Eksperimen Pembuktian Mutu Secara Langsung', labelEn: 'Live Durability & Performance Stress-Test', promptRuleEn: 'UNDENIABLE STRESS-TEST PROOF ARC: Put the product through a plausible real-world test (heat/ice, spill, weight, rain, wear) showing tangible visual proof.' },
      { id: 'honest_worth_it_spill', labelId: 'Review Jujur Kreator: Alasan Nyata Barang Ini Worth-It Dibeli', labelEn: 'Honest Creator Spill: Why It Is Truly Worth It', promptRuleEn: 'AUTHENTIC CREATOR SPILL ARC: Straight-shooting hands-on review highlighting 2-3 game-changing practical details without fake hype.' },
      { id: 'aspirational_brand_craft_story', labelId: 'Storytelling Kelahiran Produk & Estetika Lifestyle Berkelas', labelEn: 'Aspirational Brand Craft & Lifestyle Story', promptRuleEn: 'CINEMATIC BRAND STORYTELLING ARC: Elevate the product through tactile craftsmanship, origin atmosphere, and emotional lifestyle transformation without hard-selling.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Bukti Hasil + CTA Natural)', labelEn: 'Auto Visual Proof + Clean CTA', promptRuleEn: 'Finish on clear visual satisfaction and a clean, non-pushy call to action.' },
      { id: 'yellow_basket_checkout_trigger', labelId: 'Bukti Hasil Nyata + Trigger Cek Keranjang Kuning Sekarang', labelEn: 'Visible Result + Yellow-Basket Action Trigger', promptRuleEn: 'HIGH-CONVERTING AFFILIATE CTA: Pair undeniable finished result with a natural creator recommendation to check the product link/basket.' },
      { id: 'stark_before_after_proof_hold', labelId: 'Perbandingan Before-vs-After Bersih yang Mengunci Kepercayaan', labelEn: 'Clean Before-vs-After Trust Lock', promptRuleEn: 'BEFORE-AFTER PROOF END-CARD: Hold on the dramatic cleanliness/improvement contrast that removes buyer hesitation.' },
      { id: 'quiet_luxury_hero_endcard', labelId: 'End-Card Produk Studio Premium & Minimalis (Brand TVC)', labelEn: 'Minimalist Quiet-Luxury Brand End-Card', promptRuleEn: 'QUIET LUXURY BRAND LOCK: Settle on a refined, sculptural hero product composition with balanced lighting and minimal typography.' },
    ],
  },

  howto_practical: {
    tropeFieldLabelId: 'Arketipe Hook Tutorial & Proses Praktis',
    tropeFieldLabelEn: 'Tutorial & Process Hook Archetype',
    closingFieldLabelId: 'Gaya Reveal Hasil & Trigger Save/Bookmark',
    closingFieldLabelEn: 'Result Reveal & Bookmark Trigger Style',
    signaturePropDefaultId: 'Alat, bahan, & objek kerja yang konsisten penuh dari langkah awal hingga hasil jadi',
    signaturePropRuleEn:
      'Maintain identical workbench/kitchen surface, hands, tools, and progressive object state from Step 1 to final result.',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST hook viewers immediately with either the gleaming finished result teaser, dramatic dusty/damaged starting state (restoration), or painful common mistake being fixed.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Hasil Akhir Menggoda → Langkah Jelas)', labelEn: 'Auto Outcome-First Clear Steps', promptRuleEn: 'Show the impressive finished result or satisfying hook in Panel 1, followed by crisp zero-filler actionable steps.' },
      { id: 'outcome_first_cheat_sheet', labelId: 'Tunjukkan Hasil Jadi Sempurna di Detik 0 → Bongkar Langkah Cepatnya', labelEn: 'Finished Result Hook → Rapid Step-by-Step', promptRuleEn: 'OUTCOME-FIRST CHEAT-SHEET ARC: Hook viewers with the mouthwatering/flawless finished creation in 0-2s, then break down exact repeatable moves.' },
      { id: 'stop_doing_wrong_pro_hack', labelId: 'Cara Lama yang Ribet vs 1 Teknik Cerdas Anti-Gagal', labelEn: 'Clumsy Common Way vs Effortless Pro Technique', promptRuleEn: 'COMMON MISTAKE VS PRO HACK ARC: Open on the frustrating struggle everyone faces, then reveal the clean 2-second mechanical/kitchen/desk trick.' },
      { id: 'deep_asmr_restoration_flow', labelId: 'Proses ASMR: Dari Paling Kotor/Rusak Menjadi Mengilap Baru', labelEn: 'Hypnotic ASMR Restoration: Damaged to Gleaming', promptRuleEn: 'TACTILE ASMR RESTORATION ARC: Let crisp macro textures (foam, rust removal, wood shavings, brush pigment, tidy alignment) tell the story rhythmically.' },
      { id: 'simple_materials_genius_build', labelId: 'Bahan Sederhana di Rumah Disulap Jadi Alat / Karya Fungsional', labelEn: 'Everyday Household Items to Functional Creation', promptRuleEn: 'ACCESSIBLE DIY INGENUITY ARC: Start with 3-5 familiar household items laid out cleanly and transform them into a surprisingly useful result.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Hasil Akhir Memuaskan — Pemicu Save)', labelEn: 'Auto Satisfying Result (Save Trigger)', promptRuleEn: 'End on a crystal-clear demonstration of the finished result working in action so viewers bookmark/save the video.' },
      { id: 'bookmark_worthy_result_demo', labelId: 'Demonstrasi Hasil Jadi Bekerja Sempurna (Pancing Save/Bookmark)', labelEn: 'Working Result Proof (High Bookmark Rate)', promptRuleEn: 'BOOKMARK-TRIGGER RESULT DEMO: Show the finished dish/knot/repair/gadget actively working or being tested cleanly.' },
      { id: 'before_after_same_angle_reveal', labelId: 'Reveal Before-vs-After dari Sudut Kamera yang Sama Persis', labelEn: 'Matched-Angle Before-vs-After Reveal', promptRuleEn: 'MATCHED-ANGLE TRANSFORMATION REVEAL: Frame the gleaming/organized final state in the exact camera angle of the messy starting state.' },
      { id: 'bonus_pro_secret_tip', labelId: '1 Tips Rahasia Anti-Gagal di Detik Penutup', labelEn: 'Bonus Fail-Proof Pro Tip at Finale', promptRuleEn: 'PRO FINISHING TOUCH: Highlight one subtle expert detail in the final step that guarantees beginner success.' },
    ],
  },

  scenic_ambient: {
    tropeFieldLabelId: 'Arketipe Mood & Perjalanan Atmosfer',
    tropeFieldLabelEn: 'Atmospheric Mood & Visual Journey',
    closingFieldLabelId: 'Gaya Transisi & Loop Ketenangan',
    closingFieldLabelEn: 'Ambient Loop & Horizon Ending Style',
    signaturePropDefaultId: 'Elemen atmosfer alami yang siklis (rintik hujan, kabut bukit, pantulan neon, cahaya senja)',
    signaturePropRuleEn:
      'Maintain one cohesive location, harmonious color temperature, and gentle cyclic motion (mist, rain, water ripples, warm lamp glow, soft wind).',
    panel1GenreHookRuleEn:
      'Panel 1 (0–3s) MUST immediately establish the tranquil atmospheric sanctuary (window rain, mountain mist, warm dusk glow) with soothing light and zero jarring cuts.',
    tropes: [
      { id: 'auto', labelId: 'Otomatis (Visual Healing & Ketenangan Sinematik)', labelEn: 'Auto Serene Healing Visuals', promptRuleEn: 'Compose tranquil, museum-grade atmospheric imagery with zero narrative clutter and soothing light.' },
      { id: 'cozy_rain_lofi_sanctuary', labelId: 'Sudut Hangat Temaram di Tengah Hujan (Lofi Comfort Loop)', labelEn: 'Cozy Rainy Window & Warm Sanctuary', promptRuleEn: 'COZY LOFI SANCTUARY MOOD: Contrast warm interior amber lamp glow and rising mug steam against gentle rain on window glass.' },
      { id: 'golden_blue_hour_nusantara', labelId: 'Kabut Fajar & Keagungan Alam Nusantara yang Menenangkan', labelEn: 'Misty Dawn & Tranquil Archipelago Nature', promptRuleEn: 'MAJESTIC NATURAL SERENITY MOOD: Layered foreground foliage, drifting valley mist, and warm golden/emerald natural light.' },
      { id: 'rainy_neon_urban_poetics', labelId: 'Refleksi Lampu Kota Malam Hujan yang Estetik & Meditatif', labelEn: 'Meditative Rainy Neon City Reflections', promptRuleEn: 'URBAN BLUE-HOUR POETICS MOOD: Shimmering wet asphalt reflections, soft bokeh light trails, and calm nocturnal solitude.' },
    ],
    closings: [
      { id: 'auto', labelId: 'Otomatis (Seamless Infinite Loop)', labelEn: 'Auto Seamless Infinite Loop', promptRuleEn: 'Bridge final frame motion and light seamlessly back to 0.0s for infinite short-form replay.' },
      { id: 'seamless_cyclic_loop', labelId: 'Seamless Loop Tak Terputus Kembali ke Detik 0.0', labelEn: 'Infinite Seamless Loop Bridge', promptRuleEn: 'INFINITE AMBIENT LOOP: Align camera drift and cyclic elements at the end of the clip back to the exact 0.0s composition.' },
      { id: 'lingering_peaceful_panorama', labelId: 'Tahan Panorama Luas yang Menenangkan Pikiran', labelEn: 'Lingering Tranquil Horizon Hold', promptRuleEn: 'SERENE HORIZON HOLD: Settle into a balanced, breathing wide frame that invites viewers to pause and save.' },
    ],
  },
});

const CATEGORY_TO_TAXONOMY_KEY = Object.freeze({
  microdrama: 'microdrama',
  'social-relationship': 'social_relationship',
  'time-travel': 'time_travel',
  'mystery-horror': 'mystery_horror',
  'fantasy-mythology': 'fantasy_scale',
  'miniature-giant': 'fantasy_scale',
  'kids-animation': 'kids_cheerful',
  'comedy-meme': 'comedy_relatable_pet',
  stickman: 'comedy_relatable_pet',
  'relatable-animated': 'comedy_relatable_pet',
  'animal-pet': 'comedy_relatable_pet',
  'pov-experience': 'pov_challenge_journey',
  'challenges-journey': 'pov_challenge_journey',
  'ai-transformation': 'transform_culinary_sensory',
  'food-imagination': 'transform_culinary_sensory',
  'what-if': 'explanatory_science',
  'educational-facts': 'explanatory_science',
  'affiliate-marketing': 'affiliate_direct',
  'product-story': 'commercial_affiliate',
  'satisfying-restoration': 'howto_practical',
  'howto-cooking': 'howto_practical',
  'howto-diy': 'howto_practical',
  'howto-survival': 'howto_practical',
  'howto-repair': 'howto_practical',
  'howto-home-hacks': 'howto_practical',
  'howto-gardening': 'howto_practical',
  'howto-outdoor': 'howto_practical',
  'howto-science': 'howto_practical',
  'howto-art': 'howto_practical',
  'howto-productivity': 'howto_practical',
  'scenic-aesthetic': 'scenic_ambient',
});

/**
 * Hand-Calibrated 31-Category Viral Social Media Default Preset Matrix.
 * Every category opens with the highest-retention combination of duration, camera mode,
 * audio/dialogue format, episode count, idea count (2), universal model + best-engine recommendation.
 */
export const CATEGORY_VIRAL_PRESETS = Object.freeze({
  'time-travel': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'vlog_host',
    dialogLanguage: 'indonesian',
    dialogueMode: 'character_dialogue',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Unggul untuk dialog lip-sync vlogger lintas zaman & suara keramaian pasar kuno native.',
    viralPresetBadgeId: 'Preset Viral: Vlog Lintas Zaman 30d · Dialog Interaktif',
  },
  stickman: {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'none',
    dialogueMode: 'none',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'pika-2-2',
    recommendedVideoModelLabel: 'Pika 2.2 / Veo 3.1',
    recommendedVideoModelReasonId: 'Gerakan animasi 2D ekspresif, komedi fisik & bahasa tubuh langsung terbaca tanpa perlu dialog.',
    viralPresetBadgeId: 'Preset Viral: Stickman Pantomim 15d · Visual & Ekspresi',
  },
  'pov-experience': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'first_person_pov',
    dialogLanguage: 'indonesian',
    dialogueMode: 'auto',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Perspektif mata orang pertama stabil dengan audio ruang & interaksi lawan bicara nyata.',
    viralPresetBadgeId: 'Preset Viral: First-Person POV 15d · Eye-Level Lock',
  },
  'relatable-animated': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'seedance-2-5',
    recommendedVideoModelLabel: 'Seedance 2.5',
    recommendedVideoModelReasonId: 'Konsistensi karakter animasi 3D/2D ekspresif & kontinuitas suara storytime lintas shot.',
    viralPresetBadgeId: 'Preset Viral: Storytime Relatable 15d · VO Curhat',
  },
  microdrama: {
    duration: '60s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'character_dialogue',
    defaultEpisodes: 3,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'kling-3-0',
    recommendedVideoModelLabel: 'Kling 3.0 Omni',
    recommendedVideoModelReasonId: 'Akting mikro-ekspresi drama manusia & multi-speaker lip-sync paling natural untuk microdrama.',
    viralPresetBadgeId: 'Preset Viral: Mini-Seri 3 Ep · 60d · Dialog Antar Karakter',
  },
  'what-if': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'openai-sora-2',
    recommendedVideoModelLabel: 'OpenAI Sora 2',
    recommendedVideoModelReasonId: 'Simulasi fisika dunia, skala planet, dan rantai sebab-akibat 3D paling konsisten.',
    viralPresetBadgeId: 'Preset Viral: Simulasi Sains 30d · Narasi Eksplanatori',
  },
  'ai-transformation': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'none',
    dialogueMode: 'auto',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'kling-3-0',
    recommendedVideoModelLabel: 'Kling 3.0 Omni',
    recommendedVideoModelReasonId: 'Transisi perubahan tekstur & pencahayaan Before-After 4 tahap paling konsisten.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Evolusi 15d · Visual & SFX',
  },
  'miniature-giant': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'none',
    dialogueMode: 'auto',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'openai-sora-2',
    recommendedVideoModelLabel: 'OpenAI Sora 2',
    recommendedVideoModelReasonId: 'Kedalaman optik tilt-shift miniatur & fisika skala raksasa paling meyakinkan.',
    viralPresetBadgeId: 'Preset Viral: Kontras Skala 15d · Macro Foley SFX',
  },
  'fantasy-mythology': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'openai-sora-2',
    recommendedVideoModelLabel: 'OpenAI Sora 2',
    recommendedVideoModelReasonId: 'Cahaya volumetrik epik, kabut atmosferik, dan makhluk mitologi berskala sinema kolosal.',
    viralPresetBadgeId: 'Preset Viral: Sinema Legenda 30d · Narasi Epik',
  },
  'satisfying-restoration': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'none',
    dialogueMode: 'auto',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Detail tekstur makro karat-ke-kilap dengan sintesis suara gesekan & air ASMR presisi.',
    viralPresetBadgeId: 'Preset Viral: Deep Restoration 30d · Pure ASMR',
  },
  'scenic-aesthetic': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'none',
    dialogueMode: 'auto',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'luma-ray3-2',
    recommendedVideoModelLabel: 'Luma Ray 3.2',
    recommendedVideoModelReasonId: 'Pergerakan kamera lambat meditatif & fitur seamless ambient loop terbaik.',
    viralPresetBadgeId: 'Preset Viral: 1-Shot Seamless Loop 15d · Ambient ASMR',
  },
  'kids-animation': {
    duration: '30s',
    platform: 'youtube_shorts',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'seedance-2-5',
    recommendedVideoModelLabel: 'Seedance 2.5',
    recommendedVideoModelReasonId: 'Karakter animasi 3D ramah anak konsisten penuh dengan intonasi ceria hangat.',
    viralPresetBadgeId: 'Preset Viral: Animasi Ceria 30d · Dongeng Ramah Anak',
  },
  'educational-facts': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Visualisasi fakta ilmiah tajam dengan sinkronisasi narasi edukatif jernih.',
    viralPresetBadgeId: 'Preset Viral: Fakta Mencengangkan 30d · Narasi Sains',
  },
  'mystery-horror': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'runway-gen4-5',
    recommendedVideoModelLabel: 'Runway Gen-4.5',
    recommendedVideoModelReasonId: 'Pencahayaan chiaroscuro malam hari, kabut, dan tensi atmosferik neo-noir terbaik.',
    viralPresetBadgeId: 'Preset Viral: Case-File Misteri 30d · Narasi Suspense',
  },
  'animal-pet': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'kling-3-0',
    recommendedVideoModelLabel: 'Kling 3.0 Omni',
    recommendedVideoModelReasonId: 'Gerak bulu, kemiringan kepala, dan ekspresi mata anabul fotorealistik paling hidup.',
    viralPresetBadgeId: 'Preset Viral: POV Anabul 15d · Monolog Lucu',
  },
  'comedy-meme': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'vlog_host',
    dialogLanguage: 'indonesian',
    dialogueMode: 'character_dialogue',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Timing dialog sketsa cepat & ekspresi deadpan/panik spontan ala kamera HP.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Punchline 15d · Dialog Sketsa',
  },
  'social-relationship': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'character_dialogue',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'kling-3-0',
    recommendedVideoModelLabel: 'Kling 3.0 Omni',
    recommendedVideoModelReasonId: 'Bahasa mata humanis & interaksi dua karakter hangat dengan lip-sync natural.',
    viralPresetBadgeId: 'Preset Viral: Drama Relatable 30d · Dialog Dua Arah',
  },
  'challenges-journey': {
    duration: '30s',
    platform: 'tiktok',
    cameraMode: 'vlog_host',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Gaya dokumenter vlog autentik dari Hari ke-1 hingga berhasil.',
    viralPresetBadgeId: 'Preset Viral: Dokumenter Progres 30d · Vlog Narasi',
  },
  'food-imagination': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Uap panas kuliner, desis minyak ASMR, dan tekstur makanan makro sangat menggugah selera.',
    viralPresetBadgeId: 'Preset Viral: Sinema Kuliner 15d · Makro & ASMR',
  },
  'product-story': {
    duration: '30s',
    platform: 'instagram_reels',
    cameraMode: 'cinematic_third_person',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'ad',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'runway-gen4-5',
    recommendedVideoModelLabel: 'Runway Gen-4.5',
    recommendedVideoModelReasonId: 'Pencahayaan studio komersial high-end & presisi siluet produk TVC.',
    viralPresetBadgeId: 'Preset Viral: Brand TVC 30d · 9-Panel Commercial',
  },
  'affiliate-marketing': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'vlog_host',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'ad',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Gaya kreator UGC spill jujur + demo tangan produk berkonversi keranjang kuning tertinggi.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Fast UGC 15d · Trigger Checkout',
  },
  'howto-cooking': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Fisika tangan memasak & audio desis dapur presisi dalam 6 langkah cepat.',
    viralPresetBadgeId: 'Preset Viral: 6-Panel Resep Cepat 15d · ~2.5d/Langkah',
  },
  'howto-diy': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Akurasi perakitan tangan & perkakas meja kerja dalam 6 langkah ringkas.',
    viralPresetBadgeId: 'Preset Viral: 6-Panel DIY Cepat 15d · ~2.5d/Langkah',
  },
  'howto-survival': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Detail teknik survival lapangan & fisika api/air realistis dalam 6 langkah padat.',
    viralPresetBadgeId: 'Preset Viral: 6-Panel Survival 15d · Praktis & Aman',
  },
  'howto-repair': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Progres perbaikan rusak-ke-mulus dengan sudut kamera konsisten dalam 6 langkah.',
    viralPresetBadgeId: 'Preset Viral: 6-Panel Reparasi 15d · Before-After Jelas',
  },
  'howto-home-hacks': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Gerakan trik rumah tangga cepat 4-beat yang memicu tombol Save tinggi.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Quick Hack 15d · Pemicu Save',
  },
  'howto-gardening': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Tekstur tanah, akar stek, dan pertumbuhan daun segar dalam 6 langkah ringkas.',
    viralPresetBadgeId: 'Preset Viral: 6-Panel Berkebun 15d · ~2.5d/Langkah',
  },
  'howto-outdoor': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Kejelasan lilitan simpul tali & pasak kemping dalam 4 langkah fokus.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Skill Outdoor 15d · Fokus Tajam',
  },
  'howto-science': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'openai-sora-2',
    recommendedVideoModelLabel: 'OpenAI Sora 2',
    recommendedVideoModelReasonId: 'Fisika cairan, vorteks, dan pembiasan cahaya eksperimen visual paling akurat.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Eksperimen 15d · Fisika Visual',
  },
  'howto-art': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Progresi sapuan kuas & goresan pensil di atas kertas dalam 4 tahap bersih.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Teknik Gambar 15d · Top-Down',
  },
  'howto-productivity': {
    duration: '15s',
    platform: 'tiktok',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'narration',
    defaultEpisodes: 1,
    storyboardType: 'clip',
    defaultIdeaCount: 2,
    defaultTargetModel: 'universal-neutral',
    recommendedVideoModelId: 'google-veo-3-1',
    recommendedVideoModelLabel: 'Google Veo 3.1',
    recommendedVideoModelReasonId: 'Estetika meja kerja bersih & sistem fokus dalam 4 beat yang memicu Bookmark.',
    viralPresetBadgeId: 'Preset Viral: 4-Panel Workflow 15d · Clean Desk',
  },
});

const DEFAULT_FALLBACK_PRESET = Object.freeze({
  duration: '15s',
  platform: 'tiktok',
  cameraMode: 'auto',
  dialogLanguage: 'indonesian',
  dialogueMode: 'auto',
  defaultEpisodes: 1,
  storyboardType: 'clip',
  defaultIdeaCount: 2,
  defaultTargetModel: 'universal-neutral',
  recommendedVideoModelId: 'google-veo-3-1',
  recommendedVideoModelLabel: 'Google Veo 3.1',
  recommendedVideoModelReasonId: 'Fleksibel untuk visual sinematik pendek & sinkronisasi audio natural.',
  viralPresetBadgeId: 'Preset Viral Medsos Aktif',
});

/**
 * Returns the category-specific conflict/hook taxonomy (`tropes`, `closings`, field labels, and authentic prop rules).
 */
export function getCategoryNarrativeTaxonomy(categoryId = '') {
  const cleanId = String(categoryId || '').trim().toLowerCase();
  const profileKey = CATEGORY_TO_TAXONOMY_KEY[cleanId] || 'comedy_relatable_pet';
  return TAXONOMY_PROFILES[profileKey] || TAXONOMY_PROFILES.microdrama;
}

/**
 * Normalizes a trope/hook archetype ID strictly against the active category's valid options (falling back to `'auto'`).
 */
export function normalizeCategoryTropeId(rawTrope = '', categoryId = '') {
  const clean = String(rawTrope || '').trim();
  if (!clean) return 'auto';
  if (!categoryId) {
    return MICRODRAMA_CANONICAL_TROPES.some((t) => t.id === clean) ? clean : 'auto';
  }
  const taxonomy = getCategoryNarrativeTaxonomy(categoryId);
  return taxonomy.tropes.some((t) => t.id === clean) ? clean : 'auto';
}

/**
 * Normalizes a cliffhanger/closing/CTA ID strictly against the active category's valid options (falling back to `'auto'`).
 */
export function normalizeCategoryClosingId(rawClosing = '', categoryId = '') {
  const clean = String(rawClosing || '').trim();
  if (!clean) return 'auto';
  if (!categoryId) {
    return MICRODRAMA_CANONICAL_CLIFFHANGERS.some((c) => c.id === clean) ? clean : 'auto';
  }
  const taxonomy = getCategoryNarrativeTaxonomy(categoryId);
  return taxonomy.closings.some((c) => c.id === clean) ? clean : 'auto';
}

/**
 * Returns the calibrated social-media viral default parameters for any of the 31 categories.
 */
export function getCategoryViralPreset(categoryId = '') {
  const cleanId = String(categoryId || '').trim().toLowerCase();
  return CATEGORY_VIRAL_PRESETS[cleanId] || DEFAULT_FALLBACK_PRESET;
}

/**
 * Builds a category-isolated viral hook/conflict & closing/CTA directive for ANY of the 31 categories
 * (used in `userPrompt` so Static-First Prompt Caching remains 100% intact).
 */
export function buildCategoryViralArcDirective({
  categoryId = '',
  tropeArchetype = 'auto',
  cliffhangerStyle = 'auto',
  stage = 'ideas',
} = {}) {
  const cleanCat = String(categoryId || '').trim().toLowerCase();
  if (!cleanCat) return '';
  const taxonomy = getCategoryNarrativeTaxonomy(cleanCat);
  const normTrope = normalizeCategoryTropeId(tropeArchetype, cleanCat);
  const normClosing = normalizeCategoryClosingId(cliffhangerStyle, cleanCat);

  const tropeEntry = taxonomy.tropes.find((t) => t.id === normTrope) || taxonomy.tropes[0];
  const closingEntry = taxonomy.closings.find((c) => c.id === normClosing) || taxonomy.closings[0];

  if (normTrope === 'auto' && normClosing === 'auto') {
    const hookClause = taxonomy.panel1GenreHookRuleEn
      ? ` Mandatory 0-3s Panel 1 Genre Hook: ${taxonomy.panel1GenreHookRuleEn}`
      : '';
    return `Category Viral Retention Focus (${cleanCat}): ${tropeEntry.promptRuleEn} ${taxonomy.signaturePropRuleEn}${hookClause}`;
  }

  const isAffiliateDirectCat = cleanCat === 'affiliate-marketing';

  return [
    `=== CATEGORY-SPECIFIC VIRAL ARC & ENDING LOCK (${cleanCat.toUpperCase()}) ===`,
    taxonomy.panel1GenreHookRuleEn
      ? `- MANDATORY 3-SECOND CATEGORY HOOK (PANEL 1 · 0–3s): ${taxonomy.panel1GenreHookRuleEn}`
      : null,
    normTrope === 'auto'
      ? `- VIRAL ARC GUIDANCE (Auto): ${tropeEntry.promptRuleEn}`
      : `- SELECTED VIRAL ARC / HOOK ARCHETYPE (${tropeEntry.labelEn}): ${tropeEntry.promptRuleEn}`,
    `- AUTHENTIC VISUAL ANCHOR PROP RULE: ${taxonomy.signaturePropRuleEn}`,
    !isAffiliateDirectCat && normClosing !== 'auto'
      ? `- ${normTrope === 'auto' ? 'MANDATORY USER-SELECTED' : 'SELECTED'} ${stage === 'ideas' ? 'ENDING / PAYOFF / CLIFFHANGER' : 'FINAL PANEL EXECUTION'} (${closingEntry.labelEn}): ${closingEntry.promptRuleEn}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');
}
