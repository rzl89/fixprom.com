import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyOpenRouterKey,makeOpenRouterFetch,generateOpenRouterImage,submitOpenRouterVideo,pollOpenRouterVideo,signOpenRouterJob,verifyOpenRouterJob} from '../lib/openrouter-byok.mjs';
const key='sk-or-v1-test-only';
const text={id:'test/text',architecture:{input_modalities:['text','image'],output_modalities:['text']},supported_parameters:['response_format','temperature']};
const image={id:'test/image',architecture:{input_modalities:['text','image'],output_modalities:['image']},supported_parameters:{}};
const video={id:'test/video',input_modalities:[{type:'text'},{type:'image'}],supported_frame_images:['first_frame'],supported_durations:[4,6],supported_resolutions:['720p'],supported_aspect_ratios:['9:16']};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==';
describe('OpenRouter BYOK official contracts, mocked only',()=>{
 it('verifies key without generation',async()=>{
 const mock=vi.fn().mockResolvedValue(Response.json({data:{limit_remaining:10}}));
 expect(await verifyOpenRouterKey(key,mock)).toEqual({keyLimitRemaining:10});expect(mock.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/key');expect(mock.mock.calls[0][1].method).toBe('GET');
 });
 it('routes text/vision to OpenRouter with user key and no fallback',async()=>{
 const mock=vi.fn().mockResolvedValueOnce(Response.json({data:[text]})).mockResolvedValueOnce(Response.json({model:text.id,choices:[{message:{content:'{"ok":true}'}}]}));
 const f=makeOpenRouterFetch({key,textModel:text.id,imageModel:image.id,fetchImpl:mock});
 const r=await f('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key},body:JSON.stringify({messages:[{role:'user',content:'Return JSON'}]})});
 expect(r.ok).toBe(true);expect(mock.mock.calls[1][0]).toBe('https://openrouter.ai/api/v1/chat/completions');expect(mock.mock.calls[1][1].headers.Authorization).toBe('Bearer '+key);expect(JSON.parse(mock.mock.calls[1][1].body).provider.allow_fallbacks).toBe(false);
 const denied=await f('https://evil.example/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key},body:'{}'});expect(denied.ok).toBe(false);expect(mock).toHaveBeenCalledTimes(2);
 });
 it('calls dedicated images endpoint with references and validates bytes',async()=>{
 const mock=vi.fn().mockResolvedValueOnce(Response.json({data:[image]})).mockResolvedValueOnce(Response.json({data:[{b64_json:png}]}));
 const r=await generateOpenRouterImage({key,model:image.id,prompt:'Product',refs:['data:image/png;base64,'+png],aspectRatio:'9:16',fetchImpl:mock});
 expect(r.imageDataUrl).toMatch(/^data:image\/png/);expect(mock.mock.calls[1][0]).toBe('https://openrouter.ai/api/v1/images');expect(JSON.parse(mock.mock.calls[1][1].body).input_references).toHaveLength(1);
 });
 it('validates exact video options and uses first frame; token binds ownership',async()=>{
 const mock=vi.fn().mockResolvedValueOnce(Response.json({data:[video]})).mockResolvedValueOnce(Response.json({id:'job',polling_url:'https://openrouter.ai/api/v1/videos/job'},{status:202}));
 const args={key,model:video.id,prompt:'Scene',imageUrl:'https://example.test/image.png',duration:6,aspectRatio:'9:16',resolution:'720p',fetchImpl:mock};
 const job=await submitOpenRouterVideo(args);expect(JSON.parse(mock.mock.calls[1][1].body).frame_images[0].frame_type).toBe('first_frame');
 const token=signOpenRouterJob(job,'owner','test-secret');expect(verifyOpenRouterJob(token,'owner','test-secret')).toBe(job.pollingUrl);expect(()=>verifyOpenRouterJob(token,'other','test-secret')).toThrow();
 const invalid=vi.fn().mockResolvedValue(Response.json({data:[video]}));await expect(submitOpenRouterVideo({...args,duration:5,fetchImpl:invalid})).rejects.toThrow();expect(invalid).toHaveBeenCalledTimes(1);
 const poll=vi.fn().mockResolvedValue(Response.json({status:'completed',urls:['https://cdn.example.test/result.mp4']}));expect(await pollOpenRouterVideo(key,job.pollingUrl,poll)).toMatchObject({status:'succeeded'});
 });
 it('rejects invalid balance and no credential fallback',async()=>{
 const mock=vi.fn().mockResolvedValue(Response.json({error:{message:'payment required'}},{status:402}));
 await expect(verifyOpenRouterKey(key,mock)).rejects.toMatchObject({status:402});expect(mock).toHaveBeenCalledTimes(1);
 const source=readFileSync('api/generate.js','utf8');expect(source).toContain("hasProvidedCustomKey ? {apiKey:'',source:'client_custom'}");expect(source).toContain('if (hasProvidedCustomKey && !isByok)');
 });
});
