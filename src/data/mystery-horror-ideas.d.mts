export interface MysteryHorrorIdeaGroup {
  id:
    | 'misteri_nyata_nusantara'
    | 'teror_rumah_hantu'
    | 'pos_ronda_jalan_malam'
    | 'cctv_anomali_lokal'
    | 'sosok_monster_nusantara';
  labelId: string;
  labelEn: string;
}

export interface MysteryHorrorIdea {
  id: string;
  group: MysteryHorrorIdeaGroup['id'];
  badge: string;
  titleId: string;
  titleEn: string;
  storyIdeaId: string;
}

export const MYSTERY_HORROR_IDEA_GROUPS: MysteryHorrorIdeaGroup[];
export const MYSTERY_HORROR_IDEAS: MysteryHorrorIdea[];

export function getMysteryHorrorIdeaById(id?: string | null): MysteryHorrorIdea | null;
