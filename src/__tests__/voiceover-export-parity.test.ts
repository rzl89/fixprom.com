import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyVoiceoverModeToVideoJson, generateStoryboardVideoJson, validateStoryboardPackage } from '../lib/prompt-compiler';
import { buildPanelTimelineSpec, synchronizeVideoJsonDuration } from '../lib/flowstoryboard/video-duration.mjs';
// @ts-expect-error JavaScript server compiler has no standalone declarations.
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
// @ts-expect-error JavaScript MCP route has no standalone declarations.
import { executeTool } from '../../api/mcp.js';

const watch = [
  'Cari jam tangan yang tampil elegan?',
  'Jarum dan layar digitalnya kelihatan bareng.',
  'Dua tampilan memudahkan cek waktu harian.',
  'Desainnya cocok untuk gaya sehari hari.',
  'Bagian dial terlihat rapi dan jelas.',
  'Detail finishing memperkuat kesan modern nih.',
  'Casing-nya juga dari stainless steel.',
  'Pilihan menarik untuk melengkapi penampilan lo.',
  'Cek detail di keranjang.',
];
const travel = [
  'Pajajaran, sekitar tahun 1500. Lihat ini!',
  'Kita masuk ke jalan pasar.',
  'Warga membawa barang dari kebun.',
  'Nah, di sini ada perajin.',
  'Kain tenunnya dibuat dengan tangan.',
  'Di depan ada pendapa kayu.',
  'Lihat luasnya halaman tempat berkumpul!',
  'Dari sini terlihat bukit hijau.',
  'Begini gambaran kehidupan Pajajaran.',
];

function fixture(categoryId:string, lines:string[], totalSec=30) {
  const scenes=lines.map((line,i)=>({
    sceneNumber:i+1,englishAction:'Host shows a distinct detail '+i,englishSetting:'A distinct connected setting '+i,
    voiceoverLine:line,narration:line,voiceTag:'tone '+i,camera:{angle:'Eye-level',shot:'Medium Shot',movement:'walk'},
  }));
  const pkg=compileCanonicalStoryboardBlueprint({scenes},{
    categoryId,totalSec,targetPanelCount:9,cameraMode:'auto',dialogueMode:'narration',includeVoiceover:true,
    isAdOrAffiliate:categoryId!=='time-travel',
  });
  const project:any={name:'Fixture',categoryId,scenes:pkg.scenes,characters:[],selectedIdea:{estimatedDuration:totalSec+'s'},contextProfile:{dialogLanguage:'indonesian'},dialogueMode:'narration',includeVoiceoverInVideo:true};
  return {pkg,project};
}

beforeEach(()=>vi.stubGlobal('fetch',vi.fn(async()=>Response.json([]))));
afterEach(()=>vi.unstubAllGlobals());
describe('category-specific voiceover survives final Web and MCP output',()=>{
  it.each(['affiliate-marketing','product-story'])('preserves the 30s nine-panel product promotion end to end for %s',categoryId=>{
    const {pkg,project}=fixture(categoryId,watch);
    const spec=buildPanelTimelineSpec(30,9,categoryId);
    expect(spec.maxTotalVoWords).toBeGreaterThanOrEqual(50);
    expect(pkg.videoPromptJson.audio_design.voiceover.lines).toHaveLength(9);
    const applied=applyVoiceoverModeToVideoJson(pkg.videoPromptJson,project,true);
    const result=synchronizeVideoJsonDuration(applied,30,9);
    expect(result.audio_design.voiceover.lines.map(l=>l.line)).toEqual(watch);
    expect(result.audio_design.voiceover.lines.map(l=>l.time)).toEqual(spec.slots);
    expect(result.audio_design.voiceover.lines.flatMap(l=>l.line.split(/\s+/)).length).toBeGreaterThanOrEqual(50);
    expect(result.audio_design.voiceover.coverage_rule).not.toContain('LIGHT background narration');
    expect(result.timeline.every((t,i)=>t.audio.includes(watch[i]))).toBe(true);
    const muted=applyVoiceoverModeToVideoJson(result,project,false);
    expect(muted.audio_design.voiceover.lines).toEqual([]);
    expect(muted.timeline.every(t=>!t.audio.includes('| VO'))).toBe(true);
    const legacy={...result,audio_design:{...result.audio_design,voiceover:{...result.audio_design.voiceover,lines:[result.audio_design.voiceover.lines[1],result.audio_design.voiceover.lines[6]]}}};
    const recovered=synchronizeVideoJsonDuration(applyVoiceoverModeToVideoJson(legacy,project,true),30,9);
    expect(recovered.audio_design.voiceover.lines.map(l=>l.line)).toEqual(watch);
    const restored=synchronizeVideoJsonDuration(applyVoiceoverModeToVideoJson(muted,project,true),30,9);
    expect(restored.audio_design.voiceover.lines.map(l=>l.line)).toEqual(watch);
    const regenerated=generateStoryboardVideoJson(project,pkg.imagePromptJson);
    expect(regenerated.audio_design.voiceover.lines.map(l=>l.line)).toEqual(watch);
    expect(validateStoryboardPackage(pkg.imagePromptJson,result).voiceoverRuleCompliant).toBe(true);
  });
  it('preserves era-first narration, timestamped discoveries and POV across browser sync',()=>{
    const {pkg,project}=fixture('time-travel',travel);
    const result=synchronizeVideoJsonDuration(applyVoiceoverModeToVideoJson(pkg.videoPromptJson,project,true),30,9);
    expect(result.audio_design.voiceover.lines.map(l=>l.line)).toEqual(travel);
    expect(result.audio_design.voiceover.lines[0].time).toBe('0.0s-3.3s');
    expect(result.audio_design.voiceover.lines[0].line).toContain('1500');
    expect(result.audio_design.voiceover.coverage_rule).toContain('travel-vlog narration');
    expect(result.audio_design.voiceover.coverage_rule).not.toContain('Benefit-led');
    expect(result.timeline[1].camera_move).toContain('Eye-level POV');
    expect(result.timeline[1].audio).toContain(travel[1]);
    expect(validateStoryboardPackage(pkg.imagePromptJson,result).voiceoverRuleCompliant).toBe(true);
  });
  it.each(['affiliate-marketing','product-story','time-travel'])('MCP preserves actual supplied lines and windows for %s instead of two-line legacy',async categoryId=>{
    const b=(await executeTool('flowstoryboard_prepare_blueprint',{categoryId,duration:'30s',productDescription:'Jam tangan analog dan digital, casing stainless steel.'})).structuredContent;
    const vid=b.templates.video_json,img=b.templates.image_json;
    const lines=categoryId==='time-travel'?travel:watch;
    // MCP weighted durations may be shorter on a few slots; use complete five-word candidates in those slots.
    const actual=lines.map((line,i)=>({time:b.timeline.slots[i],line}));
    vid.audio_design.voiceover.lines=actual;
    const res=(await executeTool('flowstoryboard_validate',{category_id:categoryId,duration_preset:'30s',image_json:img,video_json:vid})).structuredContent;
    expect(res.canonical_video_json.audio_design.voiceover.lines).toEqual(actual);
    expect(res.checks.find((c: { id: string; status: string })=>c.id==='video.voiceover.windows')?.status).toBe('pass');
    expect(res.canonical_video_json.audio_design.voiceover.total_word_limit).not.toContain('maximum 15 spoken');
    if (categoryId === 'time-travel') {
      vid.audio_design.voiceover.lines = actual.filter((_,i)=>i!==2 && i!==4);
      const sparse=(await executeTool('flowstoryboard_validate',{category_id:categoryId,duration_preset:'30s',image_json:img,video_json:vid})).structuredContent;
      expect(sparse.canonical_video_json.audio_design.voiceover.lines).toEqual(vid.audio_design.voiceover.lines);
      expect(sparse.checks.find((c: { id: string; status: string })=>c.id==='video.voiceover.windows')?.status).toBe('pass');
    }
  });
});
