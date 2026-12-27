import { findDrama, storyText, type DramaRole } from './flowstoryboard/drama-catalog.mjs';

export const castLabels = ['Tokoh utama', 'Lawan main', 'Pemeran 3', 'Pemeran 4'];
export function initialDrama() {
  return {
    genre: 'Semua',
    fightStyle: '',
    customGenre: '',
    id: '',
    custom: '',
    notes: '',
    cast: castLabels.map(() => ({ name: '', role: '', relationship: '' }) as DramaRole),
  };
}
export type DramaDraft = ReturnType<typeof initialDrama>;
export function premise(d: DramaDraft) {
  const card = findDrama(d.id);
  const story = card ? storyText(card) : d.id === 'own' ? d.custom.trim() : '';
  if (!story || !d.fightStyle || genreOf(d) !== 'Action & Fight') return story;
  return story + '\nAdaptasi koreografi dan peralatan sesuai pilihan utama — ' + d.fightStyle;
}
export function genreOf(d: DramaDraft) {
  return d.genre === 'Lainnya' ? d.customGenre.trim() : findDrama(d.id)?.genre || d.genre;
}
