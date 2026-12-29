import { describe, expect, it, vi } from 'vitest';
import { buildVideoTextExport } from '../lib/flowstoryboard/video-text-export.mjs';
import { executeTool } from '../../api/mcp.js';

const video = {
  duration_seconds: 10, aspect_ratio: '9:16', style: 'Cinematic realism',
  dialogue_language: 'indonesian', dialogue_mode:'narration',
  consistency_lock: 'Same watch, same casing and dial',
  negative_prompt: 'No watermark, no duplicate product',
  on_screen_text:{rule:'Only original engravings',placements:[]},
  audio_design:{ music_mood:'Quiet', sfx_layers:'Footsteps',voiceover:{
    voice_match_rule:'Natural Indonesian narrator',lines:[
      {time:'1s-3s',line:'Jam ini punya dua tampilan.',voice_tag:'friendly'},
      {time:'6s-8s',line:'Lihat detail casingnya.'},
    ]
  }},
  timeline:[
    {frame_ref:'panel 1',time:'0s-5s',action:'Reveal both displays',camera_move:'Track left',motion_intensity:'low',audio:'SFX: footsteps | VO: "Jam ini punya dua tampilan."',transition_to_next:'Match cut'},
    {frame_ref:'panel 2',time:'5s-10s',action:'Turn the watch',camera_move:'Push in',audio:'SFX: touch | VO: "Lihat detail casingnya."',event_state:{start:'Watch face up',end:'Watch rotated',phase:'reveal'}},
  ]
};
const image={aspect_ratio:'9:16',global_consistency:{lighting:'Warm daylight',environment:'Market'}};

describe('deterministic natural video export',()=>{
  it('preserves finalized JSON, durations, visuals, exact spoken text and scene-local timings',()=>{
    const before=JSON.stringify(video);
    const r=buildVideoTextExport(video,image);
    expect(JSON.stringify(video)).toBe(before);
    expect(r.fullText).toContain('10-second video sequence');
    expect(r.fullText).toContain('Warm daylight');
    expect(r.fullText).toContain('Watch rotated');
    expect(r.fullText).toContain('No watermark, no duplicate product');
    expect(r.fullText.match(/Jam ini punya dua tampilan\./g)).toHaveLength(1);
    expect(r.clips.map(c=>c.durationSeconds)).toEqual([5,5]);
    expect(r.clips[0].promptText).not.toContain('Lihat detail casingnya.');
    expect(r.clips[1].promptText).toContain('from 1s to 3s');
    expect(r.clips[1].promptText).toContain('individual reference frame for panel 2');
    expect(r.warnings).toEqual([]);
  });
  it('uses authoritative shot dialogue, not stale global speech, and preserves literal diegetic lettering',()=>{
    const drama={...video,dialogue_mode:'character_dialogue',timeline:[{
      frame_ref:'panel 1',time:'0s-5s',action:'Read RESTRICTED on the door',
      shots:[{action:'Sinta reads the door',direction:'Close up',duration_seconds:5,sound:'Door creaks',dialogue:[{speaker:'Sinta',line:'Jangan masuk.',gesture:'Raises hand',delivery:'Whispers'}]}]
    }]};
    const r=buildVideoTextExport(drama);
    expect(r.fullText).toContain('RESTRICTED');
    expect(r.fullText).toContain('Speaker: Sinta');
    expect(r.fullText).toContain('Jangan masuk.');
    expect(r.fullText).not.toContain('Jam ini punya dua tampilan.');
    expect(r.fullText.match(/Jangan masuk\./g)).toHaveLength(1);
    expect(buildVideoTextExport(drama,{}, {includeVoiceover:false}).fullText).not.toContain('Jangan masuk.');
  });
  it('handles silent mode without passing stale canonical speech into the generator',()=>{
    const r=buildVideoTextExport(video,image,{includeVoiceover:false});
    expect(r.fullText).toContain('No spoken dialogue');
    expect(r.fullText).not.toContain('Jam ini punya dua tampilan.');
    expect(r.fullText).not.toContain('Lihat detail casingnya.');
    expect(r.fullText).toContain('footsteps');
  });
  it('keeps two-frame morph narration separate from the generator prompt',()=>{
    const r=buildVideoTextExport({...video,keyframe_interpolation_spec:{
      morph_transition_prompt:'Move smoothly from dark to bright',audio_rule:'Visual and SFX only',clip_duration_seconds:8
    }});
    expect(r.clips).toHaveLength(1);
    expect(r.clips[0].endPanel).toBe(2);
    expect(r.fullText).not.toContain('Jam ini punya dua tampilan.');
    expect(r.editingSpeechText).toContain('Jam ini punya dua tampilan.');
  });
  it('does not duplicate speech at a boundary or silently discard unmatched timing',()=>{
    const v={...video,audio_design:{voiceover:{lines:[
      {time:'4s-6s',line:'Tetap satu kalimat.'},
      {time:'20s-22s',line:'Periksa waktunya.'}
    ]}}};
    const r=buildVideoTextExport(v);
    expect(r.clips.filter(c=>c.promptText.includes('Tetap satu kalimat.'))).toHaveLength(1);
    expect(r.fullText).toContain('Periksa waktunya.');
    expect(r.warnings).toHaveLength(2);
  });
  it('uses the same formatter through MCP with no provider/network requests',async()=>{
    const fetchMock=vi.fn(()=>{throw Error('No network calls expected');});
    vi.stubGlobal('fetch',fetchMock);
    try{
      const r=await executeTool('flowstoryboard_format_video_text',{video_json:video,image_json:image});
      expect(r.structuredContent).toEqual(buildVideoTextExport(video,image));
      expect(fetchMock).not.toHaveBeenCalled();
      expect((await executeTool('flowstoryboard_format_video_text',{video_json:{timeline:[]}})).isError).toBe(true);
    }finally{vi.unstubAllGlobals();}
  });
});
