import { it, expect, vi } from 'vitest';
import { deliveryRequest } from '../lib/flowstoryboard/studio-delivery.mjs';
import { fitScenes, fitDrama } from '../lib/flowstoryboard/delivery.mjs';
import { storyboard } from '../lib/flowstoryboard/master-narrative.mjs';
const pending = vi.hoisted(() => []);
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => pending.push(p) }));

function fakeDatabase() {
  const rows = [];
  return {
    rows,
    from() {
      const tests = [];
      let op = () => {};
      const matches = () => rows.filter((r) => tests.every((fn) => fn(r)));
      const run = () => {
        const found = matches();
        found.forEach(op);
        return { data: found.map((r) => structuredClone(r)) };
      };
      return {
        select() {
          return this;
        },
        delete() {
          return this;
        },
        update(values) {
          op = (r) => Object.assign(r, values);
          return this;
        },
        eq(k, v) {
          tests.push((r) => r[k] === v);
          return this;
        },
        in(k, v) {
          tests.push((r) => v.includes(r[k]));
          return this;
        },
        gt() {
          return this;
        },
        lt() {
          return this;
        },
        insert(r) {
          if (
            rows.some(
              (row) => row.id === r.id || (row.project_id === r.project_id && row.episode === r.episode),
            )
          )
            return { error: { code: '23505' } };
          rows.push({ ...r, attempts: 0 });
          return {};
        },
        maybeSingle() {
          return { data: run().data[0] };
        },
        then(ok) {
          ok(run());
        },
      };
    },
    rpc: vi.fn(async (name, args) => {
      expect(name).toBe('finish_studio_delivery');
      const r = rows.find((r) => r.id === args.p_id && r.user_id === args.p_user && r.stage === 'rendering');
      if (!r) return { data: { ok: false } };
      Object.assign(r, { stage: 'ready', image: args.p_image });
      return { data: { ok: true } };
    }),
  };
}
it('finishes episode 2 after disconnect and returns one paid result across reloads and two job IDs', async () => {
  const db = fakeDatabase();
  const id = crypto.randomUUID();
  const handler = vi.fn(async (req, res) => {
    if (req.body.action === 'develop_story')
      return res
        .status(200)
        .json({
          success: true,
          includedImageRender: true,
          bundleRenderToken: 'owner.time.r2-abc.sig',
          package: { scenes: [{ action: 'Ketukan' }], imagePromptJson: {} },
        });
    expect(db.rows[0].story.package.scenes[0].action).toBe('Ketukan');
    await res.commitImage('abc', { imageDataUrl: 'fixture' });
    res.status(200).json({ success: true });
  });
  async function request(action, part, uid = 'owner', deliveryId = id) {
    const req = {
      headers: { authorization: 'fixture-header' },
      body: {
        action,
        deliveryId,
        parentProject: 'perahu',
        customApiKey: 'fixture-secret',
        payload: { idea: { categoryId: 'microdrama' }, episodicConfig: { episodeNumber: 2 }, part },
      },
    };
    const res = {
      setHeader() {},
      status(code) {
        this.code = code;
        return this;
      },
      json(body) {
        this.body = body;
      },
    };
    await deliveryRequest({ db, uid, req, res, handler });
    return res;
  }
  expect((await request('develop_story')).code).toBe(202);
  await Promise.all(pending.splice(0));
  expect((await request('develop_story', null, 'owner', crypto.randomUUID())).body.id).toBe(id);
  expect((await request('studio_status', 'image', 'other')).code).toBe(404);
  expect((await request('studio_status', 'story')).body.story.bundleRenderToken).toBe('job:' + id);
  expect((await request('studio_status', 'image')).body.image.imageDataUrl).toBe('fixture');
  expect(JSON.stringify(db.rows)).not.toMatch(/fixture-secret|fixture-header/);
  expect(handler).toHaveBeenCalledTimes(2);
  expect(db.rpc).toHaveBeenCalledTimes(1);
  await request('studio_ack');
  expect((await request('studio_status', 'image')).code).toBe(404);
  expect(db.rows[0].image).toBeNull();
});
it('preserves spoken words when splitting and combining actions', () => {
  const line =
    'Pak, coba lihat ada yang melambaikan tangannya dari balik jaring di belakang perahu kita itu!';
  const input = {
    scenes: [{ action: 'Lampu padam', turns: [{ line, speaker: 'Rian' }], endCard: 'BERSAMBUNG' }],
  };
  const out = storyboard(fitDrama(input, 8), 8, 30, true);
  const beats = out.scenes.flatMap((s) => s.beats);
  expect(beats.flatMap((b) => b.turns.map((t) => t.line)).join(' ')).toBe(line);
  expect(beats.at(-1).endCard).toBe('BERSAMBUNG');
  expect(beats.at(-1).end).toBe(30);
  const scenes = Array.from({ length: 10 }, (_, i) => ({ action: 'Action ' + i, dialogue: String(i) }));
  for (const n of [1, 2, 4, 6, 8, 9])
    expect(
      fitScenes({ scenes }, n)
        .scenes.map((s) => s.dialogue)
        .join(' '),
    ).toBe('0 1 2 3 4 5 6 7 8 9');
  expect(() => fitScenes({}, 8)).toThrow();
});

it.each([true,false])('requests one standalone image across duplicate IDs and refresh (provider success: %s)', async success => {
  const db = fakeDatabase();
  const id = crypto.randomUUID();
  let providerCalls = 0;
  let charges = 0;
  const handler = vi.fn(async (req,res) => {
    expect(req.body.action).toBe('render_storyboard_image');
    providerCalls++;
    if (success) {
      charges += 15;
      res.status(200).json({success:true,imageDataUrl:'fixture',creditsCost:15,newBalance:85});
    } else res.status(504).json({success:false,error:'IMAGE_EDIT_TIMEOUT',message:'Outcome uncertain'});
  });
  async function request(action, deliveryId=id, uid='owner', part='') {
    const req = {headers:{authorization:'fixture'},body:{action,deliveryId,parentProject:'series',episode:2,payload:{part}}};
    const res={setHeader(){},status(n){this.code=n;return this;},json(body){this.body=body;}};
    await deliveryRequest({db,uid,req,res,handler});
    return res;
  }
  expect((await request('studio_image')).code).toBe(202);
  await Promise.all(pending.splice(0));
  expect((await request('studio_image')).body.id).toBe(id);
  expect((await request('studio_status',id,'other','image')).code).toBe(404);
  const status=await request('studio_status',id,'owner','image');
  expect(status.body.stage).toBe(success?'ready':'error');
  if(success) expect(status.body.image.creditsCost).toBe(15);
  else expect(status.body.image).toBeUndefined();
  // Polling never sends a second request, even when the provider response was ambiguous.
  await request('studio_status',id,'owner','image');
  await Promise.all(pending.splice(0));
  expect(providerCalls).toBe(1);
  expect(charges).toBe(success?15:0);
});

it('never resubmits legacy pending image jobs after a timeout', async () => {
  const db=fakeDatabase(),id=crypto.randomUUID(),handler=vi.fn();
  db.rows.push({id,user_id:'owner',stage:'pending',attempts:0,updated_at:'2026-01-01',story:{package:{scenes:[]}}});
  const res={setHeader(){},status(n){this.code=n;return this;},json(body){this.body=body;}};
  await deliveryRequest({db,uid:'owner',req:{body:{action:'studio_status',deliveryId:id,payload:{part:'story'}}},res,handler});
  expect(res.body.stage).toBe('error');
  expect(res.body.story.package).toBeDefined();
  expect(handler).not.toHaveBeenCalled();
});
