export interface FantasyIdeaGroup {
  id: 'legenda_nusantara' | 'fantasi_epik' | 'mitologi_kuno';
  labelId: string;
  labelEn: string;
}

export interface FantasyMythologyIdea {
  id: string;
  group: FantasyIdeaGroup['id'];
  eraBadge: string;
  titleId: string;
  titleEn: string;
  storyIdeaId: string;
  englishSettingAnchor: string;
  eraWardrobeHint: string;
}

export const FANTASY_IDEA_GROUPS: FantasyIdeaGroup[];
export const FANTASY_MYTHOLOGY_IDEAS: FantasyMythologyIdea[];

export function getFantasyStoryIdeaById(id?: string | null): FantasyMythologyIdea | null;
