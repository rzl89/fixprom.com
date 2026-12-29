import { DRAMA_TEXT_RULE } from './drama-text.mjs';

// Deterministic presentation of the finalized storyboard; never regenerates its content.
const list = value => Array.isArray(value) ? value : [];
const text = value => typeof value === 'string' ? value.trim() : '';
const join = (...parts) => parts.filter(Boolean).join('\n');
const field = (label, value) => text(value) ? `${label}: ${text(value)}` : '';
const range = value => {
  const m = /^(\d+(?:\.\d+)?)\s*s?\s*[-–—]\s*(\d+(?:\.\d+)?)\s*s?$/i.exec(text(value));
  return m && Number(m[2]) > Number(m[1]) ? [Number(m[1]), Number(m[2])] : null;
};
const overlap = (a,b) => a && b ? Math.max(0, Math.min(a[1],b[1])-Math.max(a[0],b[0])) : 0;
const decimal = n => Number(n.toFixed(3));
const quoted = value => `“${value}”`;

// Preserve intended wording, while not asking the generator to read metadata aloud.
function spoken(line) {
  return join(
    field('Speaker', line.speaker),
    field('Delivery', line.delivery),
    field('Voice', line.voice_tag),
    field('Gesture', line.gesture),
    text(line.line) && `Speak exactly: ${quoted(line.line)}`
  );
}

// The canonical narration often also appears in timeline.audio. Keep the sound cue
// plus the delivery label, but use the canonical speech line exactly once.
function audioCue(value, lines, silent) {
  const raw = text(value);
  const parts = raw.split(/\s+\|\s+/);
  return parts.map((part, i) => {
    if (!/\b(?:vo|voiceover|dialogue|lip-sync|narration)\b/i.test(part)) return part;
    if (i === 0 && !/^(?:vo|voiceover|dialogue|narration)\b/i.test(part)) return part;
    if (silent) return '';
    const quoteMatch = /:\s*["“]([\s\S]*?)["”]\s*$/.exec(part);
    return quoteMatch && lines.some(l => text(l.line) === text(quoteMatch[1]))
      ? part.slice(0,quoteMatch.index).trim()
      : part;
  }).filter(Boolean).join(' | ');
}

export function buildVideoTextExport(video, image = {}, options = {}) {
  if (!video || typeof video !== 'object') return { fullText: '', clips: [], warnings: ['Video JSON unavailable.'] };
  const timeline = list(video.timeline);
  if (!timeline.length) return { fullText: '', clips: [], warnings: ['Video timeline unavailable.'] };
  const audio = video.audio_design || {};
  const vo = audio.voiceover || {};
  const hasShots = timeline.some(t => list(t?.shots).length > 0);
  const silent = options.includeVoiceover === false || (!hasShots &&
    ['none','silent'].includes(text(video.dialogue_mode || video.dialogue_language || vo.language).toLowerCase())) ||
    text(video.dialogue_language || vo.language).toLowerCase() === 'none';
  const morph = video.keyframe_interpolation_spec;
  const postOnly = Boolean(morph?.audio_rule);
  const lines = !silent && !hasShots ? list(vo.lines).filter(l => text(l?.line)) : [];
  const global = join(
    field('Visual style', video.style || image?.style),
    field('Aspect ratio', video.aspect_ratio || image?.aspect_ratio),
    field('Camera direction', video.camera_direction),
    field('Continuity', video.consistency_lock || image?.global_consistency?.anchor_description),
    field('Product continuity', video.product_continuity),
    field('Environment', image?.global_consistency?.environment),
    field('Lighting', image?.global_consistency?.lighting),
    field('Color palette', image?.global_consistency?.color_palette),
    field('On-screen text rule', video.on_screen_text?.rule),
    video.category_id === 'microdrama' || hasShots ? DRAMA_TEXT_RULE : '',
    (silent || postOnly) ? 'No spoken dialogue or narration in the generated footage. Use only the planned visual motion and sound.' :
      join(field('Speech language', video.dialogue_language || vo.language),
        field('Voice and timing', vo.voice_match_rule),
        field('Dialogue direction', audio.dialogue),
        'Speak only the supplied lines verbatim, in sequence. Do not speak labels or stage directions.'),
    field('Music, if supported', audio.music_mood),
    field('Sound effects, if supported', audio.sfx_layers)
  );
  const negative = list(video.negative_prompt).length ? video.negative_prompt.filter(v=>typeof v==='string').join(', ') : text(video.negative_prompt);
  const prohibit = field('Avoid', negative);
  if (postOnly && text(morph.morph_transition_prompt)) {
    const promptText = join(
      'Supply the two individual clean keyframes (start and end), not the full storyboard sheet. Select a model that supports both frames.',
      text(morph.morph_transition_prompt), global, prohibit
    );
    const editingSpeechText = silent ? '' : lines.length
      ? lines.map(l => join(field('Time',l.time),spoken(l))).join('\n\n')
      : list(morph.voiceover_for_editing).filter(v=>text(v)).join('\n');
    return {
      fullText: promptText,
      clips: [{panel: 1, endPanel: 2, time: '', durationSeconds: Number.isFinite(morph.clip_duration_seconds) ? morph.clip_duration_seconds : null, promptText}],
      editingSpeechText,
      warnings: [
        'Keyframe transition: use a model that supports the two supplied frames.',
        ...(editingSpeechText ? ['Add the supplied narration separately in editing; do not generate it with the transition.'] : []),
        ...(morph.exceeds_clip_limit ? ['Selected duration exceeds the keyframe clip limit. Check the separate original storyboard duration and generator settings.'] : [])
      ],
    };
  }
  const ranges = timeline.map(t => range(t?.time));
  const linesByClip = timeline.map(() => []);
  const unmatched = [];
  // Assign each line to its greatest overlap once, so boundary-spanning lines aren't duplicated.
  for (const line of lines) {
    const duration = range(line.time);
    let best = -1, amount = 0;
    for (const [i, slot] of ranges.entries()) {
      const n = overlap(duration,slot);
      if (n > amount) { best=i; amount=n; }
    }
    if (best < 0) unmatched.push(line);
    else linesByClip[best].push(line);
  }
  const placements = list(video.on_screen_text?.placements);
  const clips = timeline.map((entry,i) => {
    const t = entry || {};
    const panel = Number(/^panel\s*(\d+)$/i.exec(text(t.frame_ref))?.[1]) || i+1;
    const slot = ranges[i];
    const durationSeconds = slot ? decimal(slot[1]-slot[0]) : null;
    const own = linesByClip[i];
    const shots = list(t.shots).filter(s=>s && typeof s==='object');
    const state = t.event_state || {};
    const reference = list(image?.panels).find(p => Number(p?.panel) === panel);
    const clipLines = join(
      field('Start state', t.start_from || state.start),
      field('Event phase', state.phase),
      field('Action', t.action || reference?.action || reference?.description),
      field('Camera', t.camera_move),
      field('Motion intensity', t.motion_intensity),
      field('End state', state.end),
      // Nested drama shot directions and literal speech are authoritative.
      ...shots.map((shot,j)=> join(
        `Shot ${j+1}${Number.isFinite(shot.duration_seconds) ? ` (${shot.duration_seconds} seconds)` : ''}:`,
        field('Action', shot.action), field('Direction', shot.direction),
        field('Sound', shot.sound),
        ...(!silent ? list(shot.dialogue).filter(d=>text(d?.line)).map(spoken) : [])
      )),
      shots.length ? '' : field('Sound and delivery', audioCue(t.audio, lines, silent)),
      ...own.map(l=>join(field('Speech timing in original sequence',l.time),spoken(l))),
      ...placements.filter(p => p && (Number(p?.panel) === panel ||
        (!p?.panel && overlap(range(p?.appears_at),slot)>0))).map(p=>join(
          field('Visible lettering',p.text),field('Text timing',p.appears_at),field('Animation',p.animation),field('Text style',p.style))),
      field('Transition to next scene', t.transition_to_next)
    );
    const referenceInstruction = timeline.length === 1
      ? 'Animate the single clean reference frame, if supplied.'
      : `Use the individual reference frame for panel ${panel}, if supplied. Never upload or animate the entire storyboard sheet. ${i ? 'Continue from the previous scene’s end state; do not replay it.' : 'Begin with this opening state.'}`;
    const special = timeline.length === 1 && video.continuous_shot_spec
      ? join(field('Camera path',video.continuous_shot_spec.camera_arc),field('Continuous take',video.continuous_shot_spec.loop_bridge_instruction))
      : '';
    // Clip-local timing is derived from the original time window; don't split a spoken sentence.
    const clipScene = join(
      clipLines,
      ...own.map(l => {
        const speech = range(l.time);
        if (!speech || !slot) return '';
        if (speech[0]<slot[0] || speech[1]>slot[1]) return 'This speech crosses a scene boundary in the original timeline. Use a longer segment or adjust timing without changing the line.';
        return `For this individual clip, the line at ${l.time} is spoken from ${decimal(speech[0]-slot[0])}s to ${decimal(speech[1]-slot[0])}s.`;
      })
    );
    const clipText = join(
      durationSeconds !== null ? `Create a ${durationSeconds}-second clip.` : 'Create this individual scene.',
      referenceInstruction, global, clipScene, special, prohibit);
    return { panel, time: text(t.time), durationSeconds, promptText: clipText, sceneText: clipLines };
  });
  const fullText = join(
    Number.isFinite(video.duration_seconds) ? `Create a ${video.duration_seconds}-second video sequence.` : 'Create the video sequence.',
    timeline.length>1 ? 'Follow the scenes in chronological order. Use clean individual reference frames, not a storyboard collage. Fill the frame with one scene at a time.' : 'Animate the single reference image if supplied.',
    field('Production direction',video.storyboard_reference_rule),
    field('Frame rule',video.single_frame_i2v_rule),
    global,
    !silent && !hasShots ? field('Speech pacing',vo.coverage_rule) : '',
    ...clips.map(c=>join(`Scene ${c.panel}${c.time ? ` (${c.time})` : ''}:`,c.sceneText)),
    video.continuous_shot_spec ? join(field('Camera path',video.continuous_shot_spec.camera_arc),field('Continuous take',video.continuous_shot_spec.loop_bridge_instruction)) : '',
    morph ? join('For a model supporting first and last frames, use the two clean keyframes rather than a grid.',
      field('Transition',morph.morph_transition_prompt),field('Audio direction',morph.audio_rule)) : '',
    ...unmatched.map(l=>join('Unassigned speech timing (check before render):',field('Time',l.time),spoken(l))),
    field('Closing direction',video.closing_directive),prohibit
  );
  const warnings = [];
  if (linesByClip.some((ls,i)=>ls.some(l=>{ const speech=range(l.time), slot=ranges[i]; return speech && slot && (speech[0]<slot[0] || speech[1]>slot[1]); }))) warnings.push('Some speech crosses a scene boundary. Prefer the existing longer segment or adjust timing, keeping the spoken words intact.');
  if (unmatched.length) warnings.push('Some speech timings do not overlap any scene. Check the full prompt before generating individual clips.');
  if (clips.some(c=>c.durationSeconds===null)) warnings.push('Some clip timings are missing. Set supported durations in the generator.');
  return { fullText, clips: clips.map(({sceneText: _sceneText,...c})=>c), warnings };
}
