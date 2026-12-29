import { witnessDirection, eventDirection, witnessContinuityAt, isLunarWitness } from './time-travel-witness.mjs';
import { isDrasticTimeTravelEvent, spectaclePanelDetail } from './time-travel-events.mjs';
/**
 * Fixprom Category Experience Engine
 * Adapts creator-facing result language and category-specific AI quality requirements.
 */

const FAMILY_BY_ID = new Map([
  ['affiliate-marketing', 'affiliate'],
  ['product-story', 'product'],
  ['educational-facts', 'education'],
  ['satisfying-restoration', 'restoration'],
  ['scenic-aesthetic', 'scenic'],
  ['kids-animation', 'kids'],
  ['animal-pet', 'animals'],
  ['food-imagination', 'food'],
  ['mystery-horror', 'mystery'],
  ['comedy-meme', 'comedy'],
  ['time-travel', 'time_travel'],
  ['stickman', 'comedy'],
  ['relatable-animated', 'comedy'],
  ['microdrama', 'drama'],
  ['what-if', 'what_if'],
  ['ai-transformation', 'transformation'],
  ['miniature-giant', 'scale_visuals'],
  ['fantasy-mythology', 'fantasy'],
]);

const FAMILY_RULES = {
  affiliate: [
    'AFFILIATE VOICEOVER QUALITY: Write a natural, speakable Indonesian creator script that directly describes only visible or user-supplied product attributes. Keep one clear selling angle, explain a real use or benefit, address one reasonable buyer concern, and finish with a non-coercive CTA.',
    'Never invent price, discount, scarcity, stock, certification, durability tests, medical effects, fabric composition, size availability, or performance claims. If the reference does not establish an attribute, omit it or phrase it as something the buyer should check.',
    'The idea preview must be a voiceover script sequence, not a fictional drama, character plot, or camera-only storyboard. Keep each segment concise and easy to read aloud.',
  ],
  product: [
    'PRODUCT ADVERTISING QUALITY: Keep the product and the buyer decision at the center of the concept. Choose the best-fitting format for the brief: cinematic product commercial, natural UGC-style product demonstration, direct-selling ad, or product-centered storytelling advertisement. Do not drift into an unrelated fictional plot.',
    'STRICT PRODUCT FACTUALITY: Use only product details explicitly supplied by the user or directly observable in the reference image. A photo can support visible colour, shape, pattern, packaging, and construction details; it cannot prove fabric composition, softness, comfort, durability, performance, certification, or fit. Never invent a founder story, product origin, design process, launch event, customer review, personal-use testimonial, price, discount, stock scarcity, or guarantee.',
    'NATURAL SPOKEN COPY: When audio is enabled, write a natural, complete, easy-to-say Indonesian voiceover for real buyers. The spoken line must add useful context, a relevant reason to consider the product, or an honest buying cue; it must not merely narrate the camera action (for example, avoid repetitive lines such as "sekarang kita lihat", "perhatikan", or "kamera menyorot"). Avoid stiff translated phrases, melodramatic poetry, generic greetings, filler, and exaggerated slang.',
    'CONVERSION-LED SEQUENCE: Build a clear buyer journey: immediate buyer-relevant hook, relatable need or hesitation, product reveal, distinct observable features, a plausible try-on/use demonstration, an honest response to a buyer question, a real-life styling/use context, a clear overall view, and a helpful non-coercive CTA. Every beat must add a different reason to keep watching; do not repeat close-ups.',
    'NO FALSE PROOF: Never stage a fictional launch, backstage, origin, or testimonial as if it really happened. A creative scenario may be used only as an obviously illustrative ad scene, while all claims about the product remain grounded. When a specification is unknown, invite viewers to check the product details instead of guessing.',
  ],
  education: [
    'EDUCATIONAL FACT QUALITY: Teach one clearly defined question or learning outcome. Separate established facts from hypothesis, analogy, and speculation; never present an imagined What-If as real science.',
    'Do not fabricate statistics, quotes, study names, dates, laws, or sources. Use precise claims only when they are supported by reliable knowledge or supplied research; otherwise use cautious wording and avoid unnecessary numbers.',
    'Make the explanation understandable to a general Indonesian audience: explain unfamiliar terms in plain language, preserve cause-and-effect, and end with a useful takeaway rather than an empty dramatic twist.',
  ],
  howto: [
    'HOW-TO QUALITY: Deliver a practical, executable sequence with a visible starting condition, required tools/materials when relevant, logically ordered actions, a check for the result, and a clear finish.',
    'Never invent a safety guarantee. Identify material hazards and protective measures when relevant. For electrical, structural, chemical, fire, food-safety, or other high-risk activities, avoid unsafe improvisation and state when qualified help is needed.',
    'Do not add fictional character drama to a practical tutorial. Each step must change the work in a visible and plausible way; avoid repeating the same step with different wording.',
  ],
  restoration: [
    'RESTORATION / SATISFYING PROCESS QUALITY: Show a believable before-to-after transformation with continuous object identity, material, damage state, tools, and progress across every beat.',
    'Do not make dirt, damage, missing parts, or finished surfaces change randomly between shots. Do not imply a restoration technique is safe for every material; avoid unsupported chemical or mechanical claims.',
    'Make each beat reveal a distinct physical stage or satisfying detail, not repeated close-ups without progress.',
  ],
  scenic: [
    'SCENIC / ATMOSPHERIC CONTENT QUALITY: Prioritize a coherent place, mood, time, weather, light, and visual progression. The sequence may be contemplative, but every shot must add a distinct visual discovery or smooth transition.',
    'Do not invent factual claims about a real destination or imply access, safety, opening hours, or local customs without support. Avoid forcing unrelated characters, conflict, or dialogue into a scenic concept.',
  ],
  kids: [
    'CHILDREN’S CONTENT QUALITY: Keep the concept warm, age-appropriate, emotionally safe, and easy for children to follow. Use simple language, clear actions, positive modeling, and a gentle learning or emotional payoff.',
    'No frightening peril, humiliation, dangerous imitation, unsafe challenges, or adult themes. Any lesson must emerge naturally from the action and must not shame a child or character.',
  ],
  animals: [
    'ANIMAL / PET CONTENT QUALITY: Treat animal behavior, body language, needs, and handling respectfully. Keep interactions plausible for the species and avoid unsafe feeding, restraint, stunts, or human behaviors that could endanger an animal.',
    'If an animal speaks or acts like a human, make the anthropomorphic element clearly playful fiction rather than a claim about real animal behavior.',
  ],
  food: [
    'FOOD CONTENT QUALITY: Choose a clear mode—real food exploration, recipe-adjacent showcase, or explicitly imaginative/fantasy food—and do not mix factual preparation claims with impossible fantasy mechanics.',
    'Show appetizing, physically coherent textures and food continuity. Do not invent health benefits, nutrition claims, ingredients, allergy safety, or cooking times as facts. For real preparation, keep food handling and heat safety sensible.',
  ],
  mystery: [
    'MYSTERY / HORROR QUALITY: Build suspense through understandable clues, atmosphere, character decisions, and a reveal that is foreshadowed. The audience should be able to understand what changed and why.',
    'Avoid random supernatural explanations that contradict the premise, gratuitous gore, or a twist that depends on information the story never planted. Keep ambiguity deliberate rather than confusing.',
  ],
  comedy: [
    'COMEDY QUALITY: Make the comic situation immediately understandable, build through clear escalation or contrast, and deliver a readable punchline, reversal, or visual payoff.',
    'Do not rely on humiliation of vulnerable people, stereotypes, or an unexplained random event as the only joke. The joke must be clear even when viewed without sound if the chosen category is silent.',
  ],
  relationships: [
    'RELATIONSHIP STORY QUALITY: Give each person a believable motive and emotional point of view. Make the disagreement, boundary, misunderstanding, or decision legible without reducing a character to a cartoon villain.',
    'Resolve or intentionally leave open the central emotional question; do not introduce a sudden secret or status reveal solely to force a twist.',
  ],
  challenge: [
    'CHALLENGE / JOURNEY QUALITY: State the challenge, starting point, rules, progress markers, realistic time scale, obstacle, and result. Keep the participant’s progress measurable and causally believable.',
    'Never promise guaranteed results or promote dangerous, deceptive, or extreme challenges. A motivating ending should be honest about effort and limitations.',
  ],
  time_travel: [
    'TIME-TRAVEL / HISTORICAL POV QUALITY: Keep the chosen era, place, clothing, tools, architecture, transport, and social behavior internally consistent. Make the time shift immediately legible and avoid obvious anachronisms.',
    'When depicting real history, distinguish established context from fictionalized interaction; do not invent quotations or claim fictional characters are historical figures. Keep the selected camera perspective consistent.',
    'HISTORICAL SCENE CONTINUITY: Keep the order of real events correct. The fictional visitor may react to the event but must not change its outcome.',
    'MOON ENVIRONMENT RULE: For scenes on the Moon, never explain movement with wind, breeze, or air; the Moon has no wind. A planted Apollo-era flag should be described with its support rod and natural fabric folds, not as freely fluttering in a breeze. Keep the astronauts’ actions, suits, tools, and mission sequence physically plausible.',
  ],
  immersive: [
    'POV / IMMERSIVE EXPERIENCE QUALITY: Keep the viewer’s point of view physically consistent. Show what the viewer can plausibly see, touch, or hear; avoid switching to an external camera angle unless the selected format explicitly allows it.',
    'The experience must have a clear sensory objective, meaningful interaction, and a payoff that follows from the viewer’s actions.',
  ],
  drama: [
    'DRAMA / MICRODRAMA QUALITY: Keep the premise, character motivations, conflict, evidence or turning point, and ending causally connected. Every major reveal must be prepared by an earlier clue or believable behavior.',
    'Avoid arbitrary levitating objects, unexplained identity reveals, sudden investors or powerful relatives, and abrupt genre changes unless the premise clearly establishes them. Characters need agency and understandable reasons for their actions.',
  ],
  what_if: [
    'WHAT-IF EXPLANATORY QUALITY: Preserve one clearly stated hypothetical change and explain its immediate and first-order consequences only. Every beat must have a direct causal relationship to the original question; do not add distant global impacts, unrelated spectacle, or a second premise.',
    'FACT / ASSUMPTION / SPECULATION SEPARATION: Distinguish established real-world facts from the changed scenario rule and from uncertain or imaginative outcomes. Mark hypothetical outcomes clearly and never present them as proven science or support them with fabricated numbers or research.',
    'EXPLANATORY STRUCTURE: Use a clear question, baseline condition, single changed rule, immediate effect, next direct consequence, mechanism or limitation, uncertainty boundary, and concise answer. Do not require a dramatic twist or cinematic character arc.',
  ],
  transformation: [
    'AI TRANSFORMATION QUALITY: Make the before-state, transformation mechanism, after-state, and visual continuity clear. Preserve the identity of the subject while changing only the attributes requested or logically implied.',
    'Avoid arbitrary changes to faces, key objects, scene geography, or material behavior between beats.',
  ],
  scale_visuals: [
    'MINIATURE / GIANT-SCALE QUALITY: Establish a clear scale reference early and preserve scale relationships consistently. Make physical interactions and camera movement communicate size without confusing the viewer.',
    'Keep the scale premise internally consistent across all beats; do not randomly change character or object size.',
  ],
  fantasy: [
    'FANTASY / MYTHOLOGY QUALITY: Establish a small set of understandable world rules, preserve them throughout the idea, and ground the spectacle in a clear character goal or visual discovery.',
    'For folklore or cultural references, treat names and motifs respectfully; do not present invented lore as documented tradition. The ending must follow the world rules established earlier.',
  ],
  generic: [
    'GENERAL CONTENT QUALITY: Keep the concept faithful to the selected category and user brief. Use a clear opening, a coherent progression, one central payoff, and natural Bahasa Indonesia understandable to a first-time creator.',
    'Avoid filler, unnecessary jargon, unsupported claims, sudden genre changes, and visual events that contradict earlier beats.',
  ],
};

const PRESENTATION = {
  affiliate: {
    nounId: 'Naskah Promosi Affiliate', nounEn: 'Affiliate Promotion Scripts',
    hookId: 'Kalimat Pembuka Promosi', hookEn: 'Opening Sales Line',
    summaryId: 'Naskah yang Bisa Dibacakan', summaryEn: 'Ready-to-Read Voiceover',
    sequenceId: 'Urutan Narasi Produk', sequenceEn: 'Product Voiceover Sequence',
    detailsId: 'Lihat rincian naskah', detailsEn: 'View script details',
    actionId: 'Susun Video Affiliate', actionEn: 'Build Affiliate Video',
    introId: 'Setiap naskah berfokus pada produk dan manfaat yang bisa dijelaskan secara jujur.',
    introEn: 'Each script focuses on the product and benefits that can be described honestly.',
  },
  product: {
    nounId: 'Ide Iklan Produk', nounEn: 'Product Ad Ideas',
    hookId: 'Hook untuk Calon Pembeli', hookEn: 'Buyer-Focused Opening Hook',
    summaryId: 'Sudut Iklan & Pesan Utama', summaryEn: 'Ad Angle & Main Message',
    sequenceId: 'Urutan Adegan & Narasi Produk', sequenceEn: 'Product Scenes & Voiceover',
    detailsId: 'Lihat rincian iklan', detailsEn: 'View ad details',
    actionId: 'Susun Video Iklan Produk', actionEn: 'Build Product Ad Video',
    introId: 'Setiap ide menempatkan produk sebagai fokus, memisahkan arahan visual dari VO natural, dan memakai klaim yang benar-benar didukung informasi produk.',
    introEn: 'Each idea keeps the product central, separates visual direction from natural voiceover, and uses only product claims supported by the available information.',
  },
  education: {
    nounId: 'Ide Edukasi', nounEn: 'Educational Ideas',
    hookId: 'Pertanyaan Pembuka', hookEn: 'Opening Question',
    summaryId: 'Inti Pengetahuan', summaryEn: 'Key Learning',
    sequenceId: 'Urutan Penjelasan', sequenceEn: 'Explanation Sequence',
    detailsId: 'Lihat rincian materi', detailsEn: 'View learning details',
    actionId: 'Buat Video Edukasi', actionEn: 'Build Educational Video',
    introId: 'Ide menekankan penjelasan yang mudah dipahami dan informasi yang bertanggung jawab.',
    introEn: 'Ideas prioritize clear explanations and responsible information.',
  },
  howto: {
    nounId: 'Ide Tutorial & Praktik', nounEn: 'Tutorial & Practical Ideas',
    hookId: 'Masalah atau Hasil yang Ditunjukkan', hookEn: 'Problem or Result Preview',
    summaryId: 'Tujuan dan Manfaat', summaryEn: 'Goal and Benefit',
    sequenceId: 'Langkah-Langkah Praktik', sequenceEn: 'Practical Steps',
    detailsId: 'Lihat langkah lengkap', detailsEn: 'View all steps',
    actionId: 'Susun Video Tutorial', actionEn: 'Build Tutorial Video',
    introId: 'Ide disusun sebagai langkah praktis yang runtut dan mudah diikuti.',
    introEn: 'Ideas are structured as practical, easy-to-follow steps.',
  },
  restoration: {
    nounId: 'Ide Transformasi & Restorasi', nounEn: 'Restoration & Transformation Ideas',
    hookId: 'Tampilan Sebelum dan Sesudah', hookEn: 'Before-and-After Opening',
    summaryId: 'Proses Perubahan', summaryEn: 'Transformation Process',
    sequenceId: 'Tahapan Proses', sequenceEn: 'Process Stages',
    detailsId: 'Lihat tahapan proses', detailsEn: 'View process stages',
    actionId: 'Susun Video Proses', actionEn: 'Build Process Video',
    introId: 'Setiap adegan memperlihatkan perubahan yang berurutan dan masuk akal.',
    introEn: 'Each scene shows a logical progression of change.',
  },
  scenic: {
    nounId: 'Konsep Video Visual', nounEn: 'Visual Video Concepts',
    hookId: 'Momen Pembuka', hookEn: 'Opening Moment',
    summaryId: 'Suasana dan Konsep', summaryEn: 'Mood and Concept',
    sequenceId: 'Urutan Visual', sequenceEn: 'Visual Sequence',
    detailsId: 'Lihat rincian visual', detailsEn: 'View visual details',
    actionId: 'Susun Video Visual', actionEn: 'Build Visual Video',
    introId: 'Ide berfokus pada suasana, tempat, dan perkembangan visual yang menarik.',
    introEn: 'Ideas focus on atmosphere, location, and visual progression.',
  },
  kids: {
    nounId: 'Ide Animasi Anak', nounEn: 'Kids Animation Ideas',
    hookId: 'Adegan Pembuka', hookEn: 'Opening Scene',
    summaryId: 'Cerita dan Pesan Positif', summaryEn: 'Story and Positive Message',
    sequenceId: 'Urutan Adegan', sequenceEn: 'Scene Sequence',
    detailsId: 'Lihat cerita lengkap', detailsEn: 'View full story',
    actionId: 'Susun Adegan Animasi', actionEn: 'Build Animation Scenes',
    introId: 'Ide dirancang agar mudah diikuti, hangat, dan sesuai untuk anak-anak.',
    introEn: 'Ideas are designed to be easy to follow, warm, and child-appropriate.',
  },
  animals: {
    nounId: 'Ide Konten Hewan', nounEn: 'Animal Content Ideas',
    hookId: 'Momen Pembuka', hookEn: 'Opening Moment',
    summaryId: 'Konsep Konten Hewan', summaryEn: 'Animal Content Concept',
    sequenceId: 'Urutan Momen', sequenceEn: 'Moment Sequence',
    detailsId: 'Lihat rincian adegan', detailsEn: 'View scene details',
    actionId: 'Susun Video Hewan', actionEn: 'Build Animal Video',
    introId: 'Ide memperhatikan perilaku dan interaksi hewan secara wajar dan aman.',
    introEn: 'Ideas respect natural and safe animal behavior and interaction.',
  },
  food: {
    nounId: 'Ide Konten Kuliner', nounEn: 'Food Content Ideas',
    hookId: 'Momen Kuliner Pembuka', hookEn: 'Opening Food Moment',
    summaryId: 'Konsep Kuliner', summaryEn: 'Food Concept',
    sequenceId: 'Urutan Visual Kuliner', sequenceEn: 'Food Visual Sequence',
    detailsId: 'Lihat rincian konsep', detailsEn: 'View concept details',
    actionId: 'Susun Video Kuliner', actionEn: 'Build Food Video',
    introId: 'Ide disesuaikan dengan konsep kuliner nyata atau imajinatif yang dipilih.',
    introEn: 'Ideas match the selected real-world or imaginative food concept.',
  },
  mystery: {
    nounId: 'Ide Misteri & Horor', nounEn: 'Mystery & Horror Ideas',
    hookId: 'Petunjuk atau Kejadian Pembuka', hookEn: 'Opening Clue or Event',
    summaryId: 'Gambaran Cerita', summaryEn: 'Story Overview',
    sequenceId: 'Urutan Ketegangan', sequenceEn: 'Suspense Sequence',
    detailsId: 'Lihat rincian cerita', detailsEn: 'View story details',
    actionId: 'Susun Adegan Cerita', actionEn: 'Build Story Scenes',
    introId: 'Ide membangun ketegangan melalui petunjuk dan kejadian yang saling berkaitan.',
    introEn: 'Ideas build suspense through connected clues and events.',
  },
  comedy: {
    nounId: 'Ide Komedi & Hiburan', nounEn: 'Comedy & Entertainment Ideas',
    hookId: 'Momen Lucu Pembuka', hookEn: 'Opening Comic Moment',
    summaryId: 'Gambaran Ide', summaryEn: 'Idea Overview',
    sequenceId: 'Urutan Lelucon dan Aksi', sequenceEn: 'Joke and Action Sequence',
    detailsId: 'Lihat rincian adegan', detailsEn: 'View scene details',
    actionId: 'Susun Adegan Komedi', actionEn: 'Build Comedy Scenes',
    introId: 'Ide menonjolkan situasi yang mudah dipahami dan akhir yang menghibur.',
    introEn: 'Ideas emphasize an understandable setup and entertaining payoff.',
  },
  relationships: {
    nounId: 'Ide Cerita Hubungan', nounEn: 'Relationship Story Ideas',
    hookId: 'Situasi Pembuka', hookEn: 'Opening Situation',
    summaryId: 'Gambaran Cerita', summaryEn: 'Story Overview',
    sequenceId: 'Urutan Peristiwa', sequenceEn: 'Event Sequence',
    detailsId: 'Lihat rincian cerita', detailsEn: 'View story details',
    actionId: 'Susun Adegan Cerita', actionEn: 'Build Story Scenes',
    introId: 'Ide menampilkan hubungan, keputusan, dan sudut pandang karakter secara masuk akal.',
    introEn: 'Ideas present relationships, choices, and character perspectives plausibly.',
  },
  challenge: {
    nounId: 'Ide Tantangan & Perjalanan', nounEn: 'Challenge & Journey Ideas',
    hookId: 'Target atau Hasil Pembuka', hookEn: 'Opening Goal or Result',
    summaryId: 'Tujuan Tantangan', summaryEn: 'Challenge Goal',
    sequenceId: 'Tahapan Perjalanan', sequenceEn: 'Journey Stages',
    detailsId: 'Lihat tahapan lengkap', detailsEn: 'View all stages',
    actionId: 'Susun Video Tantangan', actionEn: 'Build Challenge Video',
    introId: 'Ide memperlihatkan target, proses, hambatan, dan hasil secara realistis.',
    introEn: 'Ideas show the goal, process, obstacles, and result realistically.',
  },
  time_travel: {
    nounId: 'Ide Perjalanan Waktu', nounEn: 'Time-Travel Ideas',
    hookId: 'Momen Perpindahan Waktu', hookEn: 'Time-Shift Opening',
    summaryId: 'Gambaran Pengalaman', summaryEn: 'Experience Overview',
    sequenceId: 'Urutan Perjalanan', sequenceEn: 'Journey Sequence',
    detailsId: 'Lihat rincian perjalanan', detailsEn: 'View journey details',
    actionId: 'Susun Adegan Perjalanan', actionEn: 'Build Journey Scenes',
    introId: 'Ide menjaga kesesuaian era, lokasi, dan sudut pandang perjalanan.',
    introEn: 'Ideas preserve era, location, and point-of-view consistency.',
  },
  immersive: {
    nounId: 'Ide Pengalaman POV', nounEn: 'POV Experience Ideas',
    hookId: 'Pengalaman Pembuka', hookEn: 'Opening Experience',
    summaryId: 'Gambaran Pengalaman', summaryEn: 'Experience Overview',
    sequenceId: 'Urutan Pengalaman', sequenceEn: 'Experience Sequence',
    detailsId: 'Lihat rincian pengalaman', detailsEn: 'View experience details',
    actionId: 'Susun Adegan POV', actionEn: 'Build POV Scenes',
    introId: 'Ide menjaga sudut pandang penonton tetap konsisten dan mudah diikuti.',
    introEn: 'Ideas keep the viewer’s perspective consistent and easy to follow.',
  },
  drama: {
    nounId: 'Ide Cerita Drama', nounEn: 'Drama Story Ideas',
    hookId: 'Adegan Pembuka', hookEn: 'Opening Scene',
    summaryId: 'Ringkasan Cerita', summaryEn: 'Story Summary',
    sequenceId: 'Urutan Adegan', sequenceEn: 'Scene Sequence',
    detailsId: 'Lihat rincian cerita', detailsEn: 'View story details',
    actionId: 'Susun Adegan Video', actionEn: 'Build Video Scenes',
    introId: 'Ide menekankan alur yang logis, karakter yang konsisten, dan kejutan yang masuk akal.',
    introEn: 'Ideas prioritize logical plots, consistent characters, and earned twists.',
  },
  what_if: {
    nounId: 'Ide Bagaimana Jika', nounEn: 'What-If Ideas',
    hookId: 'Kejadian Pembuka', hookEn: 'Opening Event',
    summaryId: 'Gambaran Skenario', summaryEn: 'Scenario Overview',
    sequenceId: 'Urutan Perubahan', sequenceEn: 'Consequence Sequence',
    detailsId: 'Lihat rincian skenario', detailsEn: 'View scenario details',
    actionId: 'Susun Adegan Skenario', actionEn: 'Build Scenario Scenes',
    introId: 'Ide mengeksplorasi satu perubahan dan dampaknya secara konsisten.',
    introEn: 'Ideas explore one changed premise and its consequences consistently.',
  },
  transformation: {
    nounId: 'Ide Transformasi Visual', nounEn: 'Visual Transformation Ideas',
    hookId: 'Tampilan Awal dan Hasil', hookEn: 'Before and After',
    summaryId: 'Konsep Transformasi', summaryEn: 'Transformation Concept',
    sequenceId: 'Tahapan Transformasi', sequenceEn: 'Transformation Stages',
    detailsId: 'Lihat rincian transformasi', detailsEn: 'View transformation details',
    actionId: 'Susun Video Transformasi', actionEn: 'Build Transformation Video',
    introId: 'Ide menekankan perubahan visual dengan identitas objek yang tetap konsisten.',
    introEn: 'Ideas emphasize visual change while preserving subject identity.',
  },
  scale_visuals: {
    nounId: 'Ide Dunia Miniatur & Raksasa', nounEn: 'Miniature & Giant-Scale Ideas',
    hookId: 'Perbedaan Skala Pembuka', hookEn: 'Opening Scale Reveal',
    summaryId: 'Konsep Visual', summaryEn: 'Visual Concept',
    sequenceId: 'Urutan Adegan Skala', sequenceEn: 'Scale Scene Sequence',
    detailsId: 'Lihat rincian adegan', detailsEn: 'View scene details',
    actionId: 'Susun Adegan Visual', actionEn: 'Build Visual Scenes',
    introId: 'Ide menjaga perbandingan ukuran dan hubungan objek tetap konsisten.',
    introEn: 'Ideas preserve scale relationships and object proportions consistently.',
  },
  fantasy: {
    nounId: 'Ide Fantasi & Mitologi', nounEn: 'Fantasy & Mythology Ideas',
    hookId: 'Keajaiban Pembuka', hookEn: 'Opening Wonder',
    summaryId: 'Gambaran Dunia Cerita', summaryEn: 'Story World Overview',
    sequenceId: 'Urutan Petualangan', sequenceEn: 'Adventure Sequence',
    detailsId: 'Lihat rincian dunia cerita', detailsEn: 'View story-world details',
    actionId: 'Susun Adegan Fantasi', actionEn: 'Build Fantasy Scenes',
    introId: 'Ide menjaga aturan dunia fantasi dan budaya yang menjadi inspirasinya.',
    introEn: 'Ideas preserve fantasy-world rules and the cultures that inspire them.',
  },
  generic: {
    nounId: 'Ide Konten', nounEn: 'Content Ideas',
    hookId: 'Pembuka Utama', hookEn: 'Opening',
    summaryId: 'Ringkasan Ide', summaryEn: 'Idea Summary',
    sequenceId: 'Urutan Adegan', sequenceEn: 'Scene Sequence',
    detailsId: 'Lihat rincian ide', detailsEn: 'View details',
    actionId: 'Susun Adegan Video', actionEn: 'Build Video Scenes',
    introId: 'Ide disusun mengikuti kategori dan pilihan yang Anda tentukan.',
    introEn: 'Ideas follow your selected category and settings.',
  },
};

function resolveFamily(id) {
  const key = String(id || '').trim().toLowerCase();
  if (FAMILY_BY_ID.has(key)) return FAMILY_BY_ID.get(key);
  if (key.startsWith('affiliate-')) return 'affiliate';
  if (key.startsWith('product-')) return 'product';
  if (key.startsWith('howto-') || /^(cooking|diy|survival|repair|home-|garden-|outdoor-|science-|art-|productivity-)/.test(key)) return 'howto';
  if (key.startsWith('edu-')) return 'education';
  if (key.startsWith('satisfying-')) return 'restoration';
  if (key.startsWith('scenic-')) return 'scenic';
  if (key.startsWith('kids-')) return 'kids';
  if (key.startsWith('animal-')) return 'animals';
  if (key.startsWith('food-')) return 'food';
  if (key.startsWith('mystery-')) return 'mystery';
  if (key === 'stickman-comedy') return 'comedy';
  if (key === 'stickman-life-lesson') return 'relationships';
  if (key === 'stickman-action' || key === 'stickman-gaming') return 'challenge';
  if (key === 'stickman-daily-relatable') return 'comedy';
  if (key === 'stickman-vs-creator') return 'transformation';
  if (key.startsWith('comedy-') || key.startsWith('relatable-')) return 'comedy';
  if (key.startsWith('social-')) return 'relationships';
  if (key.startsWith('challenge-')) return 'challenge';
  if (key.startsWith('time-travel-')) return 'time_travel';
  if (key.startsWith('pov-')) return 'immersive';
  if (key.startsWith('microdrama-')) return 'drama';
  if (key.startsWith('what-if-')) return 'what_if';
  if (key.startsWith('ai-transform-')) return 'transformation';
  if (key.startsWith('miniature-') || key.startsWith('giant-') || key.startsWith('scale-')) return 'scale_visuals';
  if (key.startsWith('fantasy-')) return 'fantasy';
  return 'generic';
}

export function resolveIdeaCategoryFamily(categoryId = '') {
  return resolveFamily(categoryId);
}

export function resolveCategoryDialogueLanguage(categoryId = '', language = 'indonesian') {
  return resolveFamily(categoryId) === 'time_travel' && language !== 'none' ? 'indonesian' : language;
}

const TRAVEL_DRASTIC_DIALOGUE_OVERRIDE = [
  'DRASTIC EVENT EMOTIONAL DIRECTIVE (takes precedence over calm observation or neutral narration for this selected event):',
  'The host witnesses the defining event and its developing effects from a physically plausible position. Every spoken line must sound like someone living through it: panic, fear, anxiety, shock, breathless urgency, trembling or stammering. Keep the same duration-scaled spoken panels and word limits from the shared timeline; use the available slots to convey what is happening, with pauses for urgent reactions.',
  'Use natural conversational Bahasa Indonesia, short and physical. Name the era/year first, then explain the concrete danger and observable consequences in everyday words rather than a historical lecture. Vary each line with what is visibly happening in that exact panel. Avoid repeating stock panic clichés and avoid calm documentary narration.',
  'Examples of tone only (do not copy them): "Awas, masih runtuh!", "Airnya naik lagi!", "Kita harus naik sekarang!", "Jangan dekat-dekat situ!"',
  'Voice tags must sound shaken and urgent, for example: panicked, breathless; fearful, trembling; anxious, hushed; urgent, cracking. Vary tone across consecutive spoken panels.',
].join('\n');

export function buildTimeTravelVlogDirective(categoryId = '', stage = 'ideas', cameraMode = 'auto', count = 9, context = {}) {
  if (resolveFamily(categoryId) !== 'time_travel') return '';
  const drastic = isDrasticTimeTravelEvent(context);
  const lunar = isLunarWitness({ locationId: context.locationId || context.customLocation?.id, brief: context.userBrief, environment: context.customLocation?.englishSettingAnchor });
  const event = lunar ? eventDirection('world_apollo11_1969') : '';
  const phases = stage === 'story'
    ? Array.from({ length: count }, (_, idx) => {
        const state = witnessContinuityAt(idx + 1, count, { drastic, lunar });
        const eventFocus = drastic ? spectaclePanelDetail(context, idx+1, count) : '';
        return 'Panel ' + (idx + 1) + ' (' + state.phase + '): opening still: ' + state.still + (eventFocus ? ' Event-specific focus: ' + eventFocus : '') + ' Video: ' + state.motion;
      }).join('\n')
    : '';
  const witness = [witnessDirection(cameraMode, count, { drastic, lunar }), event,
    phases && 'SHOT STATE PLAN — adapt to the selected event and preserve the exact sequential state across outputs. For every scene return eventState with phase from the plan, start and end as concrete short English descriptions of the physical focal event at the beginning and end. Copy the previous end VERBATIM into the following start. Do not rewind to any earlier state; the defining change must be visibly different at its end. For a peaceful walking vlog, the state can include the host reaching the next physical point of interest and the sight becoming visible. This is physical state, not merely a camera angle or facial expression.\n' + phases].filter(Boolean).join('\n');
  if (cameraMode === 'cinematic_third_person') return witness;
  return [
    'TIME TRAVEL VLOG WORKFLOW (primary creative reference for Vlog and interactive POV only; never applies to cinematic third-person):',
    witness,
    drastic
      ? 'Build one causal chain from the visible onset through the defining change and its consequences. Let people, animal behavior, failing structures or physical clues show how the danger is still unfolding around the host. Never invent a second human against the preset. Keep the user brief and era. In auto mode use vlog_host for mixed coverage.'
      : 'Build one causal encounter across a connected exploration route around the requested place and event; use different nearby era-specific activities, landmarks or natural details to lead the viewer to the defining discovery. Never invent a second human against the preset. Keep the user brief and era. In auto mode use vlog_host for mixed coverage.',
    drastic
      ? 'Move only in response to a visible stimulus. Maintain the same geography across cuts. Never block the most legible ongoing hazard with the host face.'
      : 'Walk and talk like a professional travel vlogger wherever physically plausible; make purposeful stops, turns and discoveries in a connected route. Never block the iconic moment with the host face.',
    drastic
      ? 'Keep the host’s facial identity consistent from frame to frame. Wardrobe is never copied from a modern reference photo: dress the host in clothing suited to this era and to what the event is doing right now (soaked, windblown, dusty, ashen, sooty, mud-stained, torn at the hem or sleeve where plausible). Keep garment construction and colors continuous while these effects accumulate naturally. When a reference photo is present, take facial identity only from it; do not copy a stock host or invent hidden features.'
      : 'Keep the host’s facial identity consistent from frame to frame. Wardrobe follows the era and scene conditions, not the modern outfit in a reference photo: when a photo is present, take facial identity and visible facial features only, then dress the host naturally for the period and weather or event exposure. Do not copy a stock host or invent hidden features.',
    stage === 'story'
      ? 'FIRST-FRAME HANDOFF: Describe the exact starting pose, gaze, camera position and key prop placement in the English scene fields, then show the motion motivated from that state. The image defines the video’s first frame; do not reset the pose or move a prop between image and video. Use the canonical scene fields to separate action/context, image setup and video motion; do not output a new format. Keep the exact Indonesian utterance in its speech field for the video prompt. Only visibly lip-sync the person actually speaking; never lip-sync an off-camera host or a narration track onto a visible listener. Budget time for action and breaths before writing the line, and leave non-speaking scenes silent.'
      : 'Outline concrete visual beats rather than five fixed scenes or a series of disconnected comments to camera. Let the host’s next action follow what a local just said or what the host just discovered.',
  ].join('\n');
}

export function buildTimeTravelDialogueDirective(categoryId = '', stage = 'ideas', context = {}) {
  if (resolveFamily(categoryId) !== 'time_travel') return '';
  const drastic = isDrasticTimeTravelEvent(context);
  return [
    'TIME TRAVEL DIALOGUE CONTINUITY (takes precedence over generic per-scene speech guidance; honor the selected audio mode):',
    'TIME TRAVEL SPEECH LANGUAGE: When speech is enabled, all audible dialogue, narration and voiceover must be natural Bahasa Indonesia. Never translate the actual utterance into English or code-switch, while keeping technical camera and acting directions in English where the schema requires it. When speech is disabled, do not add any.',
    'OPENING ORIENTATION LINE (Panel 1): When speech is enabled, Panel 1 MUST open with a brief, natural Bahasa Indonesia line right after stepping out of the time-travel portal that immediately tells viewers WHAT YEAR or WHAT ERA the host is in and WHERE they just landed (for example: "Pajajaran, sekitar tahun 1500. Lihat pasarnya!", "Ini zaman dinosaurus!", or "Titanic, tahun 1912!"), sized to Panel 1\'s time slot so viewers immediately grasp the arrival and time period. Keep it spontaneous and natural, never stiff exposition. Do not skip the era/year; if both place and era cannot fit, say the era first and finish the location in the next audible panel. If the slot is short, use a compact orientation and immediate visible clue (e.g. "Bulan, 1969... itu Eagle!"); do not spend the whole hook repeating a formal introduction.',
    'PLAIN EVERYDAY INDONESIAN (NO SCIENTIFIC JARGON): In ALL spoken dialogue, narration, and voiceover lines, NEVER use difficult scientific, geological, or academic terms such as "Akhir Kapur", "Cretaceous", "Pliosen", "Pleistosen", "Chicxulub", "piroklastik", "kaldera", "sedimentasi", "seismik", or "atmosferik". Always translate them into simple, everyday Indonesian anyone instantly understands (e.g. say "66 juta tahun lalu, zaman dinosaurus" instead of "Akhir Kapur"; "3 juta tahun lalu" instead of "Pliosen"; "awan panas dan abu tebal" instead of "piroklastik"; "cekungan gunung" instead of "kaldera").',
    'Show the time shift through a concrete clue or change in the setting. Each following scene must develop a clue, action or choice already on screen. Plant evidence before a reveal and give the person a reason to respond or confess.',
    'PROFESSIONAL VLOGGER SPEECH: address viewers naturally while exploring. Every audible line adds a new useful grounded observation: where we are, what is happening, what people are doing or why a visible detail matters. Link each line to the previous discovery and current visual; avoid stiff textbook phrasing, filler, repeated surprise or merely naming objects. At a peaceful climax explain the remarkable sight in a short complete thought; at an urgent event react briefly and leave space for the sound. Close with an observation that connects the journey. Honor the selected speech mode and timing; never invent historical facts.',
    'STRICT SPOKEN CHAIN applies only to an actual conversation. For a direct question, a reaction only to a new visual event does not count as the answer. Answer the immediately preceding spoken line. A silent scene never resets the chain. For host observations, narration, and the spontaneous panel 7 reaction, follow the physical event on screen instead. No artificial question or reply is needed.',
    'Answer the actual question with a complete thought before introducing a new subject. For example, after "Daunnya masih urut, Mas?" use "Ada dua yang tertukar. Lihat tandanya." A follow-up can be "Tanda ini yang duluan?" Do not simulate continuity by repeating a keyword without answering. A visitor can speak casually; locals speak according to their roles and what they could plausibly know.',
    'When audio is enabled, use the available spoken slots to tell a connected informative story; not every scene should speak if a look, hesitation, or physical reaction adds more than words. Keep spoken lines short enough to say in the time slot after allowing room for the physical action.',
    stage === 'story'
      ? 'Preserve who said what and what each speaker knows from the idea. Re-read all spoken lines in order together with the visuals and repair any disconnected pair, including any new line added during expansion. On intentionally wordless scenes leave dialogue, narration, voiceoverLine, and voiceTag empty; do not add replacement narration.'
      : 'For a spoken preview beat, write visual action followed by an em dash and one speaker (use Narator only for voiceover), e.g. Pembeli membalik kain — Pembeli: "Ini motif di kain saya?" The next beat can respond to that question, e.g. Siti berhenti membatik — Siti: "Iya, Bu. Yang itu saya yang bikin." For a wordless beat, give the action only, no empty speaker label or placeholder quote.',
    stage === 'ideas'
      ? 'PREVIEW CONTINUITY CHECK: After revising for meaning, include timeTravelDialogueLinks on each idea. For a solo host or narration return [] instead. For exchanges include one entry for every spoken beat after the first, in speaking order: { "beat": 1-based storyBeats array position, "previousBeat": array position of the immediately preceding spoken beat, "anchor": exact meaningful phrase quoted from that previous line, "relation": "answer" | "challenge" | "clarify" | "follow_up" }. Do not add entries for the opener or silent beats. Example: if beats 2 and 4 speak with beat 3 silent, the only entry can be {"beat":4,"previousBeat":2,"anchor":"daunnya masih urut","relation":"answer"}. Return [] for zero or one spoken line. Do not change a natural reply merely to repeat the anchor in it.'
      : '',
    drastic ? TRAVEL_DRASTIC_DIALOGUE_OVERRIDE : '',
  ].filter(Boolean).join('\n');
}

export function parseTimeTravelSpokenBeat(text = '') {
  const clean = String(text || '').trim();
  const match =
    clean.match(/^(.*?)\s+[—–]\s+([\p{L}][\p{L}\p{M}\p{N}.'’() -]{0,47}):\s*["“]([^"”]+)["”][.]?\s*$/u) ||
    clean.match(/^(.*?)\s+(?:--|-)\s+([\p{L}][\p{L}\p{M}\p{N}.'’() -]{0,47}):\s*["“]([^"”]+)["”][.]?\s*$/u);
  if (!match || !match[1].trim() || !match[3].trim()) return null;
  return { visualDesc: match[1].trim(), speakerLabel: match[2].trim(), spokenLine: match[3].trim() };
}

export function getTimeTravelDialogueReviewCandidates(ideas = []) {
  return ideas.flatMap((idea, index) => {
    const lines = (idea.storyBeats || []).flatMap((beat, i) => {
      const spoken = parseTimeTravelSpokenBeat(String(beat || '').trim());
      return spoken ? [{ beat: i + 1, speaker: spoken.speakerLabel, line: spoken.spokenLine }] : [];
    });
    return lines.length > 1 ? [{ index, lines }] : [];
  });
}

export function keepReviewedTimeTravelIdeas(ideas, candidates, review) {
  const verdicts = Array.isArray(review?.verdicts) ? review.verdicts : [];
  const toReview = new Set(candidates.map((candidate) => candidate.index));
  return ideas.filter((_, index) => {
    if (!toReview.has(index)) return true;
    const matches = verdicts.filter((verdict) => verdict?.index === index);
    return matches.length === 1 && matches[0].connected === true;
  });
}

export function getIdeaResultPresentation(categoryId = '', language = 'id') {
  const family = resolveFamily(categoryId);
  const config = PRESENTATION[family] || PRESENTATION.generic;
  const suffix = String(language || 'id').toLowerCase().startsWith('en') ? 'En' : 'Id';
  return {
    family,
    noun: config['noun' + suffix],
    hookLabel: config['hook' + suffix],
    summaryLabel: config['summary' + suffix],
    sequenceLabel: config['sequence' + suffix],
    detailsLabel: config['details' + suffix],
    actionLabel: config['action' + suffix],
    intro: config['intro' + suffix],
  };
}

export function buildCategoryQualityDirective(categoryId = '') {
  const family = resolveFamily(categoryId);
  const rules = [...(FAMILY_RULES[family] || FAMILY_RULES.generic)];
  const normalizedId = String(categoryId || '').trim().toLowerCase();
  if (normalizedId === 'howto-science' || normalizedId.startsWith('science-')) {
    rules.push('SCIENCE DEMONSTRATION CHECK: Explain the real principle accurately, distinguish an illustrative demonstration from a controlled experiment, and never invent measurements or claim that one demonstration proves a broad scientific law.');
  }
  if (normalizedId === 'howto-cooking' || normalizedId.startsWith('cooking-')) {
    rules.push('FOOD-SAFETY CHECK: Make ingredient handling, cooking sequence, heat, storage and doneness cues plausible. Do not invent nutrition or health claims.');
  }
  rules.push(
    'NATURAL SPOKEN INDONESIAN: When speech is enabled, write lines the character would genuinely say in that exact moment. Use contemporary, simple Bahasa Indonesia, natural contractions and sentence rhythm; avoid stiff translation, poetic fragments, excessive slang, formal exposition, and generic AI filler.',
    'DIALOGUE CONTEXT: Every spoken line must react to a visible clue, answer or challenge the previous line, reveal a believable emotion, or prompt an immediate action. Characters must not explain facts they already know to one another or speak camera directions aloud.',
    'CHARACTER CONTINUITY: Give recurring speakers clear, consistent names or first-person identities. Keep who says each line obvious. Do not alternate between labels such as Host, Rekan, Ucapan, and Narator when one character identity is already established.',
    'STORY CAUSE AND EFFECT: Build a legible progression from hook to clue, reaction, decision, consequence, and payoff. Every beat must move the story forward; do not repeat the same obstacle in several panels. Plant a clue before a reveal, explain why the conflict matters, and show how the resolution follows from the characters’ actions.',
    'VIEWER CLARITY: Describe one main action per beat in everyday language. A first-time viewer should understand who is doing what, what went wrong, why it matters, and what changes by the end without needing to infer missing steps.'
  );
  return [
    '=== CATEGORY-SPECIFIC QUALITY GATE (MANDATORY) ===',
    'Before returning each idea, silently review it against the active category. Reject and rewrite any concept that breaks the category rules below.',
    ...rules.map((rule, index) => String(index + 1) + '. ' + rule),
    'COMMON FINAL REVIEW: The title, opening hook, premise, conflict, synopsis, and every scene/voiceover beat must describe the same central idea. The conflict must have a clear cause and understandable stakes. Each beat must add a new action, clue, consequence, step, or discovery. The final beat must resolve or deliberately pay off the opening promise. Use plain Bahasa Indonesia understandable to a general viewer; explain any technical term briefly.',
    'DIALOGUE PASS: Read every quoted line aloud mentally. Rewrite it if it sounds like written narration, translated text, a slogan, or an explanation for the audience rather than something a person would naturally say to another person.',
    'Do not claim that you performed external fact-checking or consulted sources unless sources were actually supplied in the request.',
    '=== END CATEGORY-SPECIFIC QUALITY GATE ===',
  ].join('\n');
}

function extractQuotedSpeech(beat) {
  const matches = String(beat || '').matchAll(/["“]([^"”]{2,})["”]/g);
  return Array.from(matches, (match) => String(match[1] || '').trim()).filter(Boolean);
}

function normalizeQualityText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDialogueAnchor(value) {
  return typeof value === 'string'
    ? value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()
    : '';
}

export function hasTimeTravelDialogueChain(beats, links) {
  const spoken = [];
  for (const [index, beat] of beats.entries()) {
    const text = String(beat || '').trim();
    const line = parseTimeTravelSpokenBeat(text);
    const quotes = extractQuotedSpeech(text);
    if (!line) {
      if (/["“”]/u.test(text)) return false;
      continue;
    }
    if (quotes.length !== 1 || quotes[0] !== line.spokenLine) return false;
    spoken.push({ beat: index + 1, line: line.spokenLine, speaker: line.speakerLabel });
  }
  if ((!links || (Array.isArray(links) && links.length === 0)) && spoken.length) {
    const soloRolePattern = /^(?:host|vlogger|narator|narrator|penjelajah(?:\s+waktu)?|presenter|vo|aku|saya|pembawa\s+acara|saksi)(?:\s*\((?:vo|pov|vlogger|host)\))?$/i;
    const uniqueSpeakers = new Set(spoken.map(({ speaker }) => speaker.toLowerCase()));
    if (spoken.every(({ speaker }) => soloRolePattern.test(speaker)) || uniqueSpeakers.size === 1) {
      return true;
    }
  }
  if (!Array.isArray(links) || links.length !== Math.max(0, spoken.length - 1)) return false;
  const relations = new Set(['answer', 'challenge', 'clarify', 'follow_up']);
  return spoken.slice(1).every((current, index) => {
    const previous = spoken[index];
    const link = links[index];
    const anchor = normalizeDialogueAnchor(link?.anchor);
    return link?.beat === current.beat && link.previousBeat === previous.beat &&
      relations.has(link.relation) && anchor.length >= 3 &&
      (' ' + normalizeDialogueAnchor(previous.line) + ' ').includes(' ' + anchor + ' ');
  });
}

/**
 * Deterministic quality gate for completeness, dialogue coverage, repeated beats,
 * and a small set of hard factual contradictions. Semantic review remains in the prompt.
 */
export function validateGeneratedIdeaStructure(idea = {}, categoryId = '', expectedPanelCount = 8, options = {}) {
  const family = resolveFamily(categoryId);
  const requireProductVoiceover = options?.requireVoiceover !== false;
  const requireSpokenLines = options?.requireSpokenLines === true;
  const issues = [];
  const text = (value) => String(value || '').trim();
  const beats = Array.isArray(idea.storyBeats) ? idea.storyBeats : [];

  if (text(idea.title).length < 4) issues.push('missing_title');
  if (text(idea.hook).length < 8) issues.push('missing_opening_hook');
  if (text(idea.premise).length < 12 && text(idea.synopsis).length < 24) issues.push('missing_summary');

  const expected = Math.max(1, Math.min(9, Math.round(Number(expectedPanelCount) || 8)));
  if (beats.length !== expected) issues.push('wrong_beat_count');
  if (beats.some((beat) => text(beat).length < 10)) issues.push('incomplete_beat');

  const normalizedBeats = beats.map(normalizeQualityText).filter(Boolean);
  if (new Set(normalizedBeats).size !== normalizedBeats.length) {
    issues.push('repeated_story_beat');
  }

  const spokenLines = beats.flatMap(extractQuotedSpeech);
  if (requireSpokenLines && family !== 'affiliate' && family !== 'product') {
    const minimumSpokenBeats = family === 'time_travel' ? 1 : Math.max(1, Math.ceil(expected * 0.4));
    const spokenBeatCount = beats.filter((beat) => extractQuotedSpeech(beat).length > 0).length;
    if (spokenBeatCount < minimumSpokenBeats) issues.push('spoken_dialogue_coverage_low');

    const unnaturalPatterns = [
      /\baku lepasan\b/i,
      /\bsaya lepasan\b/i,
      /\bdi mana saya sedang berada\b/i,
      /\bapa yang sedang terjadi\b/i,
      /\bterdapat sesuatu yang sedang terjadi\b/i,
    ];
    if (spokenLines.some((line) => unnaturalPatterns.some((pattern) => pattern.test(line)))) {
      issues.push('unnatural_spoken_indonesian');
    }

    const normalizedLines = spokenLines.map(normalizeQualityText).filter(Boolean);
    if (new Set(normalizedLines).size !== normalizedLines.length) {
      issues.push('repeated_spoken_line');
    }
  }

  if (family === 'time_travel') {
    if (requireSpokenLines && options?.requireDialogueChain === true &&
      !hasTimeTravelDialogueChain(beats, idea.timeTravelDialogueLinks)) {
      issues.push('time_travel_dialogue_chain_invalid');
    }
    const fullText = [
      idea.title, idea.hook, idea.premise, idea.synopsis, idea.conflict, idea.ending,
      ...beats,
    ].map(text).join(' ');
    const lunarSetting = /\b(?:di bulan|permukaan bulan|bulan (?:satelit|bumi)|moon|lunar|apollo 11)\b/i.test(fullText);
    const windDrivenMovement =
      /\b(?:berkibar|melambai|tertiup|bergerak|tergoyang|terbang)\b.{0,48}\b(?:angin|hembusan)\b/i.test(fullText) ||
      /\b(?:angin|hembusan)\b.{0,48}\b(?:membuat|meniup|menggerakkan|mengibarkan|menerbangkan|menggoyangkan)\b/i.test(fullText);
    if (lunarSetting && windDrivenMovement) issues.push('moon_environment_wind_contradiction');
  }

  if (['time_travel', 'drama', 'mystery', 'relationships'].includes(family)) {
    if (text(idea.conflict).length < 12) issues.push('missing_clear_conflict');
    if (text(idea.ending).length < 12) issues.push('missing_story_payoff');
  }

  if (family === 'affiliate' && text(idea.synopsis).length < 80) {
    issues.push('affiliate_script_too_short');
  }
  if (family === 'product' && requireProductVoiceover) {
    if (text(idea.synopsis).length < 60) issues.push('product_story_vo_too_short');
    const spokenBeatCount = beats.filter((beat) => extractQuotedSpeech(beat).some((line) => line.length >= 7)).length;
    if (spokenBeatCount < Math.max(1, Math.ceil(expected * 0.75))) {
      issues.push('product_story_voiceover_incomplete');
    }
  }
  if (family === 'howto' && (beats.length < Math.min(6, expected) || text(idea.synopsis || idea.premise).length < 50)) {
    issues.push('howto_steps_incomplete');
  }
  if (family === 'education' && (beats.length < Math.min(6, expected) || text(idea.synopsis || idea.premise).length < 50)) {
    issues.push('educational_explanation_incomplete');
  }

  return { valid: issues.length === 0, family, expectedPanelCount: expected, actualPanelCount: beats.length, issues };
}
