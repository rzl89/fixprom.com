import { cameraFields, sheetRatio, directionIssues } from './scene-direction.mjs';
import { dramaGrid } from './drama-grid.mjs';
import { dramaIdentity, dramaLock, shotDirection, visualAction } from './drama-continuity.mjs';
import { panelRange, validateDrama } from './drama-validation.mjs';
export { dramaLock } from './drama-continuity.mjs';
export { validateDrama } from './drama-validation.mjs';
import { dramaVideoNegative, dramaTextNegative, DRAMA_TEXT_RULE } from './drama-text.mjs';
const text = v => typeof v === 'string' ? v.trim() : '';
export function moments(scene) {
  if (scene.beats?.length) return scene.beats;
  const raw = text(scene.dialogue || scene.voiceoverLine);
  const turns = raw.split(/\r?\n(?=[^:\n]{1,64}:\s*["“])/).filter(Boolean).map(part => {
    const value = part.replace(/^(?:\d+\.\s*)?(?:\[[^\]]+\]\s*)+/, '');
    const prefix = value.match(/^([^:\n]{1,64}):\s*/);
    const hasPrefix = prefix && (!scene.dialogueSpeaker || prefix[1] === scene.dialogueSpeaker || /^["“]/.test(value.slice(prefix[0].length)));
    const line = (hasPrefix ? value.slice(prefix[0].length) : value).replace(/^["“]([\s\S]*)["”]$/, '$1');
    return { speaker:hasPrefix ? prefix[1] : scene.dialogueSpeaker || '', line, delivery:scene.script?.delivery };
  });
  return [{ ...scene.script, title:scene.script?.title || scene.beatTitle,
    place:scene.location?.description, time:scene.location?.timeOfDay,
    action:scene.action||scene.summary||scene.characterActions, reaction:scene.reaction,
    englishAction:scene.englishAction, props:scene.props,
    camera:scene.script?.camera || [scene.camera?.shot,scene.camera?.movement].filter(Boolean).join(', '),
    englishSfx:scene.englishSfx, turns }];
}
export function scriptText(project, production=false) {
  const ep=project.activeEpisodeNumber||project.episodicConfig?.episodeNumber||1;
  const total=project.seriesBible?.totalEpisodes||project.episodicConfig?.totalEpisodes||1;
  const lines=[project.seriesBible?.episodesOutline?.[ep-1]?.title||project.selectedIdea?.title||project.name,
    'Episode '+ep+' dari '+total,'','TOKOH',...(project.characters||[]).map(c=>[c.name,c.role,production&&c.clothing].filter(Boolean).join(' — '))];
  let prev='', n=0;
  for(const b of project.scenes.flatMap(moments)){
    const key=[b.title,b.place,b.time].join('|');
    if(key!==prev){
      lines.push('', 'ADEGAN '+(++n)+' — '+(text(b.title)||'Adegan').toUpperCase(),[b.place,b.time].filter(Boolean).join(' • '));
      prev=key;
    }
    lines.push('',text(b.action));
    for(const t of b.turns){
      if(t.gesture) lines.push('',text(t.gesture));
      lines.push('',text(t.speaker).toUpperCase()+(t.delivery?' ('+text(t.delivery)+')':''),'“'+text(t.line)+'”');
    }
    if(b.reaction) lines.push('',text(b.reaction));
    if(production){
      const fields=[['Durasi',b.end!=null?Number((b.end-b.start).toFixed(2))+' detik':''],['Kamera',b.camera],
        ['Properti',Array.isArray(b.props)?b.props.join(', '):''],['SFX',b.sfx],['VFX',b.vfx],['Kontinuitas',b.state]];
      for(const [label,value] of fields) if(text(value)) lines.push(label+' — '+value);
    }
    if(b.transition) lines.push('Transisi — '+b.transition);
    if(ep<total && b.endCard) lines.push('Teks saat penyuntingan — '+b.endCard);
  }
  return lines.join('\n').trim();
}

const task = 'Use panels in order as references only. Fill the frame with one continuous cinematic scene at a time. Match blocking, gaze, screen direction, scale, light, prop state and costume across cuts unless the script changes them. Follow the specified camera and transitions. Keep speakers and story details visible as framed. Match unspecified features to the storyboard. ' + DRAMA_TEXT_RULE + ' Do not translate lettering or invent list entries, names, dates or numbers.';

const speech = 'Foreground character dialogue. Speak only shots[].dialogue[].line verbatim, in order, with the supplied language, accent and delivery. Sync lips only on the visible named speaker, respecting their anatomy. Never invent a mouth. Listeners react silently. Never read speaker labels, directions or gestures. Respect pauses and scripted interruptions. Allow natural turns without unscripted overlap or clipping.';

function dramaSound(audio = {}) {
  const { voiceover: _voiceover, dialogue_for_cinematic: _excerpt, ...sound } = audio;
  const layers = String(sound.sfx_layers || '').replace(/ — Dynamic mix: foreground (?:crisp environmental )?Foley during speech pauses; duck background bed -8 dB beneath spoken VO\.$/i, '');
  const mix = 'Match ambience to location, Foley to visible contact and SFX to shot cues. Duck music by about 8 dB during dialogue. Leave clean audio tails.';
  const custom = layers.replace(/spoken VO/gi, 'character dialogue')
    .replace(/^Crisp Foley: footsteps, kinetic impacts, environment ambience$/, 'Environment ambience. Footsteps and impacts only when visible.');
  return { ...sound, sfx_layers: custom.includes(mix) ? custom : [custom, mix].filter(Boolean).join(' '), dialogue: speech };
}

export function dramaVideo(base, scenes, characters = []) {
  let previousSetting = [];
  const timeline = scenes.map((scene,i) => {
    const beats = moments(scene);
    const first = beats[0], last = beats.at(-1);
    const time = first.start != null && last.end != null ? first.start + 's-' + last.end + 's' : base.timeline?.[i]?.time;
    const [start,end] = panelRange(time) || [];
    const shots = beats.map(b => ({
      action: visualAction(b),
      direction: shotDirection(b, beats.length > 1),
      duration_seconds: Number.isFinite(b.start) && Number.isFinite(b.end)
        ? Number((b.end - b.start).toFixed(6))
        : beats.length === 1 && end > start ? Number((end-start).toFixed(6)) : undefined,
      sound: b.englishSfx || b.sfx || '',
      dialogue: b.turns || [],
    }));
    const setting = [...new Set([...beats.flatMap(b => [b.place, b.time]), scene.lighting].filter(Boolean))];
    const props = [...new Set(beats.flatMap(b => Array.isArray(b.props) ? b.props : []))];
    const context = [...setting.filter(value => !previousSetting.includes(value)), props.join(', '), scene.englishEquipment,
      scene.fightState && [scene.fightState.start, scene.fightState.end].filter(Boolean).join(' → ')].filter(Boolean);
    previousSetting = setting;
    const actions = beats.filter((b,j) => b.action && b.action !== shots[j].action).map(b => b.action);
    return {
      frame_ref: 'panel ' + (i + 1), time,
      action: [...context, ...(actions.length ? actions : shots.map(s => s.action))].join(' / '),
      camera_move: first.camera || '', transition_to_next: last.transition || '',
      audio: shots.map(s => s.sound).filter(Boolean).join(' '), shots,
    };
  });
  return {
    category_id: 'microdrama', task, aspect_ratio: base.aspect_ratio, style: base.style,
    duration_seconds: base.duration_seconds, dialogue_mode: 'character_dialogue',
    dialogue_language: base.dialogue_language, negative_prompt: dramaVideoNegative(base.negative_prompt),
    consistency_lock: dramaLock(characters, base.consistency_lock),
    audio_design: dramaSound(base.audio_design), timeline,
  };
}

export function dramaImage(image, scenes, characters) {
  const grid = dramaGrid(image.panels.length, image.aspect_ratio || '9:16');
  const previous = image.global_consistency?.anchor_description;
  const lock = dramaLock(characters, previous);
  const inWorld = [];
  const panels = image.panels.map((panel, i) => {
    const beats = scenes[i]?.beats;
    if (!beats?.length) return panel;
    const cues = beats.map(visualAction);
    const action = cues.join(' ');
    let description = panel.description || '';
    const visible = [...new Set(beats.flatMap(b => b.visibleCharacters || []))];
    if (previous && previous !== lock) description = description.replaceAll(previous, () => visible.join(', ') || lock);
    for (const beat of beats) {
      if (beat.englishAction && visualAction(beat) !== beat.englishAction)
        description = description.replaceAll(beat.englishAction, () => visualAction(beat));
    }
    description = description.split(DRAMA_TEXT_RULE).join('').trim();
    for (const cue of new Set(cues.filter(Boolean))) {
      const index = description.indexOf(cue);
      if (index < 0) description += ' ' + cue;
      else if (cue.length > 12) {
        const end = index + cue.length;
        description = description.slice(0, end) + description.slice(end).replaceAll(cue, '');
      }
    }
    description = description.trim() + ' ' + DRAMA_TEXT_RULE;
    const camera = cameraFields(beats[0].camera);
    if (camera && panel.shot_type) {
      const start = description.indexOf(panel.shot_type + ' (');
      const end = description.indexOf('). Subject:',start);
      if (start >= 0 && end > start) description = description.slice(0,start) + camera.shot + ' (' + camera.movement + description.slice(end);
    }
    for (const beat of beats) {
      if (text(beat.inWorldText)) inWorld.push({panel:i+1,text:text(beat.inWorldText)});
    }
    const duration = beats.at(-1).end - beats[0].start;
    return { ...panel, action, description:description.trim(),
      ...(beats[0].camera ? { camera: beats[0].camera, shot_type:camera?.shot || panel.shot_type } : {}),
      ...(Number.isFinite(duration) ? { time_hint: Number(duration.toFixed(6)) + 's' } : {}) };
  });
  const refs = [...(image.ingredients_references || [])];
  for (const [i,ch] of (characters || []).entries()) {
    const id = 'REF_CHARACTER_' + String(i+1).padStart(2,'0');
    const used = scenes.flatMap((s,j) => s.beats?.some(b => b.visibleCharacters?.includes(ch.name)) ? [j+1] : []);
    if (!used.length) continue;
    const old = refs.findIndex(r => r.id === id);
    refs[old < 0 ? refs.length : old] = { ...refs[old], id, used_in_panels:used };
  }
  return { ...image, panels, task:grid.task,
    ...(inWorld.length ? {in_world_text:inWorld} : {}),
    panel_aspect_ratio:image.aspect_ratio, canvas_aspect_ratio:sheetRatio(image.aspect_ratio,grid.columns,grid.rows),
    grid_layout:{ ...image.grid_layout, total_panels:panels.length, columns:grid.columns, rows:grid.rows,
      reading_order:'left to right, top to bottom', panel_numbers:'none', panel_borders:panels.length > 1 ? 'thin white gutters' : 'none' },
    negative_prompt:dramaTextNegative('microdrama', image.negative_prompt),
    global_consistency: { ...image.global_consistency, anchor_description:lock },
    ingredients_references:refs.map(ref => {
      const index = Number(/^REF_CHARACTER_(\d+)$/.exec(ref.id)?.[1]) - 1;
      return characters?.[index] ? { ...ref, description:dramaIdentity(characters[index], index) } : ref;
    }) };
}

export function connectScript(pkg,draft){
  pkg.scenes.forEach((s,i)=>{
    const beats=draft.scenes[i].beats;
    s.beats=beats;
    s.dialogue=beats.flatMap(b=>b.turns).map(t=>t.speaker+': “'+t.line+'”').join('\n');
    s.voiceoverLine='';
    s.narration='';
    s.videoPrompt=beats.map(b=>[visualAction(b),shotDirection(b, true),b.englishSfx,...b.turns.map(t=>t.speaker+' says “'+t.line+'”')].join(' ')).join(' ');
    s.timeHint=Number((beats.at(-1).end-beats[0].start).toFixed(2))+'s';
  });
  const characters = pkg.characters || draft.characters || [];
  pkg.imagePromptJson = dramaImage(pkg.imagePromptJson, pkg.scenes, characters);
  pkg.videoPromptJson = dramaVideo(pkg.videoPromptJson, pkg.scenes, characters);
  const issues = directionIssues(pkg.imagePromptJson);
  if (issues.length) pkg.directionWarnings = issues;
  if (pkg.imagePromptJson.in_world_text) pkg.videoPromptJson.in_world_text = pkg.imagePromptJson.in_world_text;
  pkg.videoPromptJson.ingredients_references = pkg.imagePromptJson.ingredients_references.map(r=>r.id);
  const report = validateDrama(pkg.videoPromptJson, pkg.scenes, characters);
  pkg.validationReport = { ...pkg.validationReport, timingTotal10s:report.timelineValid,
    voiceoverRuleCompliant:report.timing, microdramaDialogueRuleCompliant:report.dialogueValid,
    microdramaNoDialogueDropRuleCompliant:report.dialogueValid,
    microdramaWardrobeRuleCompliant:characters.every(c => !c.clothing || pkg.videoPromptJson.consistency_lock.includes(c.clothing)),
    microdramaDialogueTurns:report.turns, microdramaDialogueSpeakers:report.speakers,
    microdramaQualityRuleCompliant:!report.issues.length, microdramaValidation:report };
  pkg.planSummary=[draft.title,draft.genre,draft.subgenre].filter(Boolean);
  return pkg;
}
