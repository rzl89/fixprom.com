export type VariationArchetype =
  | 'storytelling'
  | 'howto_education'
  | 'kids'
  | 'what_if'
  | 'visual_sensory'
  | 'commercial';

export interface CategoryTemplateItem {
  id: string;
  groupId: string;
  groupLabel: string;
  label: string;
  description: string;
  badge?: string;
}

export interface CategoryTemplateGroup {
  id: string;
  label: string;
  items: CategoryTemplateItem[];
}

export const VARIATION_AXES: Readonly<Record<VariationArchetype, Readonly<Record<string, readonly string[]>>>>;

export function resolveVariationArchetype(categoryId?: string): VariationArchetype;
export function makeVariationSeed(): string;
export function getSharedTemplateIdeasForCategory(
  categoryId?: string,
  lang?: 'id' | 'en',
): CategoryTemplateGroup[];
export function findSharedCategoryTemplateById(
  categoryId?: string,
  templateId?: string,
  lang?: 'id' | 'en',
): CategoryTemplateItem | null;
export function buildTemplateVariationDirective(
  categoryId: string,
  template: CategoryTemplateItem | null | undefined,
  seed?: string,
): string;
