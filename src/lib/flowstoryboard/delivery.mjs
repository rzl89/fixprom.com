// Adapt the provider's own scenes. Never invent a script when the response is empty.
const list = (x) => (Array.isArray(x) ? x : []);
const string = (...items) => items.find((x) => typeof x === 'string' && x.trim())?.trim() || '';
const fields = (s, keys) => Object.fromEntries(keys.split(' ').map((k) => [k, string(s[k])]));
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
      const explicitTurns = list(b.turns);
      for (const t of explicitTurns.length ? explicitTurns : [{ speaker: b.dialogueSpeaker, line: b.dialogue }]) {
        const raw = string(t?.line, t?.text, t);
        const line = raw.replace(/^(?:\[[^\]]+\]\s*)+/, '');
        if (!line) continue;
        const prefix = !explicitTurns.length && line.match(/^([^:"“\n]{1,64}):\s*["“]/);
        const name = string(t?.speaker, b.dialogueSpeaker, prefix?.[1]);
        const key = name.toLowerCase();
        if (name && !cast.has(key)) cast.set(key, { name, englishAnchor: name });
        const spoken = prefix && prefix[1].trim() === name ? line.slice(prefix[0].length).replace(/["”]$/, '') : line;
        const delivery = [raw.slice(0, raw.length - line.length).trim(), string(t.delivery)].filter(Boolean).join(' ');
        turns.push({ speaker: name, line: spoken, gesture: string(t.gesture), delivery });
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
        ...fields(b, 'camera reaction transition endCard englishSfx sfx vfx directionEn englishKeyObject englishEmotion dialogueIntent inWorldText'),
        action,
        englishAction: string(b.englishAction, action),
        turns,
        props: list(b.props).filter((x) => typeof x === 'string'),
        state: string(b.state, b.script?.state, action),
        visibleCharacters: list(b.visibleCharacters).filter((x) => typeof x === 'string'),
        pauseSeconds: Math.max(0, Number(b.pauseSeconds) || 0),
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
