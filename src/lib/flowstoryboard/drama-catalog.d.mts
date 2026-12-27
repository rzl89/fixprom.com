export interface DramaRole {
  name: string;
  role: string;
  relationship: string;
  photo?: string;
}
export interface DramaCard {
  id: string;
  genre: string;
  title: string;
  conflict: string;
  hook: string;
  poster: string;
  x: number;
  theme?: string;
  twist?: string;
  ending?: string;
}
export function findDrama(id: string): DramaCard | undefined;
export const fightStyles: string[];
export const dramas: DramaCard[];
export const seasons: number[];
export const runtimes: string[];
export const dramaStyles: Record<string, string>;
export function storyText(story: DramaCard): string;
export function dramaBrief(data: {
  topic: string;
  genre: string;
  style: string;
  cast: DramaRole[];
  notes: string;
}): string;
