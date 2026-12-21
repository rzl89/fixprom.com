export const lines = [
  ['Darman', 'Darman merobek kartu akses Rani.', 'Kamu gak boleh masuk!'],
  ['Rani', 'Rani menahan pintu.', 'Pak, saya harus periksa berkas ini.'],
  ['Sinta', 'Sinta memegang lengan Darman.', 'Pak, biar Rani periksa dulu.'],
  ['Darman', 'Darman menutup map.', 'Buat apa? Kamu gak punya bukti.'],
  ['Rani', 'Rani membuka lagi map itu.', 'Pak, ini tanda tangan Bapak, kan?'],
  ['Darman', 'Darman menunjuk tanda tangan kedua.', 'Iya, tapi coba lihat yang di bawahnya.'],
  ['Rani', 'Rani menatap Sinta.', 'Sin, kok kamu ikut tanda tangan?'],
  ['', 'Sinta menunduk dan meremas ujung bajunya.', ''],
];
export const beats = lines.map(
  ([name, action, line]) => action + (line ? ' — ' + name + ': “' + line + '”' : ''),
);
export const panels = lines.map(([dialogueSpeaker, , dialogue], i) => ({
  sceneNumber: i + 1,
  dialogueSpeaker,
  dialogue,
  replyToPanel: i,
  reactionOnly: !dialogue,
}));
