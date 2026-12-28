import { afterEach, expect, it, vi } from 'vitest';
import handler from '../../api/generate.js';

const { charge, hold, usage } = vi.hoisted(() => ({ charge: vi.fn(), hold: vi.fn(), usage:{rows:new Map(),fail:false} }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'test-user' } } }) },
    rpc: async (name, params) => {
      if (name === 'storyboard_reservation') {
        hold(params);
        return { data: { ok: true, balance: 272 } };
      }
      if (name !== 'deduct_user_credits') return { data: false };
      charge(params.deduct_amount);
      return { data: { success: true, balance: 272 - params.deduct_amount } };
    },
    from: (table) => ({
      async insert(row) {
        if (table !== 'openai_usage_calls' || usage.fail) return { error:{ code:'DB_UNAVAILABLE' } };
        if (usage.rows.has(row.id)) return { error:{ code:'23505' } };
        usage.rows.set(row.id,{...row});
        return {error:null};
      },
      update(result) {
        return {eq:async (column,id)=>{
          const existing=usage.rows.get(id);
          if (table!=='openai_usage_calls' || column!=='id' || !existing) return {error:{code:'MISSING_ATTEMPT'}};
          usage.rows.set(id,{...existing,...result}); return {error:null};
        }};
      },
      select() {
        return this;
      },
      eq() {
        return this;
      },
      in: async () => ({ data: [] }),
      maybeSingle: async () => ({
        data: table === 'profiles' ? { plan_tier: 'pro', credits_balance: 272 } : null,
      }),
    }),
  }),
}));

import { lines, panels, beats } from './fixtures/drama-conversation.mjs';
const storyBeats = beats.map((beat) => beat.replace('gak', 'tidak'));
const idea = {
  title: 'Dua Tanda Tangan',
  hook: 'Darman merobek kartu akses Rani.',
  premise: 'Rani harus membuktikan siapa yang mencairkan dana sebelum berkas dibawa pergi.',
  synopsis: 'Rani menemukan tanda tangan temannya.',
  storyBeats,
  ending: 'Sinta menunduk dan terdiam.',
  conflict: 'Darman menghalangi Rani.',
};
afterEach(() => {
  usage.rows.clear();
  usage.fail=false;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  hold.mockReset();
  charge.mockReset();
});
it.each([true, false])('only bills verified dialogue when connected=%s', async (connected) => {
  vi.stubEnv('OPENAI_API_KEY', 'sk-test-only-dialogue-credential');
  const request = vi.fn(async (url, init) => {
    if (!String(url).endsWith('/chat/completions')) return Response.json([]);
    const payload = JSON.parse(init.body);
    const edit = payload.messages[0].content.includes('Sunting setiap rangkaian');
    const content = JSON.stringify(edit ? { reviews: [{ index: 0, connected, panels }] } : { ideas: [idea] });
    return Response.json({
      model: 'test',
      choices: [{ message: { content } }],
      usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
    });
  });
  vi.stubGlobal('fetch', request);
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  await handler(
    {
      method: 'POST',
      headers: { authorization: 'Bearer test' },
      body: {
        action: 'generate_ideas',
        payload: {
          categoryId: 'microdrama',
          categoryName: 'Microdrama',
          count: 1,
          duration: '60s',
          dialogLanguage: 'indonesian',
          episodicConfig: { totalEpisodes: 1, episodeNumber: 1, episodeCountMode: 'manual' },
        },
      },
    },
    res,
  );
  expect(res.code, res.body?.message || res.body?.error).toBe(connected ? 200 : 422);
  if (connected) {
    expect(res.body.ideas[0].storyBeats[0]).toContain('Kamu gak boleh masuk!');
    expect(res.body.ideas[0].storyBeats[7]).toBe(lines[7][1]);
    expect(charge.mock.calls).toEqual([[1]]);
  } else expect(charge).not.toHaveBeenCalled();
});
it.each([[true,true],[false,true],[true,false],[false,false]])(
  'keeps the original ending without editorial rejection, silent=%s, bundle=%s',
  async (repaired,bundleImageRender) => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-test-only-dialogue-credential');
    let edits = 0;
    const characters = ['Darman', 'Rani', 'Sinta'].map((name) => ({
      name,
      role: name,
      clothing: 'White cotton shirt with a blue linen jacket',
    }));
    const scenes = panels.map((row, i) => ({
      ...row,
      englishAction:
        'Rani looks across the desk at Darman as Sinta reaches for document number ' + (i + 1) + '.',
      action: lines[i][1],
      dialogueIntent: 'Bertanya soal berkas',
      dialogueRespondsTo: 'Bukti di meja',
      visibleCharacters: ['Rani', 'Darman', 'Sinta'],
      silentBeatReason: row.dialogue ? '' : 'Sinta terdiam.',
    }));
    const extra = {
      ...scenes.at(-1),
      dialogueSpeaker: 'Darman',
      dialogue: 'Mau aku sebut nama kedua?',
      reactionOnly: false,
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        if (!String(url).endsWith('/chat/completions')) return Response.json([]);
        const { messages } = JSON.parse(init.body);
        const edit = messages[0].content.includes('visual-continuity and dialogue editor');
        if (edit) {
          edits++;

        }
        const content = JSON.stringify(
          edit
            ? { panels: repaired && edits === 2 ? scenes : [...scenes.slice(0, -1), extra], unresolved: [] }
            : { characters, scenes:repaired?scenes:[...scenes.slice(0,-1),extra] },
        );
        return Response.json({
          model: 'test',
          choices: [{ message: { content } }],
          usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
        });
      }),
    );
    const res = {
      setHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(body) {
        this.body = body;
      },
    };
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer test' },
        body: {
          action: 'develop_story',
          payload: {
            idea: { ...idea, categoryId: 'microdrama' },
            bundleImageRender,
            targetSceneCount: 8,
            duration: '60s',
            dialogLanguage: 'indonesian',
            episodicConfig: { totalEpisodes: 1, episodeNumber: 1, episodeCountMode: 'manual' },
          },
        },
      },
      res,
    );
    expect(edits).toBe(0);
    expect(res.code,res.body?.message).toBe(200);
    if (repaired) {
      expect(res.body.package.scenes[6].dialogue).toContain(lines[6][2]);
      expect(res.body.package.scenes[7].dialogue).toBeFalsy();
    } else expect(res.body.package.scenes.at(-1).dialogue).toContain(extra.dialogue);
    if (bundleImageRender) {
      expect(hold).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({p_step:'hold',p_user:'test-user'}));
      expect(res.body.creditsCost).toBe(0);
      expect(res.body.newBalance).toBe(272);
      expect(res.body.bundleRenderToken).toContain('.r2-' + hold.mock.calls[0][0].p_action + '.');
      expect(charge).not.toHaveBeenCalled();
    } else {
      expect(hold).not.toHaveBeenCalled();
      expect(charge.mock.calls).toEqual([[3]]);
      expect(res.body.creditsCost).toBe(3);
      expect(res.body.includedImageRender).toBe(false);
      expect(res.body.bundleRenderToken).toBeUndefined();
    }
  },
);
