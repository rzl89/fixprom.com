import { describe, expect, it } from 'vitest';
import {
  deriveConflict,
  deriveEnding,
  deriveIdeaTitle,
  deriveStoryBeats,
  splitStoryClauses,
  stripThemeLabel,
} from '@/lib/story-brief';

const THEME_BRIEF =
  'Tema Pilihan: Keadilan Sosial & Karma Instan — Orang sombong yang mempermalukan pelayan ternyata bos investornya';

describe('Story brief normalization', () => {
  it('drops the UI theme label and keeps the actual story', () => {
    expect(stripThemeLabel(THEME_BRIEF)).toBe(
      'Orang sombong yang mempermalukan pelayan ternyata bos investornya'
    );
    expect(stripThemeLabel('Ide bebas tanpa label')).toBe('Ide bebas tanpa label');
  });

  it('derives a title without cutting a word in half', () => {
    const title = deriveIdeaTitle(THEME_BRIEF);
    expect(title).toBe('Orang sombong yang mempermalukan pelayan ternyata bos investornya');
    expect(title).not.toContain('Tema Pilihan');
    expect(title.endsWith('...')).toBe(false);
  });

  it('splits a brief into ordered story clauses', () => {
    const clauses = splitStoryClauses(
      'Siput mengacak keping warna. Kumbang marah. Siput meminta maaf.'
    );
    expect(clauses).toEqual(['Siput mengacak keping warna', 'Kumbang marah', 'Siput meminta maaf']);
  });

  it('derives setup, beats, and reveal ending from the same brief', () => {
    expect(deriveConflict(THEME_BRIEF)).toBe('Orang sombong yang mempermalukan pelayan');
    expect(deriveEnding(THEME_BRIEF)).toBe('Ternyata bos investornya');
    const beats = deriveStoryBeats(THEME_BRIEF);
    expect(beats[0]).toContain('Orang sombong yang mempermalukan pelayan');
    expect(beats[beats.length - 1]).toContain('Ternyata bos investornya');
    expect(new Set(beats).size).toBe(beats.length);
  });
});
