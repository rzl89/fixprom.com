import { expect, it, vi, afterEach } from 'vitest';
import { curateWeeklyTrendsWithAi } from '../lib/flowstoryboard/trend-radar-curator.mjs';
import { createMeter } from '../lib/flowstoryboard/openai-meter.mjs';
afterEach(()=>vi.unstubAllGlobals());

it('meters each paid Trend Radar provider retry, including verified system jobs',async()=>{
  const insert=vi.fn().mockResolvedValue({error:null});
  const eq=vi.fn().mockResolvedValue({error:null});
  const update=vi.fn(()=>({eq}));
  const db={from:()=>({insert,update})};
  const rows=[
    {title:'Trend A',categoryId:'microdrama',platform:'tiktok',status:'trend_inspired'},
    {title:'Trend B',categoryId:'microdrama',platform:'tiktok',status:'trend_inspired'},
    {title:'Trend C',categoryId:'microdrama',platform:'tiktok',status:'trend_inspired'}
  ];
  const provider=vi.fn()
    .mockImplementationOnce(()=>Promise.resolve(Response.json({error:{message:'try again'}},{status:500})))
    .mockImplementation(()=>Promise.resolve(Response.json({
      model:'gpt-test',usage:{input_tokens:100,output_tokens:50,total_tokens:150},
      output_text:JSON.stringify(rows),
      output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(rows)}]}],
      choices:[{message:{content:JSON.stringify(rows)}}],
    })));
  vi.stubGlobal('fetch',provider);
  const meter=createMeter(db,null,'cron_refresh_trends');
  const result=await curateWeeklyTrendsWithAi({apiKey:'test-openai-key',preferredModel:'gpt-6.1-terra',fetchImpl:meter.fetchFor('server_env','text')});
  expect(result.ok).toBe(true);
  expect(provider.mock.calls.length).toBe(insert.mock.calls.length);
  expect(update.mock.calls.length).toBe(insert.mock.calls.length);
  expect(insert.mock.calls[0][0]).toMatchObject({feature:'cron_refresh_trends',user_id:null,status:'pending'});
  expect(insert.mock.invocationCallOrder[0]).toBeLessThan(provider.mock.invocationCallOrder[0]);
  expect(update.mock.calls[0][0].status).toBe('failed');
  expect(update.mock.calls.at(-1)[0].status).toBe('success');
});
