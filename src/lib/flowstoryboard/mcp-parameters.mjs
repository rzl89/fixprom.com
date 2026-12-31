import { nativeChoiceGuide } from './mcp-choice-policy.mjs';
import { dramas } from './drama-catalog.mjs';
import { getCategoryViralPreset } from './category-viral-presets.mjs';
import { NON_MODEL_CATEGORY_IDS } from './category-media-rules.mjs';
import { studioCategoryDurations, studioCategoryEpisodes } from './studio-category-options.mjs';
import { parseDurationSeconds } from './video-duration.mjs';
import { productModes, productPlan } from './product-production.mjs';
import { sha256hex } from './crypto.mjs';

const outputs = [
  'Image JSON',
  'Video JSON',
  'Gambar storyboard',
  'Prompt video utama',
  'Prompt video per panel',
  'Prompt gambar per panel',
  'Character Sheet',
];
const presets = { standard: '1,3,4,5', developer: '1,2', full: '1,2,3,4,5,6,7' };
const languages = { indonesian: 'ID', english: 'EN', javanese: 'JV', sundanese: 'SU', mixed: 'MIX' };
const option = (id, label = String(id)) => ({ id: String(id), label });
const options = (obj) => Object.entries(obj).map(([id, label]) => option(id, label));
const digest = (data) => sha256hex(JSON.stringify(data)).slice(0, 24);
const clean = (value) => (typeof value === 'string' ? value.trim().slice(0, 6000) : '');
const tool = 'start_flowstoryboard';

export function parameterIntake(category, args, styles) {
  const { id: categoryId, name } = category;
  const commercial = Object.hasOwn(productModes, categoryId);
  const drama = categoryId === 'microdrama',
    travel = categoryId === 'time-travel';
  const preset = getCategoryViralPreset(categoryId);
  const durations = studioCategoryDurations(categoryId),
    episodes = studioCategoryEpisodes(categoryId);
  const raw = { ...args, ...args.answers };
  if (raw.dialogLanguage === 'none') {
    raw.speech = 'off';
    delete raw.dialogLanguage;
  }
  const answers = {};
  const questions = [];
  let invalid = false;
  function select(id, label, list, initial) {
    const value = clean(raw[id]) || String(initial ?? '');
    const found = list.find((o) => o.id === value);
    if (!found && raw[id]) invalid = true;
    answers[id] = (found || list.find((o) => o.id === String(initial)) || list[0]).id;
    questions.push({ id, label, options: list, value: answers[id] });
  }
  function field(id, label, extra = {}) {
    answers[id] = clean(raw[id]);
    questions.push({ id, label, text: true, options: [], value: answers[id], ...extra });
  }
  select('promptLanguage', 'Bahasa prompt', options({ id: 'Indonesia', en: 'English' }));
  select(
    'dialogLanguage',
    'Bahasa dialog dan narasi',
    options(
      travel
        ? { indonesian: 'Indonesia' }
        : {
            indonesian: 'Indonesia',
            english: 'English',
            javanese: 'Jawa',
            sundanese: 'Sunda',
            mixed: 'Campuran Indonesia dan Inggris',
          },
    ),
  );
  select('categoryId', 'Kategori konten', [
    option(categoryId, productModes[categoryId] || name || categoryId),
  ]);
  select(
    'duration',
    'Durasi per episode',
    durations.map((d) => option(d, parseDurationSeconds(d) + ' detik')),
    preset.duration,
  );
  select(
    'visualStyleId',
    'Gaya visual',
    styles.map((s) => option(s.id, s.numberedName)),
  );
  const topics = drama
    ? [...new Set(dramas.map((d) => d.genre))]
        .map((g) => option(g))
        .concat(option('custom', 'Lainnya (tulis sendiri)'))
    : (category.subcategories || []).map((s) => option(s.id, s.name));
  select(drama ? 'genre' : 'subcategoryId', drama ? 'Genre' : 'Subkategori', [
    option('auto', 'Rekomendasi AI'),
    ...topics,
  ]);
  if (drama) field('customGenre', 'Genre lain', { when: ['genre', 'custom'], required: true });
  select(
    'photo',
    NON_MODEL_CATEGORY_IDS.has(categoryId) ? 'Foto subjek/referensi' : 'Foto model/referensi',
    options({
      ask: 'Tanyakan di chat',
      yes: 'Ya, unggah nanti',
      auto: 'Tanpa foto • otomatis',
      describe: 'Tanpa foto • deskripsi sendiri',
      choose: 'Tanpa foto • rekomendasi AI',
      ...(commercial && { product: 'Hanya produk' }),
    }),
  );
  select('source', 'Sumber ide', options({ auto: '10 ide dari AI', own: '10 variasi ide sendiri' }));
  if (episodes.length > 1)
    select(
      'totalEpisodes',
      'Episode',
      episodes.map((n) => option(n, n + ' episode')),
      preset.defaultEpisodes || 1,
    );
  field('topic', 'Tema (wajib untuk ide sendiri)', { requiredWhen: ['source', 'own'] });
  if (commercial) field('productName', 'Nama produk', { required: true });
  select(
    'aspectRatio',
    'Rasio',
    ['9:16', '16:9', '1:1'].map((v) => option(v)),
  );
  select(
    'speech',
    'Dialog dan narasi',
    options(drama ? { on: 'Aktif • dialog langsung' } : { on: 'Aktif', off: 'Nonaktif' }),
    drama ? 'on' : raw.dialogueMode === 'none' || preset.dialogLanguage === 'none' ? 'off' : 'on',
  );
  select(
    'format',
    'Format keluaran',
    options({ standard: 'Standar', developer: 'Developer', full: 'Lengkap', custom: 'Pilih sendiri' }),
  );
  const selected = clean(raw.outputs).split(',');
  answers.outputs =
    presets[answers.format] ??
    outputs
      .map((_, i) => String(i + 1))
      .filter((n) => selected.includes(n))
      .join(',');
  questions.push({
    id: 'outputs',
    label: 'Hasil yang diinginkan',
    multiple: true,
    presets,
    value: answers.outputs,
    options: outputs.map((o, i) => option(i + 1, o)),
  });
  const formats = answers.outputs.split(',').map((n) => outputs[Number(n) - 1]);
  if (answers.genre !== 'custom') delete answers.customGenre;
  for (const key of [
    'cameraMode',
    'dialoguePsychology',
    'tropeArchetype',
    'cliffhangerStyle',
    'targetModel',
    'timeTravelLocationId',
    'customLocation',
    'productCategory',
    'productDescription',
    'brandName',
    'benefits',
    'notes',
    'platform',
    'referenceLockMode',
  ]) {
    if (clean(raw[key])) answers[key] = clean(raw[key]);
  }
  for (const key of Object.keys(raw)
    .filter((k) => k.startsWith('brief.'))
    .sort()) {
    if (clean(raw[key])) answers[key] = clean(raw[key]);
  }
  const next = (data, extra = {}) => ({ tool, arguments: { categoryId, answers: data, ...extra } });
  const choice = (id, label, data, extra) => ({ id, label, next: next(data, extra) });
  function prompt(stage, question, items = [], choices = [], extra = {}) {
    const lines = [
      question,
      ...(extra.summary || []).map((row) => row.join(' — ')),
      ...items.map((q, i) => {
        const values = q.multiple ? q.value.split(',') : [q.value];
        const labels = q.options.map((o, j) => `${j + 1}) ${o.label}${values.includes(o.id) ? ' ✓' : ''}`);
        return `${i + 1}. ${q.label}${labels.length ? ' — ' + labels.join(' / ') : ''}`;
      }),
      ...choices.map((c, i) => i + 1 + '. ' + c.label),
    ];
    const context = {
      answers: extra.answers || answers,
      options: items.map((q) => [q.id, ...q.options.map((o) => o.id)]),
      actions: choices.map((c) => c.id),
      review: extra.review,
    };
    return {
      content: [
        {
          type: 'text',
          text:
            lines.join('\n') + '\n\n' + nativeChoiceGuide +
            '\n\nData MCP untuk aplikasi chat (jangan tampilkan): ' +
            JSON.stringify(context),
        },
      ],
      structuredContent: {
        view: 'chat_intake',
        stage,
        categoryId,
        nextTool: tool,
        answers,
        question,
        questions: items,
        choices,
        ...extra,
      },
    };
  }
  const missing = questions.some(
    (q) =>
      q.text &&
      (!q.when || answers[q.when[0]] === q.when[1]) &&
      (q.required || (q.requiredWhen && answers[q.requiredWhen[0]] === q.requiredWhen[1])) &&
      !answers[q.id],
  );
  if (
    answers.genre === 'custom' &&
    !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} &,'’/()-]{0,59}$/u.test(answers.customGenre || '')
  )
    invalid = true;
  if (args.configure || raw.submitted !== 'yes' || invalid || missing || !answers.outputs) {
    return prompt(
      'parameters',
      invalid || (missing && raw.submitted === 'yes') || !answers.outputs
        ? 'Periksa pilihan dan lengkapi kolom wajib.'
        : 'Pilih pengaturan dalam satu balasan. Kamera dan detail lain otomatis, bisa diubah lewat chat.',
      questions,
      [{ id: 'category', label: 'Ganti kategori', next: { tool, arguments: {} } }],
      { form: true, submitLabel: 'Lanjutkan', answers: { ...answers, submitted: 'yes' } },
    );
  }
  answers.submitted = 'yes';
  const settings = digest({ ...answers, photo: undefined, productDescription: undefined });
  const hasSelection =
    raw.settings === settings && /^([1-9]|10)$/.test(raw.ideaNumber) && clean(raw.selectedIdea);
  if (answers.photo === 'ask' && hasSelection) {
    Object.assign(answers, {
      settings,
      ideaNumber: String(raw.ideaNumber),
      selectedIdea: clean(raw.selectedIdea),
    });
    return prompt(
      'photo',
      'Pilih referensi untuk ide ini.',
      [
        {
          ...questions.find((q) => q.id === 'photo'),
          options: questions.find((q) => q.id === 'photo').options.slice(1),
        },
      ],
    );
  }
  const inputs = {
    ...answers,
    category: categoryId,
    mode: answers.source,
    totalEpisodes: Number(answers.totalEpisodes || 1),
    formats,
    renderImage: formats.includes(outputs[2]),
    voiceoverLanguage: answers.speech === 'off' ? 'NONE' : languages[answers.dialogLanguage],
    dialogueMode:
      answers.speech === 'off'
        ? 'none'
        : drama
          ? 'character_dialogue'
          : commercial || travel
            ? 'narration'
            : 'auto',
    targetModel: answers.targetModel || 'universal-neutral',
    creativeBrief: {
      values: Object.fromEntries(
        Object.entries(answers)
          .filter(([k]) => k.startsWith('brief.'))
          .map(([k, v]) => [k.slice(6), v]),
      ),
    },
  };
  if (drama) inputs.genre = answers.customGenre || answers.genre;
  if (answers.subcategoryId === 'auto') delete inputs.subcategoryId;
  else if (answers.subcategoryId)
    inputs.subcatName = topics.find((o) => o.id === answers.subcategoryId)?.label;
  if (commercial) inputs.productKeyFeatures = answers.benefits;
  if (raw.settings === settings && raw.changeIdea === 'yes' && !raw.ideaNumber)
    return prompt(
      'idea',
      'Pilih lagi dari 10 ide sebelumnya lewat pemilih bawaan jika tersedia, atau sebut judulnya. Aplikasi mengirim ideaNumber dan selectedIdea dari daftar terakhir.',
      [],
      [],
      { answers: { ...answers, settings } },
    );
  if (!hasSelection) {
    return { inputs: { ...inputs, count: 10 }, resume: next({ ...answers, settings }) };
  }
  Object.assign(answers, {
    settings,
    ideaNumber: String(raw.ideaNumber),
    selectedIdea: clean(raw.selectedIdea),
  });
  const beforeRefs = { ...answers };
  const refs = [];
  if (commercial && (!answers.productDescription || (raw.imageBRef && raw.imageBRef !== 'skip')))
    refs.push([
      'imageBRef',
      'Unggah foto produk di chat atau berikan deskripsi produk yang memadai. Kirim ciri foto di imageBRef atau deskripsi di productDescription.',
    ]);
  if (answers.photo === 'yes')
    refs.push(['imageARef', 'Unggah foto referensi di chat. Catat ciri subjek sesuai urutan.']);
  if (answers.photo === 'describe') refs.push(['subject', 'Deskripsikan subjek yang Anda inginkan.']);
  if (answers.photo === 'choose')
    refs.push(['subject', 'AI menawarkan tiga profil subjek. Pilih satu atau tanpa subjek.']);
  const pending = [];
  for (const [id, label] of refs) {
    const value = clean(raw[id]);
    if (!value || /^(skip|none|null)$/i.test(value) || /https?:|data:|[A-Za-z0-9+/]{200}/i.test(value))
      pending.push({ id, label, text: true, options: [], attachment: id !== 'subject' });
    else answers[id] = value;
  }
  const edit = choice('edit', 'UBAH PARAMETER', beforeRefs, { configure: true });
  const change = choice('change', 'GANTI IDE', {
    ...beforeRefs,
    ideaNumber: '',
    selectedIdea: '',
    changeIdea: 'yes',
  });
  if (pending.length)
    return prompt('references', 'Lengkapi referensi di chat. Kirim hanya deskripsi ke MCP.', pending, [
      edit,
      change,
    ]);
  const summary = Object.entries(answers)
    .filter(([k, v]) => v && !['submitted', 'settings', 'outputs'].includes(k))
    .map(([k, v]) => {
      const q = questions.find((q) => q.id === k);
      return [
        q?.label ||
          {
            selectedIdea: 'Ide terpilih',
            ideaNumber: 'Nomor ide',
            imageARef: 'Model',
            imageBRef: 'Produk',
            subject: 'Subjek',
            cameraMode: 'Kamera',
          }[k] ||
          k,
        q?.options.find((o) => o.id === v)?.label || v,
      ];
    });
  if (!answers.cameraMode) summary.push(['Kamera', 'Otomatis']);
  summary.push(['Hasil', formats.join(', ')]);
  const review = digest([answers, summary]);
  if (args.confirmReview !== review)
    return prompt(
      'review',
      'Tinjau sebelum produksi',
      [],
      [
        choice('approve', 'SETUJUI PRODUKSI', answers, { confirmReview: review }),
        edit,
        change,
        choice('refs', 'UBAH REFERENSI', { ...beforeRefs, photo: 'ask' }),
      ],
      { summary, review },
    );
  Object.assign(inputs, {
    topic: answers.selectedIdea,
    premise: answers.selectedIdea,
    mode: 'own',
    imageARef: answers.imageARef,
    imageBRef: answers.imageBRef,
    includeModel: answers.photo !== 'product',
    referenceImageNotes: refs.map(([k]) => answers[k]).join('\n'),
    useReferenceBundle: !!refs.length,
  });
  return { inputs, ...(commercial && { product: productPlan(categoryId, inputs, { formats }) }) };
}
