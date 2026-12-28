import { waitUntil } from '@vercel/functions';

const table = 'studio_deliveries';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const valid = (id) => typeof id === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
const waitMessage = 'Pekerjaan tertunda. Buka kembali Studio untuk melanjutkan.';
const cutoff = () => new Date(Date.now() - 86400000).toISOString();

export async function deliveryRequest({ db, uid, req, res, handler, mint }) {
  const started = Date.now();
  const { action, payload = {}, deliveryId: id } = req.body;
  res.setHeader('Cache-Control', 'private, no-store');
  const owned = (q) => q.eq('user_id', uid).eq('id', id);
  const fail = (message = waitMessage) => res.status(503).json({ message });
  if (action === 'studio_list') {
    const { data, error } = await db
      .from(table)
      .select('id,stage,created_at,updated_at,project_id,episode,message')
      .eq('user_id', uid)
      .neq('stage', 'saved')
      .gt('created_at', cutoff())
      .order('created_at', { ascending: false })
      .limit(8);
    return error ? fail() : res.status(200).json({ jobs: (data || []).filter(job => Number(job.episode)>0) });
  }
  if (!valid(id)) return res.status(400).json({ error: 'INVALID_JOB' });
  const write = async (patch, stage) => {
    let q = owned(db.from(table).update({ ...patch, updated_at: new Date().toISOString() }));
    if (stage) q = q.eq('stage', stage);
    const { error, data } = await q.select('id').maybeSingle();
    if (error) throw Error('delivery write');
    return !!data;
  };
  if (action === 'studio_ack') {
    // Keep the primary key as an idempotency tombstone, discard private data after saving.
    await owned(db.from(table).update({ story: null, context: null, image: null, stage: 'saved' })).in(
      'stage',
      ['ready', 'error'],
    );
    return res.status(200).json({ success: true });
  }
  const invoke = async (action, payload) => {
    const response = {
      setHeader() {},
      getHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(body) {
        this.body = body;
      },
      end() {},
    };
    if (action === 'render_storyboard_image')
      response.commitImage = async (nonce, result) => {
        const image = {
          success: true,
          imageDataUrl: result.imageDataUrl,
          modelUsed: result.modelUsed,
          size: result.size,
          aspectRatio: result.aspectRatio,
          quality: 'medium',
          panelCount: result.panelCount,
          bundledFromStoryboard: true,
        };
        const { data, error } = await db.rpc('finish_studio_delivery', {
          p_user: uid,
          p_id: id,
          p_action: nonce,
          p_image: image,
        });
        if (error) throw Error('delivery settlement');
        return data;
      };
    const { customApiKey, byokProvider, byokTextModel, byokImageModel } = req.body;
    await handler(
      {
        method: 'POST',
        headers: req.headers,
        body: { action, payload, customApiKey, byokProvider, byokTextModel, byokImageModel },
      },
      response,
    );
    return { code: response.code || 500, body: response.body || {} };
  };
  const render = async (story, ctx) => {
    const { idea, episodicConfig, ...refs } = ctx;
    const { body } = await invoke('render_storyboard_image', {
      ...refs,
      categoryId: idea.categoryId,
      imagePromptJson: story.package.imagePromptJson,
      scenes: story.package.scenes,
      aspectRatio: story.package.imagePromptJson.aspect_ratio,
      bundleRenderToken: story.bundleRenderToken,
    });
    if (body.success) {
      if (!story.bundleRenderToken.includes('.r2-'))
        await write({ image: body, stage: 'ready' }, 'rendering');
      return;
    }
    await write({ stage: 'error', message: body.message || waitMessage }, 'rendering');
  };
  const start = async () => {
    let result = await invoke('develop_story', payload);
    if (
      !result.body.success &&
      [502, 503].includes(result.code) &&
      Date.now() - started < 50000 &&
      (result.body.creditsCost === 0 || result.body.error === 'AI_GATEWAY_FAILED') &&
      !/BUNDLE|CREDIT|METER|QUOTA|POLICY/.test(result.body.error || '')
    ) {
      await pause(2000);
      result = await invoke('develop_story', payload);
    }
    const story = result.body;
    if (!story.success || !story.package) {
      await write(
        { stage: 'error', message: story.message || 'Layanan AI belum mengirim hasil.' },
        'writing',
      );
      return;
    }
    // Never store request headers, credentials or model settings.
    const {
      idea,
      episodicConfig,
      modelImage,
      coStarImage,
      productImage,
      dramaCast,
      referenceLockMode,
      productBrandName,
      cameraMode,
      timeTravelLocationId,
      customTimeTravelLocation,
      dialogLanguage,
      aspectRatio,
      duration,
      visualStyle,
      platform,
      targetModel,
      customTopic,
      dialogueMode,
    } = payload;
    const context = {
      idea,
      episodicConfig,
      modelImage,
      coStarImage,
      productImage,
      dramaCast,
      referenceLockMode,
      productBrandName,
      cameraMode,
      timeTravelLocationId,
      customTimeTravelLocation,
      dialogLanguage,
      aspectRatio,
      duration,
      visualStyle,
      platform,
      targetModel,
      timeTravelUserBrief: customTopic,
      dialogueMode,
    };
    const bundled = !!(story.includedImageRender && story.bundleRenderToken);
    if (!(await write({ story, context, stage: bundled ? 'rendering' : 'ready' }, 'writing'))) return;
    if (bundled && Date.now() - started > 108000 && story.bundleRenderToken.includes('.r2-')) {
      await write({ stage: 'queued' }, 'rendering');
      return;
    }
    if (bundled)
      await render(story, context).catch(() => write({ stage: 'error', message: waitMessage }, 'rendering'));
  };
  const background = (task, stage) =>
    waitUntil(
      task().catch(async () => {
        await write({ stage: 'error', message: waitMessage }, stage).catch(() => {});
      }),
    );
  if (action === 'studio_image') {
    const parent = String(req.body.parentProject || '').slice(0, 100);
    if (!parent || payload.bundleRenderToken) return res.status(400).json({error:'INVALID_IMAGE_JOB'});
    // Negative episode numbers distinguish explicit image-only requests from story deliveries.
    const episode = -Math.min(12, Math.max(1, Math.trunc(Number(req.body.episode)) || 1));
    const { error } = await db.from(table).insert({ user_id: uid, id, stage:'rendering', episode, project_id:parent });
    if (error?.code === '23505') {
      // Replay the same job or recover an already active render for this owner/project/episode.
      const { data: same } = await owned(db.from(table).select('id,stage')).maybeSingle();
      if (same) return res.status(202).json({id:same.id});
      const {data: existing} = await db.from(table).select('id').eq('user_id',uid).eq('project_id',parent)
        .eq('episode',episode).in('stage',['rendering','ready']).maybeSingle();
      if (existing) return res.status(202).json({id:existing.id});
      return res.status(409).json({message:'Pekerjaan gambar belum dapat dikonfirmasi. Jangan ulangi render.'});
    }
    if (error) return fail();
    background(async()=>{
      const {body} = await invoke('render_storyboard_image',payload);
      if (body.success && body.imageDataUrl) await write({stage:'ready',image:body},'rendering');
      else await write({stage:'error',message:body.message || waitMessage},'rendering');
    },'rendering');
    return res.status(202).json({id});
  }
  if (action === 'develop_story') {
    const parent = String(req.body.parentProject || '').slice(0, 100) || null;
    const episode = Math.min(12, Math.max(1, Number(payload?.episodicConfig?.episodeNumber) || 1));
    const { error } = await db
      .from(table)
      .insert({ user_id: uid, id, stage: 'writing', episode, project_id: parent });
    if (error?.code === '23505' && parent) {
      const { data: existing } = await db
        .from(table)
        .select('id')
        .eq('user_id', uid)
        .eq('project_id', parent)
        .eq('episode', episode)
        .in('stage', ['writing', 'queued', 'rendering', 'pending', 'ready'])
        .maybeSingle();
      if (existing) return res.status(202).json({ id: existing.id });
    }
    if (error && error.code !== '23505') return fail();
    if (!error) {
      background(start, 'writing');
      waitUntil(Promise.resolve(db.from(table).delete().lt('created_at', cutoff())).catch(() => {}));
    }
    return res.status(202).json({ id });
  }
  const fields = 'stage,message,updated_at,attempts,project_id';
  const columns =
    payload.part === 'image'
      ? 'image'
      : payload.part === 'story'
        ? payload.context
          ? 'story,context'
          : 'story'
        : '';
  const { data: row, error } = await owned(db.from(table).select(fields + (columns ? ',' + columns : '')))
    .gt('created_at', cutoff())
    .maybeSingle();
  if (error) return fail();
  if (!row || row.stage === 'saved') return res.status(404).json({ message: 'Pekerjaan tidak aktif.' });
  if (row.stage === 'queued') {
    const { data: job } = await owned(db.from(table).select('story,context')).maybeSingle();
    if (job?.story && (await write({ stage: 'rendering' }, 'queued'))) {
      background(async () => {
        const nonce = job.story.bundleRenderToken.split('.')[2];
        const { data } = await db
          .from('storyboard_reservations')
          .update({ expires_at: new Date(Date.now() + 240000).toISOString() })
          .eq('user_id', uid)
          .eq('action_id', nonce.slice(3))
          .eq('state', 'held')
          .select('action_id')
          .maybeSingle();
        if (!data) throw Error('reservation unavailable');
        await render({ ...job.story, bundleRenderToken: mint(uid, nonce) }, job.context);
      }, 'rendering');
    }
    row.stage = 'rendering';
  }
  // Legacy pending jobs may already have reached the provider. Preserve their story
  // and report the uncertain result instead of sending the image again.
  if (row.stage === 'pending') {
    const message = 'Status render sebelumnya belum dapat dipastikan. Naskah tetap tersimpan; tidak ada render otomatis baru.';
    await write({ stage: 'error', message }, 'pending');
    row.stage = 'error';
    row.message = message;
  }
  if (['writing', 'rendering'].includes(row.stage) && Date.now() - Date.parse(row.updated_at) > 310000) {
    await write({ stage: 'error', message: waitMessage }, row.stage);
    row.stage = 'error';
    row.message = waitMessage;
  }
  if (row.stage === 'error' && !columns) {
    const { data } = await owned(db.from(table).select('id').not('story', 'is', null)).maybeSingle();
    row.hasStory = !!data;
  }
  if (payload.part === 'story' && !payload.context) delete row.context;
  if (row.story?.bundleRenderToken) row.story.bundleRenderToken = 'job:' + id;
  // Fit large data URLs under the function response limit without discarding a successful render.
  const size = 3000000;
  if (row.image?.imageDataUrl?.length > size) {
    const offset = Math.max(0, Math.trunc(Number(payload.offset) || 0));
    const url = row.image.imageDataUrl;
    row.image.imageDataUrl = url.slice(offset, offset + size);
    row.nextOffset = offset + size < url.length ? offset + size : null;
  }
  return res.status(200).json(row);
}
