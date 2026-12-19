export type IdeaCategoryFamily =
  | 'affiliate' | 'product' | 'education' | 'howto' | 'restoration' | 'scenic'
  | 'kids' | 'animals' | 'food' | 'mystery' | 'comedy' | 'relationships'
  | 'challenge' | 'time_travel' | 'immersive' | 'drama' | 'what_if'
  | 'transformation' | 'scale_visuals' | 'fantasy' | 'generic';

export interface IdeaResultPresentation {
  family: IdeaCategoryFamily;
  noun: string;
  hookLabel: string;
  summaryLabel: string;
  sequenceLabel: string;
  detailsLabel: string;
  actionLabel: string;
  intro: string;
}

export interface GeneratedIdeaStructureReport {
  valid: boolean;
  family: IdeaCategoryFamily;
  expectedPanelCount: number;
  actualPanelCount: number;
  issues: string[];
}

export function resolveIdeaCategoryFamily(categoryId?: string): IdeaCategoryFamily;
export function resolveCategoryDialogueLanguage<T extends string>(categoryId: string, language: T): T | 'indonesian';
export function buildTimeTravelVlogDirective(categoryId?: string, stage?: 'ideas' | 'story', cameraMode?: string): string;
export function buildTimeTravelDialogueDirective(categoryId?: string, stage?: 'ideas' | 'story'): string;
export function parseTimeTravelSpokenBeat(text?: string):
  { visualDesc: string; speakerLabel: string; spokenLine: string } | null;
export function getTimeTravelDialogueReviewCandidates(ideas?: Array<{ storyBeats?: string[] }>):
  Array<{ index: number; lines: Array<{ beat: number; speaker: string; line: string }> }>;
export function keepReviewedTimeTravelIdeas<T>(
  ideas: T[], candidates: Array<{ index: number }>, review?: { verdicts?: Array<{ index: number; connected: boolean }> }
): T[];
export function getIdeaResultPresentation(categoryId?: string, language?: string): IdeaResultPresentation;
export function buildCategoryQualityDirective(categoryId?: string): string;
export function validateGeneratedIdeaStructure(
  idea?: Record<string, unknown>,
  categoryId?: string,
  expectedPanelCount?: number,
  options?: { requireVoiceover?: boolean; requireSpokenLines?: boolean; requireDialogueChain?: boolean }
): GeneratedIdeaStructureReport;
