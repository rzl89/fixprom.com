import { getCategoryById } from '@/context-engine';
import {
  buildTemplateVariationDirective,
  getSharedTemplateIdeasForCategory,
  makeVariationSeed,
  resolveVariationArchetype,
  type CategoryTemplateGroup,
  type CategoryTemplateItem,
  type VariationArchetype,
} from '@/lib/flowstoryboard/category-template-ideas.mjs';

export {
  buildTemplateVariationDirective,
  makeVariationSeed,
  resolveVariationArchetype,
  type CategoryTemplateGroup,
  type CategoryTemplateItem,
  type VariationArchetype,
};

export function getTemplateIdeasForCategory(
  categoryId: string,
  lang: 'id' | 'en' = 'id',
): CategoryTemplateGroup[] {
  const id = String(categoryId || '').trim();
  if (!id) return [];

  if (
    id === 'fantasy-mythology' ||
    id === 'mystery-horror' ||
    id === 'educational-facts' ||
    id === 'what-if'
  ) {
    return getSharedTemplateIdeasForCategory(id, lang);
  }

  const category = getCategoryById(id, lang);
  if (!category) return [];

  const groups: CategoryTemplateGroup[] = [];

  if (Array.isArray(category.subcategories) && category.subcategories.length > 0) {
    groups.push({
      id: `${id}__subcategories`,
      label: lang === 'en' ? `${category.nameEn} Themes` : `Tema ${category.name}`,
      items: category.subcategories.map((sub) => ({
        id: `${id}::sub::${sub.id}`,
        groupId: `${id}__subcategories`,
        groupLabel: category.name,
        label: lang === 'en' ? sub.nameEn || sub.name : sub.name,
        description: lang === 'en' ? sub.descriptionEn || sub.description : sub.description,
      })),
    });
  }

  const rawExamples =
    lang === 'en' && Array.isArray(category.exampleIdeasEn) && category.exampleIdeasEn.length > 0
      ? category.exampleIdeasEn
      : Array.isArray(category.exampleIdeas)
        ? category.exampleIdeas
        : [];

  if (rawExamples.length > 0) {
    groups.push({
      id: `${id}__examples`,
      label: lang === 'en' ? 'Ready-to-Use Idea Templates' : 'Ide Template Siap Pakai',
      items: rawExamples.map((ideaText, idx) => ({
        id: `${id}::example::${idx}`,
        groupId: `${id}__examples`,
        groupLabel: category.name,
        label: ideaText,
        description: ideaText,
      })),
    });
  }

  return groups;
}

export function findCategoryTemplateById(
  categoryId: string,
  templateId: string,
  lang: 'id' | 'en' = 'id',
): CategoryTemplateItem | null {
  if (!categoryId || !templateId) return null;
  const groups = getTemplateIdeasForCategory(categoryId, lang);
  for (const group of groups) {
    const found = group.items.find((item) => item.id === templateId);
    if (found) return found;
  }
  return null;
}
