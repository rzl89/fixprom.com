import type { Project, CharacterTurnaroundSheetPromptItem } from '../../types';
export type CharacterSheetExport = { items: CharacterTurnaroundSheetPromptItem[]; copyAllText: string; series: boolean };
export function buildStoryboardCharacterSheets(input?: { categoryId?: string; characters?: unknown[]; seriesCharacters?: unknown[]; visualStyleLabel?: string; culturalStylePreset?: string; referenceLockMode?: string; series?: boolean }): CharacterSheetExport;
export function characterSheetsForProject(project?: Project | null, visualStyleLabel?: string): CharacterSheetExport;
