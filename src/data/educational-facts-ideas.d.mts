export interface EducationalFactIdeaGroup {
  id: string;
  labelId: string;
  labelEn: string;
}

export interface EducationalFactIdeaItem {
  id: string;
  group: string;
  badge: string;
  titleId: string;
  titleEn: string;
  storyIdeaId: string;
}

export const EDUCATIONAL_FACTS_IDEA_GROUPS: EducationalFactIdeaGroup[];
export const EDUCATIONAL_FACTS_IDEAS: EducationalFactIdeaItem[];
