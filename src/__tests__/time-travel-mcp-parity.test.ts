// @ts-nocheck
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  alignGatewayTimeTravelStoryboard,
  buildGatewayTimeTravelDirectives,
  screenGatewayTimeTravelIdeas,
} from '../../api/v1-tools.js';
import mcpHandler, { executeTool } from '../../api/mcp.js';

beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => Response.json([]))); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Remote MCP Time Travel parity', () => {
  it('uses the shared Vlog, first-frame and location rules without adding people to Hell Creek', () => {
    const args = { categoryId: 'time-travel', cameraMode: 'first_person_pov', locationId: 'world_hell_creek_dinosaurs' };
    const idea = buildGatewayTimeTravelDirectives({ ...args, stage: 'ideas' });
    const story = buildGatewayTimeTravelDirectives({ ...args, stage: 'story' });
    expect(idea).toContain('STRICT SPOKEN CHAIN');
    expect(idea).toContain('timeTravelDialogueLinks');
    expect(story).toContain('FIRST-FRAME HANDOFF');
    expect(story).toContain('no human settlement');
    expect(story).toContain('Never invent a second human against the preset');
    expect(story).toContain('natural Bahasa Indonesia');
    expect(buildGatewayTimeTravelDirectives({ ...args, categoryId: 'what-if' })).toBe('');
    expect(buildGatewayTimeTravelDirectives({ ...args, cameraMode: 'cinematic_third_person' })).not.toContain('TIME TRAVEL VLOG WORKFLOW');
  });

  it('checks the last spoken beat even across a silent prehistoric panel and rejects speech in silent mode', () => {
    const beats = [
      'Tangan vlogger bertumpu di batang kayu — Vlogger: "Dia bakal lewat?"',
      'Triceratops menyeberang tanpa menoleh.',
      'Vlogger tetap merunduk — Vlogger: "Iya, gue tunggu ekornya lewat."',
    ];
    const valid = { storyBeats: beats, timeTravelDialogueLinks: [{ beat: 3, previousBeat: 1, anchor: 'bakal lewat', relation: 'answer' }] };
    const invalid = { ...valid, timeTravelDialogueLinks: [{ ...valid.timeTravelDialogueLinks[0], previousBeat: 2 }] };
    expect(screenGatewayTimeTravelIdeas([valid, invalid], { silent: false, panelCount: 3 })).toEqual([valid]);
    expect(screenGatewayTimeTravelIdeas([valid], { silent: true, panelCount: 3 })).toEqual([]);
  });

  it('keeps the identical Indonesian words on their timeline panels; no invented dialogue in a silent panel', () => {
    const input = {
      timeline: [
        { time: '0.0s-2.0s', action: 'The host stays behind the lens.', audio: 'SFX: creek' },
        { time: '2.0s-4.0s', action: 'The animal crosses.', audio: 'SFX: water | VO: "Do not keep this."' },
        { time: '4.0s-6.0s', action: 'The host holds still.', audio: 'SFX: wind' },
      ],
      audio_design: { voiceover: { lines: [
        { time: '0.0s-2.0s', line: 'Dia bakal lewat?' },
        { time: '4.0s-6.0s', line: 'Iya, gue tunggu ekornya lewat.' },
      ] } },
    };
    const muted = structuredClone(input);
    expect(alignGatewayTimeTravelStoryboard(input, { includeVo: true, vlog: true, dialogueMode: 'narration' }))
      .toEqual(['Dia bakal lewat?', '', 'Iya, gue tunggu ekornya lewat.']);
    expect(input.timeline[0].audio).toContain('off-camera, no lip-sync');
    expect(input.timeline[2].audio).toContain('"Iya, gue tunggu ekornya lewat."');
    expect(input.timeline[1].audio).toBe('SFX: water');
    expect(input.timeline[0].action).toContain('exact opening pose');
    expect(alignGatewayTimeTravelStoryboard(muted, { includeVo: false, vlog: true })).toEqual(['', '', '']);
    expect(muted.timeline.every((row) => !row.audio.includes('VO:'))).toBe(true);
  });

  it('also gives the no-credit MCP blueprint the locale, opening-frame and speech rules', async () => {
    const args = { categoryId: 'time-travel', cameraMode: 'first_person_pov', timeTravelLocationId: 'world_hell_creek_dinosaurs' };
    const result = await executeTool('flowstoryboard_prepare_blueprint', { ...args, voiceoverLanguage: 'EN' }, {});
    expect(result.structuredContent.voiceoverLanguage).toBe('ID');
    expect(result.structuredContent.timeTravelDestination.id).toBe('world_hell_creek_dinosaurs');
    expect(result.structuredContent.timeTravelCreativeRules).toContain('FIRST-FRAME HANDOFF');
    const silent = await executeTool('flowstoryboard_prepare_blueprint', { ...args, voiceoverLanguage: 'NONE' }, {});
    expect(silent.structuredContent.templates.video_json.audio_design.voiceover.lines).toEqual([]);
  });

  it('exposes the revised remote handler version via the zero-credit health route', async () => {
    let response;
    const res = { setHeader() {}, status(code) { response = { code }; return this; }, json(data) { response.data = data; return this; } };
    await mcpHandler({ method: 'GET', query: { health: '1' }, headers: {} }, res);
    expect(response.code).toBe(200);
    expect(response.data).toMatchObject({ version: '2.15.0', status: 'ready' });
  });
});
