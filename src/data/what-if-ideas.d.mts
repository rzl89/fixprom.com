export interface WhatIfIdeaGroup {
  id: string;
  labelId: string;
  labelEn: string;
}

export interface WhatIfIdeaItem {
  id: string;
  group: string;
  badge: string;
  titleId: string;
  titleEn: string;
  storyIdeaId: string;
}

export const WHAT_IF_IDEA_GROUPS: WhatIfIdeaGroup[];
export const WHAT_IF_IDEAS: WhatIfIdeaItem[];
