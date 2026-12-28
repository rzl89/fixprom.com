// Adapt the provider's own scenes. Never invent a script when the response is empty.
const list = (x) => (Array.isArray(x) ? x : []);
const string = (...items) => items.find((x) => typeof x === 'string' && x.trim())?.trim() || '';
const fields = (s, keys) => Object.fromEntries(keys.split(' ').map((k) => [k, string(s[k])]));
function splitLine(t) {
  let words = t.line.split(/\s+/);
  const parts = [];
  while (words.length > 14) {
    let n = 14;
    while (n > 6 && !/[.!?,…]$/.test(words[n - 1])) n--;
    parts.push({ ...t, line: words.splice(0, n === 6 ? 14 : n).join(' ') });
    t = { ...t, gesture: '' };
  }
  return [...parts, { ...t, line: words.join(' ') }];
}

function expand(rows, count, drama) {
  const source = rows.slice();
  for (let i = 0; rows.length < count; i++) {
    const row = source[i % source.length];
    const index = rows.indexOf(row);

    const reaction = string(row.reaction, row.action);
    const turns = drama && row.turns.length > 1 ? row.turns.splice(Math.ceil(row.turns.length / 2)) : [];
    const insert = {
      ...row,
      action: reaction,
      englishAction: 'Detail shot following the same movement. ' + row.englishAction,
      camera: drama ? 'Close-up' : row.camera,
      turns,
      dialogue: '',
      voiceoverLine: '',
      narration: '',
      voiceover: '',
      transition: row.transition,
      endCard: row.endCard,
      sfx: '',
      englishSfx: '',
      vfx: '',
    };
    row.transition = '';
    row.endCard = '';
    rows.splice(index + 1, 0, insert);
  }
}

export function fitDrama(input, count, previous) {
  input = input?.storyboard || (input?.script?.scenes && input.script) || input;
  const characters = list(input?.characters)
    .filter((c) => string(c?.name))
    .map((c) => ({ ...c, name: c.name.trim() }));
  const cast = new Map(
    [...list(previous?.lockedCharacters), ...characters].map((c) => [string(c?.name).toLowerCase(), c]),
  );
  const scenes = [];
  for (const s of list(input?.scenes ?? input?.panels)) {
    if (!s) continue;
    const beats = [];
    for (const b of list(s.beats).length ? s.beats : [s]) {
      if (!b) continue;
      const turns = [];
      for (const t of list(b.turns).length ? b.turns : [{ speaker: b.dialogueSpeaker, line: b.dialogue }]) {
        const line = string(t?.line, t?.text, t).replace(/^(?:\[[^\]]+\]\s*)+/, '');
        if (!line) continue;
        const name = string(
          t?.speaker,
          b.dialogueSpeaker,
          characters[0]?.name,
          previous?.lockedCharacters?.[0]?.name,
          'Tokoh',
        );
        const key = name.toLowerCase();
        if (!cast.has(key)) cast.set(key, { name, englishAnchor: name });
        turns.push(...splitLine({ speaker: cast.get(key).name, line, ...fields(t, 'gesture delivery') }));
      }
      const action = string(
        b.action,
        b.visualDescription,
        b.summary,
        b.englishAction,
        b.reaction,
        s.action,
        turns[0]?.gesture,
        turns[0]?.speaker,
      );
      if (!action) continue;
      beats.push({
        ...fields(b, 'camera reaction transition endCard englishSfx sfx vfx directionEn'),
        action,
        englishAction: string(b.englishAction, action),
        turns,
        props: list(b.props).filter((x) => typeof x === 'string'),
        state: string(b.state, b.script?.state, action),
        visibleCharacters: list(b.visibleCharacters).filter((x) => typeof x === 'string'),
        pauseSeconds: Math.max(0, Math.min(10, Number(b.pauseSeconds) || 0)),
      });
    }
    if (beats.length)
      scenes.push({
        title: string(s.title, s.script?.title, s.beatTitle, input.title, 'Adegan'),
        place: string(s.place, s.location?.description, input.worldBible?.name, previous?.lockedLocationName),
        time: string(s.time, s.location?.timeOfDay, input.worldBible?.timeOfDay),
        beats,
      });
  }
  if (!scenes.length) throw new Error('Penyedia AI tidak mengirim adegan. Coba lagi tanpa mengubah proyek.');
  let remaining = count - scenes.reduce((n, s) => n + s.beats.length, 0);
  for (let i = 0; remaining > 0; i++, remaining--) {
    const beats = scenes[i % scenes.length].beats;
    expand(beats, beats.length + 1, true);
  }
  return { ...input, characters: [...cast.values()].filter((c) => c?.name), scenes };
}

export function fitScenes(input, count) {
  const rows = list(input?.scenes ?? input?.panels)
    .filter(Boolean)
    .map((s) => {
      const action = string(
        s.englishAction,
        s.action,
        s.visualDescription,
        s.summary,
        s.description,
        s.prompt,
        s.dialogue,
        s.voiceoverLine,
      );
      return { ...s, action: string(s.action, action), englishAction: action };
    })
    .filter((s) => s.englishAction);
  if (!rows.length) throw new Error('Penyedia AI tidak mengirim adegan yang bisa ditampilkan.');
  expand(rows, count, false);
  const scenes = Array.from({ length: count }, (_, i) => {
    const group = rows.slice(
      Math.floor((i * rows.length) / count),
      Math.floor(((i + 1) * rows.length) / count),
    );
    const row = { ...group[0], sceneNumber: i + 1 };
    if (group.length > 1)
      for (const k of [
        'englishAction',
        'action',
        'summary',
        'dialogue',
        'voiceoverLine',
        'narration',
        'voiceover',
      ]) {
        const values = group.map((s) => string(s[k])).filter(Boolean);
        if (values.length) row[k] = values.join(' ');
      }
    return row;
  });
  return { ...input, scenes };
}
