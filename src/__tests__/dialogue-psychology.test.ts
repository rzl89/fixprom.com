import { describe, it, expect } from 'vitest';
import {
  DIALOGUE_PSYCHOLOGY_PRESETS,
  isDialoguePsychologyCategory,
  normalizeDialoguePsychology,
  buildDialoguePsychologyDirective,
} from '@/lib/flowstoryboard/dialogue-psychology.mjs';
// @ts-expect-error — api/generate.js is plain ESM without TypeScript declaration file
import { buildEnhanceIdeaPrompts } from '../../api/generate.js';

describe('Human Psychology & Parameter-Driven Dialogue Engine', () => {
  it('scopes dialogue psychology strictly to Time Travel, Horor, What-If, and Microdrama', () => {
    expect(isDialoguePsychologyCategory('time-travel')).toBe(true);
    expect(isDialoguePsychologyCategory('mystery-horror')).toBe(true);
    expect(isDialoguePsychologyCategory('what-if')).toBe(true);
    expect(isDialoguePsychologyCategory('microdrama')).toBe(true);

    expect(isDialoguePsychologyCategory('affiliate-marketing')).toBe(false);
    expect(isDialoguePsychologyCategory('stickman')).toBe(false);
    expect(isDialoguePsychologyCategory('satisfying-restoration')).toBe(false);
  });

  it('exposes all 6 emotional psychology presets and normalizes unknown values to auto', () => {
    const ids = DIALOGUE_PSYCHOLOGY_PRESETS.map((p) => p.id);
    expect(ids).toEqual([
      'auto',
      'escalating_curious_to_panic',
      'panic_urgent',
      'fear_dread',
      'awe_wonder',
      'curious_puzzled',
    ]);
    expect(normalizeDialoguePsychology('panic_urgent')).toBe('panic_urgent');
    expect(normalizeDialoguePsychology('unknown_mode')).toBe('auto');
  });

  it('binds selected archetype, twist, cameraMode, and anti-textbook rules into directive', () => {
    const directive = buildDialoguePsychologyDirective({
      categoryId: 'time-travel',
      dialoguePsychology: 'escalating_curious_to_panic',
      tropeArchetype: 'arriving_before_historic_event',
      cliffhangerStyle: 'iconic_moment_breaks_behind',
      cameraMode: 'vlog_host',
      dialogueMode: 'character_dialogue',
      dialogLanguage: 'indonesian',
    });

    expect(directive).toContain('HUMAN PSYCHOLOGY & PARAMETER-LOCKED DIALOGUE ENGINE');
    expect(directive).toContain('ESCALATION ARC (CURIOSITY -> DISBELIEF -> PANIC)');
    expect(directive).toContain('arriving_before_historic_event');
    expect(directive).toContain('iconic_moment_breaks_behind');
    expect(directive).toContain('IMMINENT MONUMENTAL SITUATION RULE');
    expect(directive).toContain('CAMERA-LOCKED SPEECH (vlog_host)');
    expect(directive).toContain('REAL HUMAN SPOKEN NATURALNESS');
  });

  it('returns empty directive when silent mode or out-of-scope category', () => {
    expect(
      buildDialoguePsychologyDirective({
        categoryId: 'time-travel',
        dialogueMode: 'none',
        dialogLanguage: 'indonesian',
      })
    ).toBe('');
    expect(
      buildDialoguePsychologyDirective({
        categoryId: 'time-travel',
        dialogueMode: 'character_dialogue',
        dialogLanguage: 'none',
      })
    ).toBe('');
    expect(
      buildDialoguePsychologyDirective({
        categoryId: 'affiliate-marketing',
        dialoguePsychology: 'panic_urgent',
        dialogueMode: 'character_dialogue',
        dialogLanguage: 'indonesian',
      })
    ).toBe('');
  });

  it('injects psychology directive into buildEnhanceIdeaPrompts for supported categories', () => {
    const { userMsg } = buildEnhanceIdeaPrompts({
      rawIdea: 'Vlogger di dek Titanic 15 menit sebelum menabrak gunung es',
      categoryId: 'time-travel',
      dialoguePsychology: 'fear_dread',
      tropeArchetype: 'arriving_before_historic_event',
      cliffhangerStyle: 'iconic_moment_breaks_behind',
      cameraMode: 'vlog_host',
      dialogueMode: 'character_dialogue',
      dialogLanguage: 'indonesian',
    });

    expect(userMsg).toContain('HUMAN PSYCHOLOGY & PARAMETER-LOCKED DIALOGUE ENGINE');
    expect(userMsg).toContain('FEAR & DREAD PSYCHOLOGY');
    expect(userMsg).toContain('IMMINENT MONUMENTAL SITUATION RULE');
  });
});
