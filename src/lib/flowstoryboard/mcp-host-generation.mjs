import { animalHumanlikeSelection, animalHumanlikeLock } from './animal-humanlike.mjs';
import { masterNarrative } from './master-narrative.mjs';
import { dramaSpeech } from './drama-dialogue.mjs';
import {
  buildCategorySystemPrompt,
  buildLiveTrendDirectiveForCategory,
  fetchActiveTrendRadar,
  fetchCategoryPromptOverrides,
  resolveCategoryPrompt,
} from './category-prompt-registry.mjs';
import { buildCameraModeDirective } from './category-defaults.mjs';
import { buildVisionIdeasDirective, buildVisionStoryDirective } from './category-media-rules.mjs';
import { isCommercialCategory } from './commercial-continuity.mjs';
import { commercialCopyDirection, commercialCopyEvidence } from './commercial-copy.mjs';

export async function hostCreativeGuidance(client, inputs, stage) {
  const ideas = stage === 'ideas';
  const requestedId = (ideas ? inputs.category : inputs.categoryId) ||
    inputs.categoryId || (inputs.productCategory || inputs.projectType === 'ad' ? 'product-story' : '');
  if (!requestedId) return [];
  const [overrides, trends] = await Promise.all([
    fetchCategoryPromptOverrides(client),
    fetchActiveTrendRadar(client),
  ]);
  const category = resolveCategoryPrompt(requestedId, overrides);
  if (!category) return [];
  const categoryId = category.id;
  const media = {
    categoryId,
    isAdOrAffiliate: isCommercialCategory(categoryId),
    referenceLockMode: inputs.referenceLockMode,
    hasModelImg: Boolean(inputs.imageARef && inputs.imageARef !== 'skip' && inputs.includeModel !== false),
    hasProductImg: Boolean(inputs.imageBRef && inputs.imageBRef !== 'skip'),
    hasCoStarImg: Boolean(inputs.coStarNotes || String(inputs.referenceImageNotes || '').includes('coStarNotes —')),
  };
  const silent = inputs.voiceoverLanguage === 'NONE' || inputs.dialogLanguage === 'none' || inputs.dialogueMode === 'none';
  const hasExplicitSpeech = Boolean(inputs.voiceoverLanguage || inputs.dialogLanguage || inputs.dialogueMode);
  const trendMode = ideas ? inputs.trendApproach || 'trend_first' : 'balanced';
  const animalTheme = animalHumanlikeSelection(categoryId, inputs.subcategoryId, inputs.templateId, inputs.topic);
  const promptOptions = categoryId === 'stickman'
    ? {
        ...(inputs.subcategoryId ? { subcategoryId: inputs.subcategoryId } : {}),
        ...(inputs.panelCount ? { panelCount: inputs.panelCount } : {}),
        ...(parseInt(String(inputs.duration || ''), 10) ? { durationSeconds: parseInt(String(inputs.duration || ''), 10) } : {}),
        ...(hasExplicitSpeech
          ? {
              speechMode: silent ? 'none' : inputs.dialogueMode || 'auto',
              dialogLanguage: silent ? 'none' : inputs.dialogLanguage || 'indonesian',
            }
          : {}),
      }
    : animalTheme ? { subcategoryId: animalTheme } : {};
  return [
    categoryId === 'microdrama' ? masterNarrative : buildCategorySystemPrompt(category, promptOptions),
    commercialCopyDirection(categoryId, parseInt(String(inputs.duration || '30'),10) || 30, !silent),
    categoryId === 'microdrama' && !silent && dramaSpeech(inputs.dialogLanguage || inputs.voiceoverLanguage || 'indonesian'),
    categoryId === 'microdrama' && 'Di Urutan Adegan, tampilkan aksi terpisah dari Nama tokoh — “Dialog”. Pada reaksi diam cukup tulis aksi. Pertahankan sapaan serta ucapan terakhir dari episode sebelumnya dan sinkronkan dialog dengan video JSON dan prompt video.',
    buildLiveTrendDirectiveForCategory(trends, categoryId, trendMode).directiveBlock,
    ideas ? buildVisionIdeasDirective(media) : buildVisionStoryDirective({ ...media, subcategoryId: animalTheme }),
    categoryId !== 'microdrama' && (!animalTheme || (inputs.cameraMode && inputs.cameraMode !== 'auto')) && buildCameraModeDirective({
      categoryId, stage, cameraMode: inputs.cameraMode, dialogLanguage: silent ? 'none' : inputs.dialogLanguage,
    }),
    animalTheme && (animalHumanlikeLock + ' Preserve this lock in both JSON blocks and every individual scene prompt; keep the selected camera and speech settings. Set subcategory_id to ' + animalTheme + ' in both JSON blocks.'),
    silent && 'Confirmed silent mode overrides all speech suggestions. Use visual action, music and environmental sound only.',
  ].filter(Boolean);
}

export function mcpHostInputs(args = {}) {
  // Keep reference media in the chat host.
  const omitted = ['modelImage', 'productImage', 'imageADataUrl', 'imageBDataUrl', 'imageAUrl', 'imageBUrl', 'customApiKey', 'quoteToken', 'acceptedCredits', 'hostStatus'];
  const inputs = Object.fromEntries(Object.entries(args || {}).filter(([key]) => !omitted.includes(key)));
  if (isCommercialCategory(inputs.categoryId || inputs.category)) {
    inputs.productFacts = commercialCopyEvidence({
      description: inputs.productDescription,
      facts: inputs.productFacts || inputs.productKeyFeatures,
      benefits: inputs.creativeBrief?.values?.['Keunggulan terverifikasi'],
      request: [inputs.topic, inputs.ctaText, inputs.creativeBrief?.values?.['Harga dan promo']].filter(Boolean).join(' '),
    });
    delete inputs.productDescription;
  }
  return inputs;
}
