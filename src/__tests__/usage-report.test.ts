import { afterEach, describe, expect, it, vi } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { createMeter, reportedUsage } from '../lib/flowstoryboard/openai-meter.mjs';
import { usageAdmin } from '../lib/flowstoryboard/usage-admin.mjs';
import {
  buildRows,
  metrics,
  filtered,
  emptyFilter,
  price,
  day,
  allocationNote,
  reportView,
  type Call,
  type Data,
} from '../lib/usage-report';
import { reportTable, xlsx, csv } from '../lib/usage-export';

afterEach(() => vi.unstubAllGlobals());
const url = 'https://api.openai.com/v1/responses';
const init = {
  headers: { Authorization: 'Bearer test-secret' },
  body: JSON.stringify({
    model: 'gpt-requested',
    tools: [{ type: 'image_generation', model: 'image-requested' }],
    input: 'sensitive-prompt',
  }),
};
const api = {
  model: 'gpt-actual',
  usage: { input_tokens: 100, input_tokens_details: { cached_tokens: 25 }, output_tokens: 50 },
  output: [{ type: 'image_generation_call', model: 'image-actual', result: 'sensitive-photo' }],
};
function setup() {
  const insert = vi.fn().mockResolvedValue({ error: null });
  const eq = vi.fn().mockResolvedValue({error:null});
  const update = vi.fn((_row: Record<string, unknown>)=>({eq}));
  const db = { from: () => ({ insert, update }) };
  return { insert, update, eq, db, meter: createMeter(db, 'user', 'develop_story', 'microdrama') };
}

describe('OpenAI usage', () => {
  it('records retries and key fallback without exposing the request or changing its response', async () => {
    const { meter, insert, update, eq } = setup();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ error: { message: 'sensitive-prompt' } }, { status: 403 }))
        .mockResolvedValueOnce(Response.json(api, { headers: { 'x-request-id': 'req_123' } })),
    );
    const request = meter.fetchFor('admin_image', 'image', 'test-backup');
    await request(url, init);
    const r = await request(url, { ...init, headers: { Authorization: 'Bearer test-backup' } });
    expect(await r.json()).toEqual(api);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[0][0]).toMatchObject({
      action_id: meter.actionId,
      source: 'admin_image',
      status: 'pending',
    });
    expect(update.mock.calls[0][0]).toMatchObject({status:'failed',total_tokens:null});
    expect(insert.mock.calls[1][0]).toMatchObject({
      action_id: meter.actionId,
      source: 'server_env_failover',
      status: 'pending',
      requested_model: 'gpt-requested',
      requested_image_model: 'image-requested',
    });
    expect(update.mock.calls[1][0]).toMatchObject({
      status: 'success',
      total_tokens: 150,
      cached_tokens: 25,
      images: 1,
      request_id: 'req_123',
      actual_model: 'gpt-actual',
      image_model: 'image-actual',
    });
    expect(eq.mock.calls[0][1]).toBe(insert.mock.calls[0][0].id);
    expect(eq.mock.calls[1][1]).toBe(insert.mock.calls[1][0].id);
    expect(JSON.stringify([insert.mock.calls,update.mock.calls])).not.toMatch(/test-secret|test-backup|sensitive-/);
  });
  it('records admin Gemini text and image calls without exposing the API key', async () => {
    const { meter, insert, update, eq } = setup();
    const gemUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        Response.json({
          modelVersion: 'gemini-helium',
          usageMetadata: {
            promptTokenCount: 200,
            cachedContentTokenCount: 50,
            candidatesTokenCount: 80,
            totalTokenCount: 280,
          },
          candidates: [
            {
              content: {
                parts: [{ inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } }],
              },
            },
          ],
        }),
      ),
    );
    await meter.fetchFor('admin_gemini', 'image')(gemUrl, {
      method: 'POST',
      headers: { 'x-goog-api-key': 'AQ.test-secret-gemini-key' },
      body: JSON.stringify({ contents: [] }),
    });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0][0]).toMatchObject({
      source: 'admin_gemini',
      phase: 'image',
      requested_model: 'gemini-helium',
      status:'pending',
    });
    expect(update.mock.calls[0][0]).toMatchObject({
      actual_model: 'gemini-helium',
      image_model: 'gemini-helium',
      input_tokens: 200,
      cached_tokens: 50,
      output_tokens: 80,
      total_tokens: 280,
      images: 1,
      status: 'success',
    });
    expect(JSON.stringify(insert.mock.calls)).not.toContain('AQ.test-secret-gemini-key');
  });
  it('excludes user keys and other providers', async () => {
    const { meter, insert, update, eq } = setup();
    vi.stubGlobal('fetch', vi.fn());
    await meter.fetchFor('client_custom', 'text')(url, init);
    await meter.fetchFor('server_env', 'text')('https://example.org/v1/responses', init);
    expect(insert).not.toHaveBeenCalled();
  });
  it('retains a network failure without inventing token counts', async () => {
    const { meter, insert, update, eq } = setup();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(meter.fetchFor('admin_primary', 'review')(url, init)).rejects.toThrow('offline');
    expect(insert.mock.calls[0][0]).toMatchObject({ status:'pending', phase:'review' });
    expect(update.mock.calls[0][0]).toMatchObject({status:'network_error',total_tokens:null,http_status:null});
  });
  it('fails closed before provider dispatch if no durable attempt can be created', async () => {
    const { meter, insert, update } = setup();
    const provider = vi.fn().mockResolvedValue(Response.json(api));
    vi.stubGlobal('fetch',provider);
    insert.mockRejectedValue(new Error('database'));
    await expect(meter.fetchFor('server_env','text')(url,init)).rejects.toMatchObject({code:'USAGE_METER_UNAVAILABLE',status:503});
    expect(provider).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(meter.blocked).toBe(true);
    expect(()=>meter.assertRecorded()).toThrow('Pencatatan');
    await expect(meter.fetchFor('server_env','review')(url,init)).rejects.toMatchObject({code:'USAGE_METER_UNAVAILABLE'});
    expect(provider).not.toHaveBeenCalled();
    expect(insert.mock.calls[0][0].id).toBe(insert.mock.calls[1][0].id);
  });
  it('preserves a pending attempt if the result write fails, never retries the provider', async () => {
    const { meter, insert, update, eq } = setup();
    const provider = vi.fn().mockResolvedValue(Response.json(api));
    vi.stubGlobal('fetch',provider);
    eq.mockRejectedValue(new Error('database'));
    const r=await meter.fetchFor('server_env','text')(url,init);
    expect(await r.json()).toEqual(api);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[0][0].status).toBe('pending');
  });
  it('records authenticated system jobs and retries only the same attempt ID', async () => {
    const { db, insert, update } = setup();
    const meter=createMeter(db,undefined,'cron_refresh_trends',undefined);
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json(api)));
    insert.mockRejectedValueOnce(new Error('database'));
    await meter.fetchFor('admin_gemini','text')(url,init);
    expect(insert.mock.calls[0][0]).toMatchObject({user_id:null,feature:'cron_refresh_trends'});
    expect(insert.mock.calls[1][0].id).toBe(insert.mock.calls[0][0].id);
    expect(update.mock.calls[0][0]).toMatchObject({status:'success'});
  });
  it('does not add cached input twice or treat missing counts as zero', () => {
    expect(
      reportedUsage({
        usage: { prompt_tokens: 30, prompt_tokens_details: { cached_tokens: 15 }, completion_tokens: 10 },
      }),
    ).toMatchObject({ total_tokens: 40, cached_tokens: 15 });
    expect(reportedUsage({ usage: { prompt_tokens: 30 } })).toMatchObject({
      total_tokens: null,
      cached_tokens: null,
    });
  });
});

const entry = { action_id: 'a', user_id: 'u', created_at: '2026-12-20T17:01:00Z', category_id: 'microdrama' };
const call = {
  ...entry,
  ...reportedUsage(api),
  id: 'c',
  status: 'success',
  feature: 'develop_story',
  source: 'admin_primary',
} as Call;
const rate = {
  model: 'gpt-actual',
  effective: '2026-12-21',
  input_usd: 2,
  cached_usd: 1,
  output_usd: 4,
  image_usd: 0.05,
  idr: 16000,
};
const tx = { ...entry, id: 't', amount: -3, balance_after: 7, action_type: 'develop_story', model: null };
const data: Data = {
  calls: [call, { ...call, id: 'retry', status: 'failed', total_tokens: null }],
  credits: [tx],
  users: [{ id: 'u', credits_balance: 7, email: 'u@example.com' }],
  rates: [rate],
};
describe('report', () => {
  it('groups by user and action and keeps independent legacy transactions', () => {
    const rows = buildRows({
      ...data,
      credits: [
        tx,
        { ...tx, user_id: 'other', id: 't1' },
        { ...tx, action_id: null, id: 't2' },
        { ...tx, action_id: null, id: 't3' },
      ],
    });
    expect(rows).toHaveLength(4);
    const m = metrics(rows);
    expect(m.used).toBe(12);
    expect(m.tokens).toBe(150);
    expect(m.issues).toBeGreaterThan(0);
  });
  it('uses WIB and rate in effect with cached input and image fees', () => {
    expect(day(entry.created_at)).toBe('2026-12-21');
    expect(price(call, [rate]).usd).toBeCloseTo(0.050375, 7);
    expect(price(call, [rate]).idr).toBeCloseTo(806);
    expect(price(call, [{ ...rate, effective: '2026-12-22' }]).usd).toBeUndefined();
    expect(price({ ...call, cached_tokens: null }, [rate]).usd).toBeUndefined();
    expect(price(call, [{ ...rate, image_usd: null }]).usd).toBeUndefined();
  });
  it('does not charge a debit per call, and filters calls before aggregation', () => {
    const rows = buildRows(data);
    expect(metrics(rows).used).toBe(3);
    const result = filtered(rows, {
      ...emptyFilter,
      from: '2026-12-21',
      to: '2026-12-21',
      status: 'success',
      query: 'U@EXAMPLE.COM',
      model: 'image-actual',
    });
    expect(result[0].calls).toHaveLength(1);
    expect(metrics(result).used).toBe(3);
    expect(filtered(rows, { ...emptyFilter, to: '2026-12-20' })).toHaveLength(0);
  });
  it('reports refunds, missing historic usage, and discrepancies with current profile', () => {
    const rows = buildRows({
      ...data,
      calls: [],
      credits: [{ ...tx, amount: 3, action_type: 'refund', balance_after: 8 }],
    });
    expect(metrics(rows)).toMatchObject({ refunds: 3, used: 0, incoming: 3, tokens: null, issues: 1 });
  });
  it('exports a single debit, numerical Excel cells and inert CSV text', () => {
    const table = reportTable(buildRows(data));
    expect(table.map((row) => row[8])).toEqual(['Kredit ±', -3, undefined]);
    const sheet = strFromU8(unzipSync(xlsx(table))['xl/worksheets/sheet1.xml']);
    expect(sheet.match(/<v>-3<\/v>/g)).toHaveLength(1);
    expect(csv([[' =formula', -3]])).toContain("' =formula");
  });
});
describe('Master only', () => {
  it.each([
    ['pin', 'superadmin'],
    ['jwt_admin', 'admin'],
    ['jwt_admin', null],
  ])('rejects %s and role %s', async (method, role) => {
    const db = {
      from: vi.fn(() => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role } }) }) }),
      })),
    };
    const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
    for (const action of ['usage_access', 'usage_rate', 'usage_report']) {
      await usageAdmin(db, { userId: 'u', method }, { query: {} }, res, action);
      expect(res.status).toHaveBeenLastCalledWith(403);
    }
    expect(db.from).not.toHaveBeenCalledWith('openai_usage_calls');
  });
  it('only accepts a verified superadmin, even for tariff writes', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const db = {
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'superadmin' } }) }) }),
        upsert,
      }),
    };
    const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
    const auth = { userId: 'u', method: 'jwt_admin' };
    await usageAdmin(db, auth, { body: { rate: { ...rate, idr: -1 } } }, res, 'usage_rate');
    expect(res.status).toHaveBeenCalledWith(400);
    await usageAdmin(db, auth, { body: { rate: { ...rate, private: 'never' } } }, res, 'usage_rate');
    expect(upsert).toHaveBeenCalledExactlyOnceWith(rate, { onConflict: 'model,effective' });
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
  });
});

describe('simplified admin report', () => {
  it('separates API calls and credit transactions without hiding independent rows', () => {
    const rows=buildRows({...data, credits:[tx,{...tx,id:'legacy',action_id:null}]});
    expect(reportView(rows,'api')).toHaveLength(1);
    expect(reportView(rows,'credits')).toHaveLength(2);
    expect(metrics(reportView(rows,'api')).calls).toHaveLength(2);
  });
  it('recognizes historical subscription allocation as a reset rather than a net grant', () => {
    const prior={...tx,id:'initial',created_at:'2026-12-09T00:00:00Z',amount:350,balance_after:350,action_type:'subscription_grant'};
    const reset={...prior,id:'reset',created_at:'2026-12-16T00:00:00Z'};
    const rows=buildRows({...data,calls:[],credits:[prior,reset],users:[{...data.users[0],credits_balance:350}]});
    expect(metrics(rows)).toMatchObject({incoming:350,allocations:1,issues:0});
    expect(allocationNote(rows.flatMap(r=>r.credits).find(c=>c.id==='reset')!)).toContain('saldo sebelumnya 350');
    const changed=buildRows({...data,calls:[],credits:[prior,reset],users:[{...data.users[0],credits_balance:349}]});
    expect(metrics(changed).issues).toBe(1);
  });
  it('counts pending and missing successful token reports separately, never treats missing as zero',()=>{
    const rows=buildRows({...data,calls:[{...call,user_id:null,id:'system',status:'pending',total_tokens:null}],credits:[]});
    expect(rows[0].userId).toBe('system');
    expect(metrics(rows)).toMatchObject({pending:1,unknownUsage:1,missingSuccessfulUsage:0,tokens:null});
  });
});

it('uses Gemini reported thought tokens and counts only actual image parts', ()=>{
  expect(reportedUsage({
    modelVersion:'gemini-test',
    usageMetadata:{promptTokenCount:100,candidatesTokenCount:20,thoughtsTokenCount:30,totalTokenCount:150},
    candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:'image'}},{inlineData:{mimeType:'audio/wav',data:'not-image'}}]}}]
  })).toMatchObject({input_tokens:100,output_tokens:50,total_tokens:150,images:1});
});

it('does not silently bypass accounting for a new or unrecognized platform key source',async()=>{
  const {meter,insert}=setup();
  const provider=vi.fn();
  vi.stubGlobal('fetch',provider);
  await expect(meter.fetchFor('new_admin_source','text')(url,init)).rejects.toMatchObject({code:'USAGE_METER_UNAVAILABLE'});
  expect(provider).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
});
