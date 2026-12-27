const genres = {
  Romansa: 'Tunjukkan rasa lewat hal kecil yang sengaja disembunyikan. Ubah makna satu ucapan lewat tindakan.',
  'Drama keluarga': 'Jaga panggilan keluarga. Biarkan keputusan hari ini membongkar janji lama.',
  Misteri: 'Tanam petunjuk yang bisa dilihat. Bukti kedua mengubah tafsir bukti pertama.',
  Thriller: 'Persempit waktu dan jalan keluar. Pilihan aman ternyata sudah diperhitungkan lawan.',
  Komedi: 'Bangun salah paham masuk akal. Beri jeda sebelum lelucon berbalik mengenai pelakunya.',
  Horor: 'Ulangi bunyi atau gerak kecil dengan satu perbedaan yang mengusik. Tahan sumbernya.',
  'Balas dendam': 'Setiap balasan punya harga. Tunjukkan saat pihak lawan tahu rencananya.',
  Fantasi: 'Perlihatkan aturan kekuatan dan akibat ketika batasnya dilanggar.',
  Perselingkuhan: 'Biarkan detail keseharian membantah alibi. Tahan reaksi pihak yang ketahuan.',
  'Kekayaan dan kekuasaan': 'Perubahan kendali terlihat dari siapa yang mendadak berani menolak.',
  'Drama sosial': 'Benturkan dua kebutuhan nyata. Tunjukkan dampak pilihan pada orang lain.',
  Religi: 'Tunjukkan dilema lewat pilihan pribadi dan konsekuensinya. Hindari khotbah.',
  'Action & Fight': 'Kalimat singkat di sela napas. Jaga arah serangan, cedera, senjata dan jarak. Balikkan keunggulan lewat aksi.',
  'Crime & Gangster': 'Gunakan ancaman tersirat. Satu tindakan mengungkap loyalitas ganda.',
  Survival: 'Tekanan fisik nyata, perintah pendek, respons sambil bekerja. Setiap upaya mengubah peluang selamat. Hindari unsur gaib kecuali diminta.',
  'Historical & Kingdom': 'Hormati zaman dan hierarki. Perubahan sapaan atau pelanggaran adat membawa konsekuensi.',
  'Science Fiction': 'Tunjukkan aturan teknologi lewat penggunaan. Anomali kecil menantang asumsi tokoh.',
  Supernatural: 'Tanam aturan fenomena gaib. Biarkan satu pengecualian menyentuh hubungan pribadi.',
};

export function scriptRules(brief, seconds, count, episode, total) {
  const key = Object.keys(genres).find(g => String(brief).toLowerCase().includes('genre — ' + g.toLowerCase()));
  const groups = Math.min(count, Math.max(2, Math.round(seconds / 18)));
  const shots = seconds <= 30 ? '5–8' : seconds <= 60 ? '8–14' : seconds <= 90 ? '12–20' : seconds <= 120 ? '16–26' : '24–36';
  return [
    key ? key + ' — ' + genres[key] : 'Ikuti genre dan dunia dalam premis. Sesuaikan sumber tekanan, ritme bicara dan jenis kejutan.',
    'Aturan genre ini menggantikan pola konflik generik. Jangan memaksakan musuh, perebutan kuasa atau penghinaan publik. Bedakan ritme, tujuan, rahasia dan batas pengetahuan tiap tokoh.',
    'Mulai dengan aksi mendesak dalam 3 detik. Bangun sebab, upaya, akibat, respons, lalu pengungkapan yang sudah punya petunjuk. Sisipkan reaksi fisik di antara balasan.',
    'Pertahankan ' + count + ' panel. Kelompokkan panel berurutan menjadi sekitar ' + groups + ' adegan dramatik sesuai perubahan tujuan atau bahaya. Ulangi judul persis selama satu adegan. Satu adegan percakapan mencakup beberapa giliran yang saling menanggapi, satu pembicara per panel. Targetkan ' + shots + ' pengambilan gambar termasuk sisipan detail atau reaksi tanpa ucapan dalam durasi panel. Variasikan sesuai aksi dan jumlah tokoh. Tuliskan sisipan pada insert dan directionEn. Jangan menambah panel atau memotong kalimat.',
    'Add a script object to EVERY scenes[] item. Indonesian fields: title (short scene heading without number), delivery (intonation and gesture), camera (framing and movement), insert (optional silent reaction or detail within this shot), sfx (specific audible cue), vfx (visible change of light, weather or focus), transition, endCard (optional final editing text only), state (physical positions, injury, clothing, weather, equipment and weapon ownership, emotion, knowledge, unfinished action). Also supply directionEn in English for video, matching the delivery, insert, effect and transition. Mirror sfx in englishSfx and visible details in englishAction. Never speak directions or render endCard into footage.',
    episode < total
      ? 'Akhiri dengan dialog pemicu dan aksi mengejutkan yang masuk akal. Beri ruang reaksi, efek suara, efek visual dan transisi tepat sebelum jawaban. Variasikan jenis cliffhanger dari episode sebelumnya. Pilih potong ke hitam, dialog terakhir, atau kartu BERSAMBUNG… dengan pertanyaan spesifik bila cocok.'
      : 'Tuntaskan konflik utama di layar. Kejutan tambahan hanya bila sudah disiapkan. Tutup dengan reaksi, bunyi dan perubahan visual yang sesuai. Kosongkan endCard dan jangan menjanjikan episode lanjutan.',
  ].join('\n');
}

const clean = v => typeof v === 'string' ? v.trim().replace(/\s+/g,' ') : '';
export function shotNotes(raw, last, continuing) {
  const values = {};
  for (const key of ['title','delivery','camera','insert','sfx','vfx','transition','state','directionEn','endCard'])
    values[key] = clean(raw?.[key]).slice(0,500);
  if (!last || !continuing) values.endCard = '';
  if (last) {
    values.transition ||= continuing ? 'CUT TO BLACK' : 'Gambar perlahan memudar';
    values.vfx ||= 'Fokus bergeser ke ekspresi terakhir';
    values.directionEn ||= continuing ? 'Hold the reaction, let the ambience drop and cut to black.' : 'Hold the final reaction and fade out.';
  }
  return values;
}

export function formatScript({ title, episode, total, seconds, characters, scenes }) {
  const output = [title, 'Episode ' + episode + ' dari ' + total + '  •  ' + seconds + ' detik', '',
    'TOKOH', ...characters.map(c => [c.name,c.role].filter(Boolean).join(' — '))];
  const groups = [];
  const step = seconds / scenes.length;
  const clock = i => {
    const sec = Math.round(i * step);
    return [Math.floor(sec / 60), sec % 60].map(n => String(n).padStart(2,'0')).join(':');
  };
  scenes.forEach((s,i) => {
    const heading = clean(s.script?.title);
    if (!i || (heading ? heading !== groups.at(-1).title : i % 2 === 0))
      groups.push({title: heading || s.beatTitle || s.location?.name || 'Adegan', start:i, shots:[]});
    groups.at(-1).shots.push(s);
  });
  groups.forEach(({title,start,shots},i) => {
    output.push('', 'ADEGAN ' + (i+1) + ' — ' + title.toUpperCase(), clock(start) + ' – ' + clock(start+shots.length));
    for (const s of shots) {
      const notes = s.script || {};
      const line = clean(s.dialogue);
      const prefix = line.match(/^([^:]{1,64}):\s*/);
      const speaker = s.dialogueSpeaker || prefix?.[1] || '';
      const speech = line.slice(prefix?.[0].length || 0).replace(/^["“]|["”]$/g,'');
      const delivery = notes.delivery || s.emotion;
      output.push('', 'Visual — ' + (s.action || s.characterActions || s.summary || s.englishAction || ''));
      const camera = notes.camera || [s.camera?.shot,s.camera?.movement].filter(Boolean).join(', ');
      if (camera) output.push('Kamera — ' + camera);
      if (speech) output.push('', speaker.toUpperCase() + (delivery ? ' (' + delivery + ')' : ''), '“' + speech + '”');
      if (notes.insert) output.push('', 'Sisipan — ' + notes.insert);
      if (s.reaction && s.reaction !== notes.insert && !s.reaction.startsWith('Reaksi ekspresif yang alami')) output.push('', s.reaction);
      if (notes.sfx || s.englishSfx) output.push('SFX — ' + (notes.sfx || s.englishSfx));
      if (notes.vfx) output.push('VFX — ' + notes.vfx);
      if (notes.transition) output.push('Transisi — ' + notes.transition);
      if (notes.endCard && episode < total) output.push('', 'TEKS PENUTUP • Tambahkan saat penyuntingan', notes.endCard);
    }
  });
  return output.join('\n');
}

// Keep revisions inside the same request, before any reservation or debit.
export async function repairScript({ draft, inspect, revise, remaining }) {
  let issues = [];
  let lastDraft;
  let repeats = 0;
  while (true) {
    const result = await inspect(draft);
    if (result.package) return result;
    issues = result.issues;
    const fingerprint = JSON.stringify([draft,issues]);
    repeats = fingerprint === lastDraft ? repeats + 1 : 0;
    if (remaining() < 25000 || repeats >= 2) return { issues };
    lastDraft = fingerprint;
    draft = await revise(draft, issues);
  }
}

export function scriptIssues(draft, count) {
  const cast = Array.isArray(draft?.characters) ? draft.characters : [];
  const scenes = Array.isArray(draft?.scenes) ? draft.scenes : [];
  const issues = [];
  if (new Set(cast.map(c => clean(c?.name).toLowerCase()).filter(Boolean)).size < 2 ||
      cast.some(c => !clean(c?.name) || clean(c?.clothing).length < 16))
    issues.push('Lengkapi dua sampai empat nama berbeda dan deskripsi pakaian spesifik minimal 16 karakter per tokoh.');
  if (scenes.length !== count || scenes.some(s => !clean(s?.englishAction)))
    issues.push('Lengkapi ' + count + ' panel berurutan dengan englishAction konkret.');
  return issues;
}
