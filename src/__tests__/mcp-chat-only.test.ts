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

  it('does not advertise UI metadata or serve old widget HTML', async () => {
    const hello = await rpc('initialize');
    expect(hello.status).toBe(200);
    expect(hello.body.result.capabilities).toEqual({ tools: {} });
    expect(hello.body.result.instructions).toContain('Tampilkan hanya dua pilihan');
    const list = (await rpc('tools/list')).body.result.tools;
    expect(list).toHaveLength(17);
    expect(JSON.stringify([hello.body.result, list])).not.toMatch(/kredit|credits?|render_storyboard_image|quoteToken/i);
    expect(hello.body.result.instructions).toContain('Di Gemini gunakan hanya akun Gemini pengguna');
    expect(hello.body.result.instructions).toContain('Jangan tambahkan catatan biaya');
    expect(list.every((tool) => !tool._meta?.ui && !tool._meta?.['openai/outputTemplate'])).toBe(true);
    expect((await rpc('resources/list')).body.result.resources).toEqual([]);
    const old = await rpc('resources/read', { uri: 'ui://widget/flowstoryboard-quick-studio.html' });
    expect(old.status).toBe(404);
    expect(old.body.result).toBeUndefined();
  });

  it('starts with exactly two paths and counts only currently active viral categories', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: catalog })));
    const show = async (args) => (await rpc('tools/call', { name: 'start_flowstoryboard', arguments: args })).body.result;
    const home = await show({});
    expect(home.structuredContent.choices.map((choice) => choice.label)).toEqual([
      'Produk Affiliate & Iklan', '2 Kategori Ide Konten Viral',
    ]);
    expect(home.content[0].text).not.toContain('Perjalanan Waktu');
    const commercial = await show(home.structuredContent.choices[0].next.arguments);
    expect(commercial.structuredContent.choices.map((choice) => [choice.label, choice.next.tool])).toEqual([
      ['Iklan Cinematic Professional', 'start_product_ad'], ['Affiliate Vlog UGC', 'start_flowstoryboard'],
    ]);
    const viral = await show(home.structuredContent.choices[1].next.arguments);
    expect(viral.structuredContent.choices.map((choice) => choice.id)).toEqual(['time-travel', 'microdrama']);
    const picked = await show(viral.structuredContent.choices[0].next.arguments);
    expect(picked.structuredContent.stage).toBe('brief');
    expect(picked.structuredContent.questions.map(q=>q.id)).toEqual(['timeTravelLocationId','duration','cameraMode','references']);
    expect(picked.structuredContent.answers.action).toBe('render');
    expect(picked.content[0].text).toContain('Detik terakhir Titanic');
  });

  it('keeps supplied parameters, requests selected attachments and binds confirmation to the review', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({data:catalog})));
    const answers = {mode:'guided',duration:'30s',aspectRatio:'16:9',action:'storyboard',modelMode:'custom',
      timeTravelLocationId:'world_hell_creek_dinosaurs',topic:'Dinosaurus',dialogLanguage:'none'};
    const ask = async (confirmReview?) => (await rpc('tools/call',{name:'start_flowstoryboard',
      arguments:{categoryId:'time-travel',answers,confirmReview}})).body.result.structuredContent;
    let result = await ask();
    const asked = [];
    for(let i=0;i<24 && result.stage!=='review';i++){
      for(const q of result.questions){
        asked.push(q.id);
        answers[q.id]=q.id==='imageARef'?'Wajah dan rambut ikal':q.options[0].id;
      }
      result=await ask();
    }
    expect(result.stage).toBe('review');
    expect(asked).toContain('imageARef');
    expect(asked).not.toContain('duration');
    expect(asked).not.toContain('dialogueMode');
    answers.duration='60s';
    const change=await ask(result.review);
    expect(change.stage).toBe('review');
    const done=await ask(change.review);
    expect(done.inputs).toMatchObject({duration:'60s',aspectRatio:'16:9',voiceoverLanguage:'NONE',renderImage:false,
      imageARef:'Wajah dan rambut ikal',timeTravelLocationId:answers.timeTravelLocationId});
    expect(done.instructions).toContain('jangan merender');
  });

  it('routes direct requests back to the same intake',async()=>{
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({data:catalog})));
    for (const name of ['generate_viral_ideas','flowstoryboard_pro','start_product_ad']) {
      const step = (await rpc('tools/call',{name,arguments:{categoryId:'product-story',productName:'Sabun'}})).body.result;
      expect(JSON.stringify(step)).not.toMatch(/kredit|credits?|render_storyboard_image|quoteToken/i);
      expect(step.structuredContent.stage).toBe('video');
      expect(step.structuredContent.questions.map(q=>q.id)).toEqual(['aspectRatio','visualStyleId','duration','dialogLanguage','dialogueMode','targetModel']);
    }
  });

  it('keeps the full 120-second preset and selected regional language in the blueprint',async()=>{
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
    const result = await executeTool('flowstoryboard_prepare_blueprint',{
      categoryId:'microdrama',duration:'1-3min',voiceoverLanguage:'JV',
    },{userId:'paid-fixture'});
    expect(result.structuredContent.timeline.total_seconds).toBe(120);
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
      textBlocks: ['CODE BLOCK 1: Image JSON', 'CODE BLOCK 2: Video JSON', 'Kode per gambar/panel'],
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
    const settings = await ask({});
    const answers = Object.fromEntries(settings.questions.map(q=>[q.id,q.options[0].id]));
    expect(answers.visualStyleId).toBe(categoryId==='product-story'?'cinematic':'pov');
    const details = await ask({answers});
    expect(details.questions.filter(q=>q.required).map(q=>q.id)).toEqual(['productName','imageBRef']);
    Object.assign(answers,{productName:'Lensa',imageBRef:'skip'});
    expect((await ask({answers})).stage).toBe('product');
    answers.imageBRef='Lensa hitam';
    const review = await ask({answers});
    answers.duration='45s';
    const edited = await ask({answers,confirmReview:review.review});
    expect(edited.stage).toBe('review');
    const result = await ask(edited.choices[0].next.arguments);
    expect(result.execution).toBe('chat_host');
    expect(result.plan.duration).toBe(45);
    expect(result.plan.segments).toHaveLength(6);
    expect(result.instructions).toContain('prompt gambar pengganti');
    expect(result.templates).toBeUndefined();
  });
});
