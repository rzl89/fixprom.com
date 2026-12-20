import { dramas, storyText, type DramaRole } from './flowstoryboard/drama-catalog.mjs';

export const castLabels = ['Tokoh utama', 'Lawan main', 'Pemeran 3', 'Pemeran 4'];
export function initialDrama() {
  return {
    genre: 'Semua',
    customGenre: '',
    id: '',
    custom: '',
    notes: '',
    cast: castLabels.map(() => ({ name: '', role: '', relationship: '' }) as DramaRole),
  };
}
export type DramaDraft = ReturnType<typeof initialDrama>;
export function premise(d: DramaDraft) {
  const card = dramas.find((c) => c.id === d.id);
  return card ? storyText(card) : d.id === 'own' ? d.custom.trim() : '';
}
export function genreOf(d: DramaDraft) {
  return d.genre === 'Lainnya' ? d.customGenre.trim() : dramas.find((c) => c.id === d.id)?.genre || d.genre;
}
