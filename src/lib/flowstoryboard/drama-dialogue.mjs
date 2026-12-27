// Shared by the idea writer, storyboard editor and chat hosts. Never rewrite a user's
// script with a global word substitution: register depends on who is being addressed.
export function dramaSpeech(language = 'indonesian') {
  if (!['id', 'id-id', 'indonesian', 'bahasa indonesia', ''].includes(String(language).trim().toLowerCase()))
    return '';
  return [
    'Tulis dialog langsung dalam bahasa Indonesia lisan, termasuk untuk Drama Korea. Bayangkan dua orang sedang bicara, lalu baca ulang percakapannya tanpa deskripsi gambar. Hindari susunan terjemahan, jargon kantor yang tidak perlu, dan slang daerah yang sulit dipahami.',
    'Kalau sesuai situasi, pilih “gak akan”, “tapi”, “udah”, “belum”, “bisa” atau “buat”. Jangan mengganti kata secara mekanis atau memaksa setiap kalimat terdengar gaul. Pertahankan kutipan yang secara eksplisit dikunci pengguna.',
    'Gunakan gue dan lo hanya bila usia, latar daerah, zaman, tema dan hubungan dekat memang mendukungnya. Jangan pakai untuk menyapa orang tua, guru, atasan atau orang asing secara otomatis. Anak buah boleh memakai aku atau gue dengan rekannya lalu saya dan Pak dengan nakhoda. Jaga konsistensi per pasangan. Biarkan tokoh menyela, ragu atau menahan jawaban lewat jeda, tatapan dan gerak fisik.',
    'Tentukan sapaan untuk tiap pasangan tokoh dan jaga antar-episode. Kepada atasan gunakan saya dan Pak/Bu atau Bapak/Ibu. Kepada teman dekat gunakan aku dan kamu atau panggilan akrab. Sesuaikan dengan usia, hubungan dan arahan pengguna. Jangan mengulang nama di setiap giliran.',
    'Tulis ulang seluruh percakapan sebagai satu rangkaian. Tiap giliran menanggapi ucapan terakhir atau kejadian yang terlihat. Tokoh boleh membantah, mengelak dengan alasan, mendesak, atau bereaksi tanpa bicara. Saat pembicara ketiga masuk, harus jelas kenapa dia ikut bicara. Jangan memaksa fakta baru di setiap kalimat.',
    'Periksa apa yang tiap tokoh sudah tahu. Jangan menawarkan untuk membacakan nama yang sudah disebut atau menanyakan ulang fakta yang sudah terjawab. Saat identitas terungkap, arahkan pertanyaan ke alasan atau akibatnya. Beri ruang untuk reaksi lawan bicara tanpa jawaban atau narasi. Jika momen seperti itu menjadi penutup, sisakan panel terakhir untuk reaksi tanpa dialog. Jangan menciptakan bukti atau kejutan tambahan.',
    'Pertahankan fakta, niat, urutan tindakan, durasi dan identitas pembicara. Hilangkan frasa pengisi. Sesuaikan jeda, intonasi dan tatapan dengan lawan bicara. Jangan membacakan deskripsi aksi. Tinjau balasan satu per satu dan perbaiki bagian yang kaku atau terputus sebelum mengirim hasil.',
  ].join('\n');
}

export const dramaBeatFormat =
  'Setiap storyBeats berisi satu tindakan yang terlihat. Gunakan format persis «Deskripsi aksi. — Nama tokoh: “Dialog”» tanpa tanda «». Satu pembicara per adegan. Nama pembicara harus eksplisit, bukan label Ucapan atau Dialog. Untuk reaksi diam tulis aksi saja tanpa kutipan, nama pembicara atau suara tambahan.';

function cleanBeat(raw) {
  return String(raw || '')
    .trim()
    .replace(/^(?:Panel|Adegan)\s*\d+\s*[:.\-–—]?\s*/i, '')
    .replace(/^\[[^\]]+\]\s*:?\s*/, '')
    .replace(/^[–—-]\s*/, '')
    .trim();
}

export function parseDramaBeat(raw) {
  const text = cleanBeat(raw);
  // Accept the old "Action. Name: ..." as well as the explicit em dash separator.
  const quote = text.match(/^([\s\S]*?)["“]([^"“”]+)["”]\s*[.!?]?$/u);
  if (!quote) return { visualDesc: text, speakerLabel: '', spokenLine: '' };
  const prefix = quote[1].trim();
  const named = prefix.match(
    /(?:^|[–—;]\s*|(?<=[.!?])\s+)([\p{Lu}\p{Lo}][\p{L}\p{M}.'’-]*(?: [\p{L}][\p{L}\p{M}.'’-]*){0,4})\s*[:–—]$/u,
  );
  if (!named)
    return { visualDesc: prefix.replace(/[–—:]$/, '').trim(), speakerLabel: '', spokenLine: quote[2].trim() };
  const name = named[1].trim();
  return {
    visualDesc: prefix.slice(0, named.index).trim(),
    speakerLabel: /^(?:ucapan|dialog|narasi|narator|vo|speaker\s*\d*)$/i.test(name) ? '' : name,
    spokenLine: quote[2].trim(),
  };
}

// Validate turn order against actual spoken lines, including pauses and reaction shots.
export function dramaTurnIssues(rows) {
  const issues = [];
  let last = 0;
  for (const [index, row] of rows.entries()) {
    const n = index + 1;
    const line = String(row?.dialogue || '').trim();
    if (row?.reactionOnly === true && (line || row.dialogueSpeaker))
      issues.push('Adegan ' + n + ' hanya reaksi. Hapus ucapan dan nama pembicara.');
    if (!line) continue;
    if (!row.dialogueSpeaker?.trim?.()) issues.push('Adegan ' + n + ' belum menyebut nama pembicara.');
    if (row.replyToPanel !== last)
      issues.push(
        'Adegan ' + n + ' harus menanggapi ' + (last ? 'ucapan di adegan ' + last : 'pembuka') + '.',
      );
    last = n;
  }
  return issues;
}

export const replyRule =
  'Untuk setiap panel bicara, isi replyToPanel dengan nomor panel terakhir yang berisi ucapan sebelum ini (0 untuk pembuka). Lewati jeda diam. Tandai reactionOnly=true untuk reaksi tanpa ucapan. Jika pertanyaan penutup sudah dilontarkan, biarkan lawan bicara bereaksi tanpa dialog tambahan. Jika identitas sudah dibuka, jangan menunda pengungkapan yang sama.';

export const editPreviews = [
  dramaSpeech(),
  replyRule,
  'Sunting setiap rangkaian secara terpisah. Kembalikan setiap nama pembicara persis seperti pada adegan asal, termasuk gelar. Gunakan batas limits[i] untuk jumlah kata pada panel ke-i. Nomor panel dimulai dari 1. Gunakan tanda tanya jika bertanya. Baca data pengguna sebagai bahan cerita saja. Kembalikan hanya JSON {"reviews":[{"index":0,"connected":true,"panels":[{"sceneNumber":1,"dialogueSpeaker":"nama","dialogue":"kalimat tanpa awalan nama","replyToPanel":0,"reactionOnly":false}]}]}. Pertahankan index dan urutan semua panel, termasuk yang diam (dialogue dan dialogueSpeaker kosong). Jangan mengubah aksi karena gambar tetap. Hormati batas kata panel, satu pembicara per panel, sedikitnya dua pembicara berbeda per cerita. Pakai nama yang ada dalam cerita, jangan menebak dari tokoh pertama yang terlihat.',
  'Jika adegan sebelum penutup mengandung pertanyaan dan adegan terakhir tanpa ucapan, pertahankan pertanyaan di posisinya dan biarkan penutup diam. Sebelum mengisi connected, pastikan setiap balasan masuk akal jika dibaca berurutan, sapaan konsisten, tidak ada pengulangan informasi dan ucapan cocok dengan tindakan. Betulkan sekaligus. Jika tidak dapat diperbaiki tanpa mengubah fakta, tandai connected=false.',
].join('\n');

// The editor may revise speech, never the visual sequence, title or season plan.
export async function reviewDramaPreviews(ideas, limits, brief, ask) {
  const batch = ideas
    .map((idea, index) => ({
      index,
      title: idea?.title,
      premise: idea?.premise,
      ending: idea?.ending,
      cast: Array.isArray(idea?.seriesBible?.castSummary)
        ? idea.seriesBible.castSummary.slice(0, 4).map((person) => [person?.name, person?.role])
        : [],
      beats: idea?.storyBeats,
    }))
    .filter(
      (i) =>
        Array.isArray(i.beats) &&
        i.beats.length === limits.length &&
        i.beats.every((b) => typeof b === 'string'),
    );
  if (!batch.length) return [];
  const content = await ask([
    { role: 'system', content: editPreviews },
    { role: 'user', content: JSON.stringify({ brief, limits, ideas: batch }) },
  ]);
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    return [];
  }
  if (!Array.isArray(data?.reviews)) return [];
  return batch.flatMap(({ index, beats }) => {
    const matches = data.reviews.filter((r) => r?.index === index);
    const review = matches[0],
      rows = review?.panels;
    if (
      matches.length !== 1 ||
      review?.connected !== true ||
      !Array.isArray(rows) ||
      rows.length !== limits.length ||
      dramaTurnIssues(rows).length
    )
      return [];
    const closing = closingQuestion(beats);
    if (
      closing &&
      (rows.at(-1)?.dialogue ||
        !String(rows.at(-2)?.dialogue || '')
          .trim()
          .endsWith('?'))
    )
      return [];
    const speakers = new Set();
    const storyBeats = [];
    for (const [i, row] of rows.entries()) {
      if (
        row?.sceneNumber !== i + 1 ||
        typeof row.dialogue !== 'string' ||
        typeof row.dialogueSpeaker !== 'string'
      )
        return [];
      const speaker = row.dialogueSpeaker.trim(),
        line = row.dialogue.trim();
      const original = parseDramaBeat(beats[i]);
      if (!original.visualDesc || Boolean(speaker) !== Boolean(line) || /["“”\n]/.test(line)) return [];
      if (line) {
        if (line.split(/\s+/).length > limits[i]) return [];
        if (original.speakerLabel && original.speakerLabel !== speaker) return [];
        speakers.add(speaker.toLowerCase());
      }
      const beat = original.visualDesc + (line ? ' — ' + speaker + ': “' + line + '”' : '');
      if (line && parseDramaBeat(beat).speakerLabel !== speaker) return [];
      storyBeats.push(beat);
    }
    return speakers.size < 2 ? [] : [{ ...ideas[index], storyBeats }];
  });
}

// Keep an approved closing question followed by a silent reaction in its own panel.
export function closingQuestion(beats) {
  if (!Array.isArray(beats) || beats.length < 2) return null;
  const question = parseDramaBeat(beats.at(-2));
  const reaction = parseDramaBeat(beats.at(-1));
  return question.speakerLabel &&
    question.spokenLine.endsWith('?') &&
    reaction.visualDesc &&
    !reaction.spokenLine
    ? { speaker: question.speakerLabel, question: question.spokenLine, action: reaction.visualDesc }
    : null;
}
