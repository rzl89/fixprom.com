import { dramaTextNegative, DRAMA_TEXT_RULE } from './drama-text.mjs';
const text = v => typeof v === 'string' ? v.trim() : '';
export function moments(scene) {
  if (scene.beats?.length) return scene.beats;
  const raw = text(scene.dialogue || scene.voiceoverLine).replace(/^(?:\d+\.\s*)?(?:\[[^\]]+\]\s*)+/, '');
  const prefix = raw.match(/^([^:]{1,64}):\s*/);
  const line = raw.slice(prefix?.[0].length || 0).replace(/^["“]|["”]$/g,'');
  return [{ ...scene.script, title:scene.script?.title || scene.beatTitle,
    place:scene.location?.description, time:scene.location?.timeOfDay,
    action:scene.action||scene.summary||scene.characterActions, reaction:scene.reaction,
    englishAction:scene.englishAction, props:scene.props,
    camera:scene.script?.camera || [scene.camera?.shot,scene.camera?.movement].filter(Boolean).join(', '),
    turns:line?[{speaker:scene.dialogueSpeaker||prefix?.[1]||'',line,delivery:scene.script?.delivery}]:[] }];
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

export function dramaVideo(base, scenes) {
  const {voiceover, ...sound}=base.audio_design||{};
  const timeline=scenes.map((s,i)=>{
    const beats=moments(s);
    return {frame_ref:'panel '+(i+1),time:beats[0].start!=null?beats[0].start+'s-'+beats.at(-1).end+'s':base.timeline?.[i]?.time,
      action:beats.map(b=>[b.englishAction||b.action,b.directionEn].filter(Boolean).join(' ')).join(' '),
      camera_move:beats[0].camera, transition_to_next:beats.at(-1).transition,
      audio:beats.map(b=>b.englishSfx||b.sfx).filter(Boolean).join(' '),
      shots:beats.map(b=>({action:b.englishAction||b.action, direction:b.directionEn, duration_seconds:b.end!=null?Number((b.end-b.start).toFixed(2)):undefined,
        sound:b.englishSfx||b.sfx,dialogue:b.turns}))};
  });
  return {category_id:'microdrama',task:'Use each storyboard frame as a reference in order. Only the named speaker articulates each line. Keep gestures and delivery cues silent. ' + DRAMA_TEXT_RULE,
    aspect_ratio:base.aspect_ratio,style:base.style,duration_seconds:base.duration_seconds,dialogue_mode:'character_dialogue',
    dialogue_language:base.dialogue_language,negative_prompt:dramaTextNegative('microdrama',base.negative_prompt),consistency_lock:base.consistency_lock,
    audio_design:{...sound,dialogue:'Use the exact exchanges in shots, including pauses, interruptions and silent reactions.'},timeline};
}

export function connectScript(pkg,draft){
  pkg.scenes.forEach((s,i)=>{
    const beats=draft.scenes[i].beats;
    s.beats=beats;
    s.dialogue=beats.flatMap(b=>b.turns).map(t=>t.speaker+': “'+t.line+'”').join('\n');
    s.voiceoverLine='';
    s.narration='';
    s.videoPrompt=beats.map(b=>[b.englishAction,b.directionEn,b.englishSfx,...b.turns.map(t=>t.speaker+' says “'+t.line+'”')].join(' ')).join(' ');
    s.timeHint=Number((beats.at(-1).end-beats[0].start).toFixed(2))+'s';
    const panel = pkg.imagePromptJson.panels[i];
    panel.time_hint=s.timeHint;
    const actions = beats.map(b=>[b.englishAction,b.action].filter(Boolean).join(' ')).join(' ');
    if (actions) {
      panel.action = [panel.action, actions].filter(Boolean).join(' ');
      panel.description = [panel.description,actions,DRAMA_TEXT_RULE].filter(Boolean).join(' ');
    }
  });
  pkg.videoPromptJson=dramaVideo(pkg.videoPromptJson,pkg.scenes);
  const turns=pkg.scenes.flatMap(s=>s.beats.flatMap(b=>b.turns));
  pkg.validationReport={...pkg.validationReport,microdramaDialogueTurns:turns.length,microdramaDialogueSpeakers:new Set(turns.map(t=>t.speaker)).size};
  pkg.planSummary=[draft.title,draft.genre,draft.subgenre].filter(Boolean);
  return pkg;
}
