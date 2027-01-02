// @ts-nocheck
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { executeTool } from '../../api/mcp.js';

vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({
  verifyDeveloperApiKey: async () => ({ ok: true, planActive: true, mcpEligible: true, userId: 'paid-fixture' }),
}));

async function rpc(method, params = {}) {
  const result = {};
  const res = {
    setHeader() {},
    status(status) { result.status = status; return this; },
    json(body) { result.body = body; return this; },
  };
  await handler({
    method: 'POST', query: {},
    headers: { authorization: 'Bearer fxp_' + 'a'.repeat(64) },
    body: { jsonrpc: '2.0', id: 1, method, params },
  }, res);
  return result;
}

const catalog = [
  { id: 'time-travel', name: 'Perjalanan Waktu', creativeFields: ['Lokasi'] },
  { id: 'microdrama', name: 'Drama Pendek' },
  { id: 'product-story', name: 'Iklan Produk' },
  { id: 'affiliate-marketing', name: 'Affiliate & Review Produk' },
];

describe('Fixprom remote MCP chat flow', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('offers host-native choices without advertising or serving widgets', async () => {
    const hello = await rpc('initialize');
    expect(hello.status).toBe(200);
    expect(hello.body.result.capabilities).toEqual({ tools: {}, resources: {} });
    expect(hello.body.result.instructions).toContain('Tampilkan tiga pilihan awal');
    for (const host of ['ChatGPT', 'Gemini', 'Claude']) {
      expect(hello.body.result.instructions).toContain(host);
    }
    expect(hello.body.result.instructions).toContain('pemilih interaktif bawaan');
    const list = (await rpc('tools/list')).body.result.tools;
    expect(list).toHaveLength(19);
    expect(list.some(tool => tool.name === 'flowstoryboard_format_video_text')).toBe(true);
    expect(list.every(tool => !tool._meta?.ui && !tool._meta?.['openai/outputTemplate'])).toBe(true);
    expect(JSON.stringify([hello.body.result, list])).not.toMatch(/kredit|credits?|render_storyboard_image|quoteToken/i);
    expect(hello.body.result.instructions).toContain('Di Gemini gunakan hanya akun Gemini pengguna');
    expect(hello.body.result.instructions).toContain('Jangan tambahkan catatan biaya');
    expect((await rpc('resources/list')).body.result.resources).toEqual([]);
    expect((await rpc('resources/templates/list')).body.result.resourceTemplates).toEqual([]);
    const old = await rpc('resources/read', { uri: 'ui://widget/fixprom-intake.html' });
    expect(old.status).toBe(404);
    expect(old.body.result).toBeUndefined();
  });

  it('starts with three paths and opens one form for the selected mode or viral category', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: catalog })));
    const call = async (name, args) => (await rpc('tools/call', { name, arguments: args })).body.result;
    const follow = (choice) => call(choice.next.tool, choice.next.arguments);
    const home = await call('start_flowstoryboard', {});
    expect(home.structuredContent.choices.map((choice) => choice.label)).toEqual([
      'Affiliate Vlog UGC', 'Iklan Cinematic Professional', 'Kategori Ide Konten Viral',
    ]);
    expect(home.content[0].text).toContain('pemilih interaktif bawaan');
    expect(home.content[0].text).toContain('nomor opsional');
    const [affiliate, ads, viral] = home.structuredContent.choices;
    for (const choice of [affiliate, ads]) {
      const { structuredContent: form } = await follow(choice);
      expect(form.form).toBe(true);
      expect(form.questions.map(q => q.id)).toEqual([
        'promptLanguage','dialogLanguage','categoryId','duration','visualStyleId','subcategoryId','photo',
        'source','topic','productName','aspectRatio','speech','format','outputs',
      ]);
      expect(form.questions.find(q=>q.id==='speech').options.map(o=>o.id)).toContain('off');
      expect(form.questions.find(q=>q.id==='visualStyleId').options.length).toBeGreaterThanOrEqual(21);
    }
    const categories = await follow(viral);
    expect(categories.structuredContent.choices.map((choice) => choice.id)).toEqual(['time-travel', 'microdrama', '3d-motion-graphic']);
    const picked = await follow(categories.structuredContent.choices[0]);
    expect(picked.structuredContent.form).toBe(true);
    expect(picked.structuredContent.questions.find(q=>q.id==='dialogLanguage').options).toHaveLength(1);
    expect(picked.content[0].text).toContain('1. Bahasa prompt');
  });

  it('preserves settings and invalidates review after edits', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({data:catalog})));
    const ask = async (args={}) => (await rpc('tools/call',{name:'start_flowstoryboard',
      arguments:{categoryId:'time-travel',...args}})).body.result.structuredContent;
    const form=await ask();
    const ideas=await ask({answers:{...form.answers,photo:'yes',format:'developer',speech:'off',
      timeTravelLocationId:'world_hell_creek_dinosaurs',topic:'Dinosaurus',aspectRatio:'16:9'}});
    expect(ideas.inputs.count).toBe(10);
    const answers={...ideas.resume.arguments.answers,ideaNumber:'4',selectedIdea:'Dinosaurus di sungai'};
    expect((await ask({answers})).questions[0].id).toBe('imageARef');
    answers.imageARef='Wajah dan rambut ikal';
    const review=await ask({answers,generateNow:true});
    expect(review.choices.map(c=>c.label)).toEqual(['SETUJUI PRODUKSI','UBAH PARAMETER','GANTI IDE','UBAH REFERENSI']);
    expect((await ask(review.choices[1].next.arguments)).form).toBe(true);
    expect((await ask(review.choices[2].next.arguments)).stage).toBe('idea');
    const again=await ask(review.choices[3].next.arguments);
    expect(again.stage).toBe('photo');
    const noPhoto=await ask({answers:{...again.answers,photo:'auto'},confirmReview:review.review});
    expect(noPhoto.stage).toBe('review');
    expect(noPhoto.answers.selectedIdea).toBe(answers.selectedIdea);
    expect(noPhoto.answers.imageARef).toBeUndefined();
    answers.imageARef='Rambut lurus';
    const edited=await ask({answers,confirmReview:review.review});
    expect(edited.stage).toBe('review');
    const done=await ask(edited.choices[0].next.arguments);
    expect(done.inputs).toMatchObject({aspectRatio:'16:9',voiceoverLanguage:'NONE',renderImage:false,
      imageARef:'Rambut lurus',timeTravelLocationId:answers.timeTravelLocationId});
    expect(done.instructions).toContain('jangan merender');
    expect(done.delivery.formats).toEqual(['Image JSON','Video JSON']);
  });

  it('requires a custom genre, an original theme and nonempty output selection',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json({data:catalog})));
    const ask=async (args={})=>(await rpc('tools/call',{name:'start_flowstoryboard',arguments:{categoryId:'microdrama',...args}})).body.result.structuredContent;
    const form=await ask();
    expect(form.questions.find(q=>q.id==='genre').options).toHaveLength(20);
    const answers={...form.answers,photo:'auto',source:'own',genre:'custom',format:'custom',outputs:''};
    for(const [k,v] of Object.entries({customGenre:'Komedi romantis',topic:'Di pasar',outputs:'7'})){
      expect((await ask({answers})).form).toBe(true);
      answers[k]=v;
    }
    const ideas=await ask({answers});
    expect(ideas.inputs).toMatchObject({count:10,genre:'Komedi romantis',mode:'own',formats:['Character Sheet']});
    const review=await ask({answers:{...ideas.resume.arguments.answers,ideaNumber:'10',selectedIdea:'Penjual lupa harga'}});
    const result=await ask(review.choices[0].next.arguments);
    expect(result.plan.genre).toBe('Komedi romantis');
    expect(result.delivery).toEqual({formats:['Character Sheet'],renderImage:false});
  });

  it('routes direct requests back to the same intake',async()=>{
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({data:catalog})));
    for (const name of ['generate_viral_ideas','flowstoryboard_pro','start_product_ad']) {
      const step = (await rpc('tools/call',{name,arguments:{categoryId:'product-story',productName:'Sabun'}})).body.result;
      expect(JSON.stringify(step)).not.toMatch(/kredit|credits?|render_storyboard_image|quoteToken/i);
      expect(step.structuredContent.stage).toBe('parameters');
      expect(step.structuredContent.questions.map(q=>q.id)).not.toContain('imageBRef');
      expect(step.structuredContent.answers).toMatchObject({
        productName: 'Sabun', aspectRatio: '9:16', duration: '30s', dialogLanguage: 'indonesian',
      });
    }
  });

  it('keeps the full 120-second preset and selected regional language in the blueprint',async()=>{
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
    const result = await executeTool('flowstoryboard_prepare_blueprint',{
      categoryId:'microdrama',duration:'1-3min',voiceoverLanguage:'JV',
    },{userId:'paid-fixture'});
    expect(result.structuredContent.timeline.total_seconds).toBe(120);
    expect(result.structuredContent.templates.image_json.panels).toHaveLength(8);
    expect(result.structuredContent.templates.image_json.grid_layout).toMatchObject({rows:2,columns:4});
    expect(result.structuredContent.templates.video_json.timeline).toHaveLength(8);
    expect(result.structuredContent.templates.image_json.negative_prompt).not.toContain('9 panels');
    expect(result.structuredContent.templates.video_json.audio_design.voiceover.language).toContain('Jawa');
    expect(result.structuredContent.negativePrompts.video_negative_prompt).not.toContain('other than Indonesian');
  });

  it('hands ideas, storyboard and vision off to host AI without backend AI requests', async () => {
    const call = vi.fn(async () => Response.json([]));
    vi.stubGlobal('fetch', call);
    const auth = { userId: 'paid-fixture' };
    const idea = await executeTool('generate_viral_ideas', { category: 'time-travel', timeTravelLocationId: 'world_hell_creek_dinosaurs' }, auth);
    expect(idea.structuredContent).toMatchObject({ task: 'ideas', execution: 'chat_host' });
    expect(idea.structuredContent.directives.join(' ')).toContain('Hell Creek');
    const story = await executeTool('flowstoryboard_pro', { categoryId: 'product-story', renderImage: true, duration: '15s', targetModel: 'google-veo-3-1' }, auth);
    expect(story.structuredContent).toMatchObject({ task: 'storyboard', execution: 'chat_host', inputs: { renderImage: true } });
    const { templates, productAdDirective } = story.structuredContent.blueprint;
    expect(story.structuredContent.blueprint.clipPlan.map((clip) => clip.panels)).toEqual([[1,2,3,4,5], [6,7,8,9]]);
    expect(templates.video_json.timeline[5].start_from).toContain('End state of shot 5');
    expect(templates.image_json.grid_layout.panel_numbers).toContain('zero panel numbers');
    expect(templates.image_json.on_screen_text.placements).toEqual([]);
    expect(templates.video_json.source_image).toContain('clean full-screen');
    expect(templates.video_json.on_screen_text.placements).toEqual([]);
    expect(productAdDirective).toContain('one verified benefit');
    expect(story.structuredContent.instructions).toContain('Extend atau frame terakhir');
    expect(story.structuredContent.delivery).toEqual({
      textBeforeImageRender: true,
      textBlocks: ['CODE BLOCK 1: Image JSON', 'CODE BLOCK 2: Video JSON', 'Prompt Video Teks', 'Kode per gambar/panel', 'Character Sheet'],
      quotaExhausted: 'text_only_no_fixprom_offer',
      safetyRefusal: 'safe_text_only_no_provider_fallback',
      unknownFailure: 'text_only_no_fixprom_offer',
    });
    expect(story.content[0].text).toContain('sebelum panggilan render gambar');
    const vision = await executeTool('analyze_vision_assets', { imageADataUrl: 'private-photo', productImage: 'private-reference' }, auth);
    expect(vision.structuredContent).toMatchObject({ execution: 'chat_host', task: 'vision' });
    expect(JSON.stringify([idea, story, vision])).not.toMatch(/kredit|credits?|render_storyboard_image|quoteToken/i);
    expect(JSON.stringify(vision)).not.toContain('private-photo');
    expect(JSON.stringify(vision)).not.toContain('private-reference');
    const reads = call.mock.calls.map(([url, options]) => {
      expect(options.method).toBe('GET');
      const target = new URL(url);
      expect(target.pathname).toBe('/rest/v1/system_settings');
      return target.searchParams.get('key');
    });
    expect(reads.sort()).toEqual([
      'eq.ai_model_gallery_overrides',
      'eq.category_prompt_overrides', 'eq.category_prompt_overrides',
      'eq.trend_radar_config', 'eq.trend_radar_config',
    ]);
  });
});

describe('Production plan in chat', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each(['affiliate-marketing','product-story'])('requires a real photo description before confirming %s', async categoryId => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({data:catalog})));
    const ask = async (args) => (await rpc('tools/call',{name:'start_flowstoryboard',
      arguments:{categoryId,...args}})).body.result.structuredContent;
    const details = await ask({});
    const ideas = await ask({answers:{...details.answers,productName:'Lensa',photo:'product',duration:'45s',format:'full'}});
    expect(ideas.inputs.count).toBe(10);
    const answers={...ideas.resume.arguments.answers,ideaNumber:'1',selectedIdea:'Detail lensa',imageBRef:'skip'};
    expect((await ask({answers})).stage).toBe('references');
    answers.imageBRef='Lensa hitam';
    const edited=await ask({answers});
    expect(edited.stage).toBe('review');
    expect((await ask({answers:{...answers,duration:'30s'},confirmReview:edited.review})).task).toBe('ideas');
    const result = await ask(edited.choices[0].next.arguments);
    expect(result.execution).toBe('chat_host');
    expect(result.plan.duration).toBe(45);
    expect(result.plan.segments).toHaveLength(6);
    expect(result.delivery.formats).toHaveLength(7);
    expect(result.templates).toBeUndefined();
  });
});
