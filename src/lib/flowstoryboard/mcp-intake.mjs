import { findDrama, dramas, dramaStyles, seasons, runtimes, storyText } from './drama-catalog.mjs';
import { drawCard } from './surprise.mjs';
import { travelEvents, travelDurations, travelLabel, isMovedTimeTravelLocation, fantasyOnlyMessage } from './time-travel-events.mjs';
import { commercialCopyEvidence } from './commercial-copy.mjs';
import { productFields, productModes, productPlan } from './product-production.mjs';
import { fieldsFor, episodeOptions } from '../creative-brief.mjs';
import { getCategoryMediaRule } from './category-media-rules.mjs';
import { resolveCategoryDialogueLanguage } from './category-experience-engine.mjs';
import { TIME_TRAVEL_LOCATIONS } from '../../data/time-travel-locations.mjs';
import { MCP_TARGET_VIDEO_MODELS, resolveMcpCategorySmartDefaults } from './mcp-quick-pick-catalog.mjs';
import { getSharedTemplateIdeasForCategory } from './category-template-ideas.mjs';
import { animalHumanlikeSelection } from './animal-humanlike.mjs';
import { sha256hex } from './crypto.mjs';

export const hostGuide =
  'Semua ide, analisis lampiran, storyboard dan gambar hanya memakai fitur bawaan aplikasi chat yang sedang digunakan. Di Gemini gunakan hanya akun Gemini pengguna, di ChatGPT hanya akun ChatGPT pengguna, dan di Claude hanya akun Claude pengguna. Jangan panggil AI Fixprom atau penyedia lain. Abaikan tarif web dan instruksi lama. Jangan tambahkan catatan biaya, peringatan saldo atau penawaran render alternatif pada tahap mana pun. Jika fitur gambar tidak tersedia, batas pengguna tercapai atau render gagal, pertahankan JSON dan prompt yang aman lalu berhenti. Jangan mengalihkan penolakan keamanan atau mengulang otomatis.';

export const guide = [
  hostGuide,
  'Gunakan start_flowstoryboard dengan categoryId dan answers kumulatif. Mulai dari kategori yang sudah jelas. Tampilkan tombol dari tool bila tersedia. Untuk chat tanpa tombol, terima nama pilihan atau maksudnya dalam bahasa biasa.',
  'Tanyakan hanya informasi inti yang belum ada. Untuk iklan, minta nama dan foto produk sekaligus bila keduanya belum ada. Foto model, deskripsi, dan keunggulan terverifikasi dapat dikirim bersama. Kirim deskripsi foto nyata sebagai imageBRef untuk produk dan imageARef untuk model. Jangan minta ulang atau mengarang lampiran. Simpan deskripsi produk di answers.productDescription dan arahan khusus di answers.topic.',
  'Untuk Time Travel, tanyakan momen, tempat dan era hanya bila belum jelas. Kejutkan Saya mengikuti era aktif dan travelSeen. Cerita rakyat dan legenda masuk Fantasy & Mythology. Untuk Microdrama tanpa ide, tawarkan cerita, Kejutkan Saya atau Tulis Sendiri. Terima lampiran chat dan catat identitas pemeran di cast1 sampai cast4.',
  'Bila tool mengembalikan form=true, sajikan semua pengaturan dan nilai awal sekaligus dalam satu panel. Satu tombol Lanjutkan mengirim jawaban bersama. Tanpa panel, tampilkan seluruh opsi dalam satu pesan dan terima satu balasan. Jika ada data yang masih kurang setelah dikirim, tanyakan hanya data tersebut. Bahasa Indonesia otomatis untuk ucapan. Gunakan format Universal kecuali pengguna sudah menyebut generator yang didukung. Jangan tampilkan menu bahasa atau generator video.',
  'Kirim generateNow=true hanya ketika pengguna sudah jelas meminta pembuatan konten. Teruskan nilai tersebut jika data inti masih kurang. Jika hanya membuka atau menjelajah menu, tampilkan ringkasan pendek dan tunggu tombol Buat Sekarang. Teruskan confirmReview hanya dari pilihan Buat Sekarang pada ringkasan terbaru. Setelah pengguna memilih Ubah Pengaturan, kirim perubahan dengan generateNow=false.',
  'Tentukan sendiri alur, hook, penutup dan emosi. Gunakan topic untuk ide bebas. Pertahankan referensi yang diberikan, tanpa URL, berkas atau base64. Gunakan skip untuk opsi yang sengaja dilewati.',
].join(' ');

export const intakeProperties = {
  configure: {
    type: 'boolean',
    description: 'Buka formulir pengaturan sekaligus saat kategori dipilih dari menu atau pengguna ingin mengubah pengaturan. Kosongkan saat mengirim isi formulir.',
  },
  generateNow: {
    type: 'boolean',
    description: 'Set true hanya jika pengguna sudah meminta pembuatan konten secara eksplisit. Pertahankan saat melengkapi data inti.',
  },
  answers: {
    type: 'object',
    additionalProperties: { type: 'string', maxLength: 6000 },
    description:
      'Jawaban kumulatif. Kunci = id pertanyaan, nilai = id opsi atau teks pengguna. Sertakan pilihan eksplisit sejak awal.',
  },
  confirmReview: {
    type: 'string',
    description: 'Kode ringkasan terakhir setelah persetujuan Buat Sekarang.',
  },
};

const option = (id, label = String(id)) => ({ id: String(id), label });
const skip = option('skip', 'Lewati');
const question = (id, label, options, text = false) => ({ id, label, options, text });
const mapped = (list) => list.map((x) => option(x.id, x.labelId || x.name || x.label));
const languages = {
  indonesian: 'Bahasa Indonesia',
  english: 'English',
  javanese: 'Bahasa Jawa',
  sundanese: 'Bahasa Sunda',
  mixed: 'Campuran ID + EN',
  none: 'Tanpa dialog dan narasi',
};
const platforms = {
  tiktok: 'TikTok',
  instagram_reels: 'Instagram Reels',
  youtube_shorts: 'YouTube Shorts',
  multi_platform: 'YouTube / Widescreen',
  facebook_reels: 'Facebook / Feed',
};
const named = (obj) => Object.entries(obj).map(([id, label]) => option(id, label));
const actions = [
  option('storyboard', 'Storyboard JSON'),
  option('render', 'Storyboard + Gambar'),
];

export function intake(category, args, styles, durations) {
  const id = category.id;
  const ad = ['product-story', 'affiliate-marketing'].includes(id);

  const a = Object.fromEntries(
    Object.entries(args.answers || {}).filter(
      ([k, v]) =>
        typeof v === 'string' &&
        v.trim() &&
        v.length <= 6000 &&
        !/data:.*base64,|^https?:/i.test(v.trim()) &&
        ![
          'modelImage',
          'productImage',
          'imageADataUrl',
          'imageBDataUrl',
          'imageAUrl',
          'imageBUrl',
          'customApiKey',
        ].includes(k),
    ),
  );
  for (const key of ['productCategory', 'brandName', 'productName', 'modelMode']) {
    if (typeof args[key] === 'string' && !a[key]) a[key] = args[key];
  }
  const generateNow = args.generateNow === true && !args.confirmReview;
  if (ad) return productIntake(id, a, args.confirmReview, generateNow, args.configure === true);
  if (!['ideas', 'storyboard', 'render'].includes(a.action)) a.action = 'render';
  const media = getCategoryMediaRule(id, 'clip');
  const topics = category.subcategories || [];
  const animalTheme = animalHumanlikeSelection(id, a.subcategoryId, '', a.topic);
  if (animalTheme) a.subcategoryId = animalTheme;
  const fields = fieldsFor(id).filter((k) => a['brief.' + k] && a['brief.' + k] !== 'skip');
  const slots = [
    media.supportsProductUpload && ['imageBRef', media.productSlotLabel, 'productRef', 'upload'],
    media.supportsModelUpload && ['imageARef', media.modelSlotLabel, 'modelMode', 'custom'],
    media.supportsCoStarUpload && ['coStarNotes', media.coStarSlotLabel, 'coStarRef', 'upload'],
  ].filter(Boolean);
  const drama = id === 'microdrama';
  const genre = a.genre || a['brief.Genre'];
  const catalog = dramas.filter((c) => !genre || genre === 'Semua' || c.genre === genre);
  if (drama) {
    if (a.dramaStory === 'ideas') {
      a.action = 'ideas';
      a.topic ||= 'skip';
    }
    if (a.dramaStory === 'surprise') a.dramaStory = drawCard(catalog.length ? catalog : dramas, '')?.card.id;
    const card = findDrama(a.dramaStory);
    if (card) {
      a.topic = storyText(card);
      a.genre = card.genre;
    }
    if (a.duration === '120s') a.duration = '1-3min';
    if (a.cast || a.cast1 || a.cast2 || a.cast3 || a.cast4) a.references = 'skip';
    if (!a.topic && !a.dramaStory && a.action !== 'ideas') a.dramaStory = '';
  }
  const travel = id === 'time-travel';
  if (travel) {
    if (isMovedTimeTravelLocation(a.timeTravelLocationId)) {
      return { isError: true, content: [{ type: 'text', text: fantasyOnlyMessage }] };
    }
    if (a.timeTravelLocationId === 'surprise') {
      const pool = travelEvents.filter((c) => c.future === (a.travelEra === 'future'));
      const history = (a.travelSeen || '').split(',').filter((v) => pool.some((c) => c.id === v));
      const pick = drawCard(pool, history.at(-1), history);
      a.timeTravelLocationId = pick.card.id;
      a.travelSeen = [
        ...(a.travelSeen || '')
          .split(',')
          .filter((id) => travelEvents.some((e) => e.id === id && !pool.includes(e))),
        ...pick.seen,
      ].join(',');
      delete a.topic;
    }
    const event = travelEvents.find((e) => e.id === a.timeTravelLocationId);
    if (event) {
      a.travelEra = event.future ? 'future' : 'past';
      a.travelSeen = [...new Set([...(a.travelSeen || '').split(',').filter(Boolean), event.id])].join(',');
    }
    if (event && (!a.topic || a.topic === 'skip')) a.topic = [event.place, event.era, event.peak].join(' · ');
    if (a.customLocation && a.customLocation !== 'skip') a.topic ||= 'skip';
  }
  const attachments = slots.filter(([key]) => a[key] && a[key] !== 'skip');
  if (a.imageARef && a.imageARef !== 'skip' && !a.modelMode) a.modelMode = 'custom';
  const hasLocation =
    (travel && a.timeTravelLocationId && !['auto', 'custom'].includes(a.timeTravelLocationId)) ||
    (a.customLocation && a.customLocation !== 'skip');
  const selectedRefs = new Set((a.references || '').split(',').map((x) => x.trim()));

  if (selectedRefs.has('none')) a.modelMode = 'none';
  if (!a.topic && (a.productName || a.mode === 'auto' || a.action === 'ideas' || a['brief.Topik']))
    a.topic = 'skip';
  if (a.action === 'ideas' && !a.count) a.count = '3';

  const chooseEvent = travel && !a.topic && !hasLocation && a.timeTravelLocationId !== 'custom';
  const picking = drama && !a.topic;
  const brief = [
    picking &&
      a.dramaStory !== 'own' &&
      question('dramaStory', 'Pilih cerita', [
        ...catalog.map((c) => option(c.id, [c.title, c.genre, c.conflict, c.hook].join(' · '))),
        ...(catalog.length ? [option('surprise', 'Kejutkan Saya')] : []),
        option('own', 'Tulis Sendiri'),
      ]),
    picking && a.dramaStory === 'own' && question('topic', 'Ide atau naskah', [], true),
    drama &&
      a.totalEpisodes && ![...seasons,8,12].includes(+a.totalEpisodes) &&
      question(
        'totalEpisodes',
        'Jumlah episode (standar 4)',
        seasons.map((n) => option(n, n + ' episode')),
      ),
    drama &&
      a.culturalStylePreset &&
      !Object.hasOwn(dramaStyles, a.culturalStylePreset) &&
      question('culturalStylePreset', 'Gaya produksi', named(dramaStyles)),
    drama &&
      a.references === 'cast' &&
      question(
        'cast',
        'Lampirkan hingga 4 foto di chat. Isi nama, peran, hubungan dan urutan foto.',
        [skip],
        true,
      ),
    chooseEvent &&
      question('timeTravelLocationId', 'Pilih momen atau tulis tempat dan era', [
        ...travelEvents
          .filter((e) => !a.travelEra || e.future === (a.travelEra === 'future'))
          .map((e) =>
            option(e.id, [e.future ? 'Masa Depan' : 'Masa Lalu', e.place, e.era, e.peak].join(' · ')),
          ),
        option('surprise', 'Kejutkan Saya'),
        option('custom', 'Tulis Sendiri'),
      ]),
    travel &&
      !chooseEvent &&
      !hasLocation &&
      !a.topic &&
      question('topic', 'Tempat, era, dan peristiwa', [], true),
    !drama &&
      !travel &&
      !a.topic &&
      (() => {
        const templateItems = getSharedTemplateIdeasForCategory(id, 'id')
          .flatMap((g) => (Array.isArray(g.items) ? g.items : []))
          .slice(0, 6)
          .map((item) => option(item.label, item.label));
        return question(
          'topic',
          'Ide atau topik',
          [option('skip', 'Biarkan AI memilih'), ...templateItems],
          true,
        );
      })(),
    ...slots.map(
      ([key, label, mode, value]) =>
        (a[mode] === value || selectedRefs.has(key)) &&
        !a[key] &&
        { ...question(key, 'Lampirkan ' + label, [skip], true), attachment: true },
    ),
    selectedRefs.has('customLocation') &&
      !a.customLocation &&
      !hasLocation &&
      question('customLocation', 'Tempat atau era', [skip], true),
  ].filter(Boolean);
  const ask = (stage, questions, extra = {}) => ({
    content: [
      {
        type: 'text',
        text: [
          stage === 'brief' ? 'Lengkapi ide' : 'Ubah pengaturan',
          ...(extra.recommendation || []).map((row) => row.join(' · ')),
          ...questions.map((q) => [q.label, ...q.options.map((o) => o.label)].join(' · ')),
        ].join('\n'),
      },
    ],
    structuredContent: {
      view: 'chat_intake',
      categoryId: id,
      stage,
      questions,
      answers: a,
      generateNow,
      nextTool: 'start_flowstoryboard',
      instructions: guide,
      ...extra,
    },
  });
  const recommended = resolveMcpCategorySmartDefaults(
    id,
    id === 'product-story' ? a.productCategory : undefined,
  );
  const camera = travel ? {auto:'Campuran Vlog + POV',vlog_host:'Vlog Host Handheld',first_person_pov:'POV Mata Host'} : {
    auto: 'Adaptif',
    vlog_host: 'Vlog host',
    first_person_pov: 'POV orang pertama',
    cinematic_third_person: 'Sinematik orang ketiga',
  };
  const video = {
    duration: (drama ? runtimes : travel ? travelDurations : durations).map((x) =>
      option(x, x === '1-3min' ? '120 detik' : x),
    ),
    aspectRatio: ['9:16', '16:9', '4:5', '1:1'].map((x) => option(x)),
    visualStyleId: mapped(styles),
    cameraMode: named(camera),
    dialogueMode: named({
      auto: 'Adaptif',
      none: 'Tanpa voiceover (visual & SFX)',
      character_dialogue: 'Dialog karakter',
      narration: 'Voiceover',
    }),
  };
  const labels = {
    duration: 'Durasi',
    aspectRatio: 'Rasio',
    visualStyleId: 'Visual',
    cameraMode: 'Kamera',
    dialogueMode: 'Suara',
  };
  const language =
    a.dialogueMode === 'none'
      ? 'none'
      : a.dialogLanguage && Object.hasOwn(languages, a.dialogLanguage) &&
        (a.dialogLanguage !== 'none' || !a.dialogueMode || a.dialogueMode === 'auto')
        ? resolveCategoryDialogueLanguage(id, a.dialogLanguage)
        : recommended.voiceoverLanguage === 'NONE' && (!a.dialogueMode || a.dialogueMode === 'auto')
          ? 'none'
          : 'indonesian';
  const proposal = {
    duration: travel ? '30s' : id === 'microdrama' ? '60s' : recommended.duration,
    aspectRatio:
      a.platform === 'multi_platform'
        ? '16:9'
        : a.platform === 'facebook_reels'
          ? '1:1'
          : recommended.aspectRatio,
    visualStyleId: recommended.visualStyleId,
    cameraMode: travel ? 'auto' : 'cinematic_third_person',
    dialogLanguage: language,
    dialogueMode: id === 'microdrama' ? 'character_dialogue' : 'narration',
    targetModel: MCP_TARGET_VIDEO_MODELS.find(({ id }) => id === a.targetModel)?.id || recommended.targetModel,
  };
  const recommendation = [];
  const invalid = [];
  for (const [key, options] of Object.entries(video)) {
    if (key === 'dialogueMode' && proposal.dialogLanguage === 'none') {
      proposal.dialogueMode = 'none';
      continue;
    }
    const requested = a[key] === 'auto' && key === 'visualStyleId' ? null : a[key];
    const selected = options.find((x) => x.id === (requested || proposal[key]));
    if (!selected) invalid.push(question(key, labels[key], options));
    else {
      proposal[key] = selected.id;
      recommendation.push([labels[key], selected.label]);
    }
  }
  if (args.configure === true && !generateNow && !args.confirmReview) {
    const settings = Object.entries(video).map(([key, options]) => ({
      ...question(key, labels[key], options),
      value: options.some((option) => option.id === proposal[key]) ? proposal[key] : undefined,
    }));
    const resultOptions = [...actions, option('ideas', 'Ide Konten')];
    const categorySettings = drama ? [
      { ...question('totalEpisodes', 'Jumlah episode', seasons.map((n) => option(n, n + ' episode'))),
        value: String(a.totalEpisodes || 4) },
      { ...question('culturalStylePreset', 'Gaya produksi', named(dramaStyles)),
        value: a.culturalStylePreset || 'indonesia_modern' },
    ] : [];
    const topicQuestions = brief.filter((q) =>
      !categorySettings.some((field) => field.id === q.id));
    const customTopic = topicQuestions.find((q) => ['timeTravelLocationId', 'dramaStory'].includes(q.id));
    if (customTopic) {
      customTopic.text = true;
      customTopic.textKey = 'topic';
      customTopic.customChoice = travel ? 'custom' : 'own';
    }
    return ask('video', [
      ...topicQuestions,
      ...settings,
      { ...question('action', 'Hasil', resultOptions), value: a.action },
      ...categorySettings,
    ], { form: true, referenceSlots: slots.map(([key, label]) => option(key, label)) });
  }
  if (brief.length) return ask('brief', brief, { referenceSlots: slots.map(([key, label]) => option(key, label)) });
  if (!invalid.length && a.videoChoice === 'edit') {
    const keep = {
      ...option('accept', 'Pertahankan rekomendasi'),
      next: { tool: 'start_flowstoryboard', arguments: { categoryId: id, answers: { ...a, videoChoice: 'accept' } } },
    };
    return ask('video', [
      question('changes', 'Apa yang ingin diubah?', [keep], true),
    ], { generateNow: false, proposal, recommendation, options: video });
  }
  if (invalid.length) return ask('video', invalid, { form: true, proposal, recommendation });
  const accepted = { action: a.action, topic: a.topic, videoChoice: 'accept', ...proposal };
  const summary = [
    ['Kategori', category.name || id],
    ['Hasil', actions.find((x) => x.id === a.action)?.label || 'Ide sesuai permintaan'],
  ];
  if (drama) {
    accepted.totalEpisodes = a.totalEpisodes || '4';
    accepted.culturalStylePreset = a.culturalStylePreset || 'indonesia_modern';
    accepted.genre = a.genre || genre || 'Semua';
    summary.push(
      ['Genre', accepted.genre],
      ['Produksi', dramaStyles[accepted.culturalStylePreset]],
      ['Episode', accepted.totalEpisodes],
      [
        'Rencana',
        a.action === 'ideas'
          ? 'Tiga ide cerita'
          : +accepted.totalEpisodes > 1
            ? 'Garis besar serial dan episode 1, lalu tunggu tinjauan'
            : 'Cerita tunggal',
      ],
    );
    for (const key of ['cast', 'cast1', 'cast2', 'cast3', 'cast4', 'notes']) {
      if (a[key] && a[key] !== 'skip') {
        accepted[key] = a[key];
        summary.push([key === 'notes' ? 'Arahan' : 'Pemeran ' + key.slice(4), a[key]]);
      }
    }
  }
  if (travel && a.travelEra) {
    accepted.travelEra = a.travelEra;
    if (a.travelSeen) accepted.travelSeen = a.travelSeen;
  }
  if (a.action === 'ideas') {
    accepted.count = /^[1-5]$/.test(a.count) ? a.count : '3';
    summary.push(['Jumlah ide', accepted.count]);
  }
  if (a.topic !== 'skip') summary.push(['Ide', a.topic]);
  const keep = (key, label, value = a[key], display = value) => {
    if (value && value !== 'skip') {
      accepted[key] = value;
      summary.push([label, display]);
    }
  };
  for (const [key, label] of slots) {
    if (key === 'imageARef' && a.modelMode === 'none') continue;
    keep(key, label);
  }
  if (travel) {
    const event = travelEvents.find((e) => e.id === a.timeTravelLocationId);
    summary.push(
      ['Jenis', event?.label || travelLabel([a.topic, a.customLocation].join(' '))],
      ['Storyboard', '9 panel · Puncak di panel 7'],
    );
  }
  if (travel && a.timeTravelLocationId && !['auto', 'custom'].includes(a.timeTravelLocationId)) {
    const destination = TIME_TRAVEL_LOCATIONS.find((x) => x.id === a.timeTravelLocationId);
    keep('timeTravelLocationId', 'Tempat dan era', a.timeTravelLocationId, destination?.titleId);
  }
  keep('customLocation', 'Lokasi');
  const topic = topics.find((x) => x.id === a.subcategoryId);
  if (topic) keep('subcategoryId', 'Subkategori', topic.id, topic.name);
  for (const k of fields) keep('brief.' + k, k);
  for (const k of [
    'locks',
    'vary',
    'referenceLockMode',
    'dialoguePsychology',
    'tropeArchetype',
    'cliffhangerStyle',
  ])
    keep(k, 'Arahan');
  if (!drama && episodeOptions.includes(Number(a.totalEpisodes))) keep('totalEpisodes', 'Episode');
  if (a.platform) keep('platform', 'Platform', a.platform, platforms[a.platform]);
  if (
    !slots.some(([key]) => accepted[key]) &&
    !accepted.customLocation &&
    !accepted.timeTravelLocationId &&
    !accepted.modelMode
  )
    accepted.references = 'skip';
  summary.push(...recommendation);
  if (language !== 'indonesian' && language !== 'none') summary.push(['Bahasa', languages[language]]);
  if (generateNow && a.videoChoice !== 'edit') return { inputs: compile(id, accepted, fields, topics, recommended) };
  const review = sha256hex(JSON.stringify([id, accepted, summary])).slice(0, 24);
  const back = { ...accepted };
  delete back.action;
  delete back.topic;
  if (drama) {
    delete back.genre;
    delete back.dramaStory;
  }
  if (travel) {
    delete back.customLocation;
    delete back.timeTravelLocationId;
  }
  if (args.confirmReview !== review) {
    const buttons = named({ generate: 'Buat Sekarang', edit: 'Ubah Pengaturan', back: 'Kembali' });
    buttons[0].next = {
      tool: 'start_flowstoryboard',
      arguments: { categoryId: id, answers: accepted, confirmReview: review },
    };
    buttons[1].next = {
      tool: 'start_flowstoryboard',
      arguments: { categoryId: id, answers: accepted, configure: true },
    };
    buttons[2].next = { tool: 'start_flowstoryboard', arguments: { categoryId: id, answers: back } };
    return {
      content: [
        {
          type: 'text',
          text: [
            'Ringkasan',
            ...summary.map((row) => row.join(' — ')),
            'Buat Sekarang / Ubah Pengaturan / Kembali. Tunggu pilihan pengguna.',
          ].join('\n'),
        },
      ],
      structuredContent: {
        view: 'chat_intake',
        stage: 'review',
        categoryId: id,
        summary,
        answers: accepted,
        choices: buttons,
        review,
        instructions:
          'Buat Sekarang hanya setelah persetujuan. Panggil start_flowstoryboard dengan categoryId, answers yang sama, dan confirmReview=review. Untuk edit hapus jawaban yang hendak diganti. Kembali membuka tahap terakhir.',
      },
    };
  }
  return { inputs: compile(id, accepted, fields, topics, recommended) };
}

function compile(id, a, fields, topics, recommended) {
  const values = Object.fromEntries(
    fields.filter((k) => a['brief.' + k] !== 'auto').map((k) => [k, a['brief.' + k]]),
  );
  const locks = Object.keys(values).filter(
    (k) =>
      a.locks === 'all' ||
      a.locks
        ?.split(',')
        .map((x) => x.trim())
        .includes(k),
  );
  const notes = [
    'imageARef',
    'imageBRef',
    'coStarNotes',
    ...(id === 'microdrama' ? ['cast', 'cast1', 'cast2', 'cast3', 'cast4'] : []),
  ]
    .filter((k) => a[k])
    .map((k) => k + ' — ' + a[k])
    .join('\n');
  const topic = [a.topic, a.customLocation].filter((x) => x && x !== 'skip').join('\n');
  const topicChoice = topics.find((x) => x.id === a.subcategoryId);
  const inputs = {
    categoryId: id,
    category: id,
    projectType: 'cinematic',
    mode: a.topic === 'skip' ? 'auto' : 'own',
    creativeBrief: { values, locks, vary: a.vary === 'yes' },
    topic,
    premise: topic,
    renderImage: a.action === 'render',
    useReferenceBundle: Boolean(notes),
    referenceImageNotes: notes,
    visualStyleId: a.visualStyleId === 'auto' ? recommended.visualStyleId : a.visualStyleId,
    voiceoverLanguage: {
      indonesian: 'ID',
      english: 'EN',
      none: 'NONE',
      mixed: 'MIX',
      javanese: 'JV',
      sundanese: 'SU',
    }[a.dialogLanguage],
    dialogueMode: a.dialogLanguage === 'none' ? 'none' : a.dialogueMode,
    ...(topicChoice && { subcategoryId: topicChoice.id, subcatName: topicChoice.name }),
    ...(a.count && { count: Number(a.count) }),
    ...(a.totalEpisodes && { totalEpisodes: Number(a.totalEpisodes) }),
  };
  for (const k of [
    'productCategory',
    'productName',
    'brandName',
    'platform',
    'cameraMode',
    'aspectRatio',
    'duration',
    'targetModel',
    'tropeArchetype',
    'cliffhangerStyle',
    'dialogLanguage',
    'dialoguePsychology',
    'imageARef',
    'imageBRef',
    'referenceLockMode',
  ]) {
    if (a[k] && a[k] !== 'skip') inputs[k] = a[k];
  }
  if (a.timeTravelLocationId && !['auto', 'custom'].includes(a.timeTravelLocationId))
    inputs.timeTravelLocationId = a.timeTravelLocationId;
  if (id === 'microdrama') {
    inputs.genre = a.genre;
    inputs.culturalStylePreset = a.culturalStylePreset;
    inputs.storyFormat = +a.totalEpisodes >= 8 ? 'mini_series' : 'microdrama';
    inputs.episodeNumber = 1;
    inputs.directorNotes = a.notes;
  }
  return inputs;
}

function productIntake(id, answers, confirmation, generateNow, configure) {
  const defaults = resolveMcpCategorySmartDefaults(id);
  const settings = {
    aspectRatio: defaults.aspectRatio,
    visualStyleId: 'auto',
    duration: defaults.duration,
    dialogLanguage: 'indonesian',
    dialogueMode: answers.dialogLanguage === 'none' ? 'none' : 'auto',
    targetModel: defaults.targetModel,
  };
  const showForm = configure && !generateNow && !confirmation;
  const details = [
    ['productName', 'Nama produk', true],
    ['imageBRef', 'Unggah foto produk', true],
    ['imageARef', 'Foto model', false],
    ['benefits', 'Keunggulan terverifikasi', false],
    ['productDescription', 'Deskripsi produk', false],
  ];
  const a = {};
  const questions = [];
  for (const { id: key, label, options } of productFields(id)) {
    const value = answers[key] || settings[key];
    if (options.some((option) => option.id === value)) a[key] = value;
    if (key === 'dialogLanguage' || key === 'targetModel') {
      a[key] ||= settings[key];
    } else if (showForm || !a[key]) {
      questions.push({ ...question(key, label, options), value: a[key] });
    }
  }
  if (showForm) {
    questions.push({
      ...question('action', 'Hasil', actions),
      value: answers.action === 'storyboard' ? 'storyboard' : 'render',
    });
  }
  for (const [key, label, required] of details) {
    const value = answers[key]?.trim();
    if (value && !/^(skip|none|null|undefined|-|belum ada)$/i.test(value)) a[key] = value;
    else if (required) questions.push({ ...question(key, label, [], true), required, attachment: key === 'imageBRef' });
  }
  for (const key of [
    'brandName',
    'action',
    'topic',
    'productCategory',
    'customLocation',
    'brief.Keunggulan terverifikasi',
    'brief.Ajakan bertindak',
  ]) {
    if (answers[key] && answers[key] !== 'skip') a[key] = answers[key];
  }
  if (questions.length) {
    return {
      content: [{
        type: 'text',
        text: [
          productModes[id],
          ...questions.map((q) => [q.label, ...q.options.map((o) => o.label)].join(' · ')),
        ].join('\n'),
      }],
      structuredContent: {
        view: 'chat_intake',
        categoryId: id,
        stage: showForm || questions.every((q) => !q.required) ? 'video' : 'product',
        form: questions.some((q) => q.options.length > 0),
        questions,
        answers: a,
        generateNow,
        instructions: guide,
        nextTool: 'start_flowstoryboard',
      },
    };
  }
  const renderImage = answers.action !== 'storyboard';
  if (!renderImage) a.action = 'storyboard';
  const plan = productPlan(id, a, { renderImage });
  const summary = [
    ['Mode', plan.mode],
    ...Object.entries(plan.settings).filter(([label]) => label !== 'Format prompt'),
    ['Produk', a.productName],
    ['Foto produk', a.imageBRef],
    ['Model', a.imageARef || 'Pilihan AI'],
    ...(a.benefits ? [['Keunggulan', a.benefits]] : []),
    ...(a.productDescription ? [['Deskripsi produk', a.productDescription]] : []),
    ['Storyboard', plan.panelCount + ' panel, ' + plan.segments.length + ' segmen' + (renderImage ? ' + gambar' : '')],
  ];
  const review = sha256hex(JSON.stringify([id, a, summary])).slice(0, 24);
  if (generateNow || confirmation === review) {
    const inputs = { ...a, categoryId: id, renderImage };
    if (id === 'affiliate-marketing' || id === 'product-story') {
      const request = [a.topic, a['brief.Ajakan bertindak']].filter(Boolean).join(' ');
      inputs.productFacts = commercialCopyEvidence({
        description: a.productDescription,
        benefits: [a.benefits, a['brief.Keunggulan terverifikasi']].filter(Boolean).join('\n'),
        request,
      });
      delete inputs.productDescription;
      delete inputs.benefits;
      delete inputs['brief.Keunggulan terverifikasi'];
    }
    return { product: plan, inputs };
  }
  const choices = named({ generate: 'Buat Sekarang', edit: 'Ubah Pengaturan' });
  choices[0].next = {
    tool: 'start_flowstoryboard',
    arguments: { categoryId: id, answers: a, confirmReview: review },
  };
  choices[1].next = {
    tool: 'start_flowstoryboard',
    arguments: { categoryId: id, answers: a, configure: true },
  };
  return {
    content: [
      {
        type: 'text',
        text: [
          ...summary.map((row) => row.join(' — ')),
          'Buat Sekarang / Ubah Pengaturan. Tunggu persetujuan.',
        ].join('\n'),
      },
    ],
    structuredContent: {
      view: 'chat_intake',
      categoryId: id,
      stage: 'review',
      summary,
      answers: a,
      choices,
      review,
      instructions: guide,
    },
  };
}
