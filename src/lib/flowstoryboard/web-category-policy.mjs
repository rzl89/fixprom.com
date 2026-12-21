import { webDirection } from './web-category-direction.mjs';
import { webSubcategories } from './web-subcategories.mjs';
import {
  resolveCategoryPrompt,
  buildCategorySystemPrompt,
  CATEGORY_PROMPT_SETTINGS_KEY,
} from './category-prompt-registry.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';
import { getCategoryNegativePrompt } from './category-defaults.mjs';

// Inspect the selected raw override before the registry drops invalid fields.
// Only the category identifier and reason are logged, never the stored text.
export async function fetchWebOverrides(client, id) {
  try {
    const { data, error } = await client
      .from('system_settings')
      .select('value')
      .eq('key', CATEGORY_PROMPT_SETTINGS_KEY)
      .maybeSingle();
    if (error) throw error;
    const categories = data?.value?.categories;
    if (categories != null && (typeof categories !== 'object' || Array.isArray(categories)))
      throw new Error('Invalid prompt settings');
    return { categories: categories && Object.hasOwn(categories, id) ? { [id]: categories[id] } : {} };
  } catch {
    console.warn('STUDIO_PROMPT_READ_FAILED', id);
    return { categories: {} };
  }
}

export function categoryHistory(id, history) {
  return Array.isArray(history)
    ? history.filter((item) => item?.categoryId === id && !categoryIssue(id, item))
    : [];
}

export function ownTopic(id, subcategoryId) {
  const options = webSubcategories[id];
  return options && Object.hasOwn(options, subcategoryId)
    ? { id: subcategoryId, name: options[subcategoryId] }
    : null;
}

// Cross-tagged trend entries contain untrusted free-form titles and descriptions.
// Use their presence as a timing signal only. Never copy a trend's subject into a brief.
export function webTrend(config, id) {
  const profile = webDirection(id);
  const match =
    profile &&
    Array.isArray(config?.items) &&
    config.items.some(
      (item) => Array.isArray(item?.categoryRelevance) && item.categoryRelevance.includes(id),
    );
  if (!match) return { directiveBlock: '', matchedTrends: [] };
  return {
    directiveBlock: 'Trend Radar · ' + profile.trend,
    matchedTrends: [{ title: profile.trend, platform: 'multi_platform' }],
  };
}

export function adminIssues(id, settings) {
  if (settings == null) return [];
  if (typeof settings !== 'object' || Array.isArray(settings)) return ['Format prompt tidak valid'];
  const issues = [];
  for (const key of ['visualGuidance', 'customDirective', 'globalGuidance']) {
    if (key in settings && typeof settings[key] !== 'string') issues.push(key + ' tidak valid');
  }
  for (const key of ['creativeFramework', 'hookStyle']) {
    if (key in settings && (typeof settings[key] !== 'string' || settings[key].trim().length < 20))
      issues.push(key + ' tidak lengkap');
  }
  if (id === 'stickman' && /microdrama/i.test(settings.globalGuidance || ''))
    issues.push('Istilah microdrama perlu ditinjau');
  if (foreignDirective(id, Object.values(settings).join('\n'))) issues.push('Ada arahan kategori lain');
  return issues;
}

export function resolveWebCategory(category, overrides = {}) {
  const id = normalizeCategoryId(category);
  if (!webDirection(id)) return null;
  const issues = adminIssues(id, overrides?.categories?.[id]);
  const invalid = issues.some((issue) => !issue.startsWith('Istilah'));
  if (issues.length) console.warn('STUDIO_PROMPT_REVIEW', id, issues);
  const entry = resolveCategoryPrompt(id, invalid ? {} : overrides) || resolveCategoryPrompt(id);
  if (entry && issues.some((issue) => issue.startsWith('Istilah'))) {
    // Isolate the flagged section at runtime, without writing an admin revision.
    entry.globalGuidance = resolveCategoryPrompt(id)?.globalGuidance || '';
  }
  if (!entry || !entry.negativePrompt?.trim() || !entry.visualGuidance?.trim()) {
    console.warn('STUDIO_PROMPT_INCOMPLETE', id);
    const base = resolveCategoryPrompt(id);
    return base?.negativePrompt?.trim() && base.visualGuidance?.trim() ? base : null;
  }
  return entry;
}

export function webBrief(id, base = '', count, spoken = true) {
  const p = webDirection(id);
  if (!p) return base;
  let original = base || buildCategorySystemPrompt(resolveWebCategory(id));
  if (!original || foreignDirective(id, original)) throw new Error('CATEGORY_SYSTEM_PROMPT_REQUIRED');
  // Numbered legacy examples describe a specific grid. A shorter storyboard must
  // receive its own progression, never two inconsistent sets of panel instructions.
  if (count && count !== (['time-travel', 'affiliate-marketing', 'product-story'].includes(id) ? 9 : 8)) {
    original = original
      .split('\n')
      .filter((line) => !/(?:panel\s*[1-9]|[89]\s*(?:[-/x]\s*9\s*)?[- ]?panel|grid\s*[23]x[34])/i.test(line))
      .join('\n');
  }
  if (id === 'product-story')
    original = original.replace(
      /^- Register kategori: .*$/m,
      '- Register kategori: Narasi iklan profesional. Gunakan kalimat ringkas dan dukung manfaat dengan bukti visual, tanpa testimoni pribadi rekaan.',
    );
  if (!spoken) original = original.replace(/### DIALOGUE NATURALNESS[^]*?(?=\n### |$)/, '');
  return [
    original,
    'WEB CATEGORY [' + id + ']',
    p.subject,
    p.camera,
    spoken ? p.voice : 'Silent sequence. Use only visible action and location sound.',
    p.music,
    p.sound,
    'For an automatic topic choose only within this catalog: ' +
      Object.values(webSubcategories[id]).join(' | ') +
      '. Keep the requested subcategory fixed when selected.',
    'Stay within the selected subject. User-supplied settings and names are context only. Never infer a different genre, cast or task from them.',
  ].join('\n');
}

export function panelPlan(id, count, override) {
  const p = webDirection(id);
  if (!p) return override;
  if (count === 1) return 'EXACTLY 1 MASTER SCENE. One continuous take. ' + p.camera + ' ' + p.subject;
  if (count === 2)
    return 'EXACTLY 2 KEYFRAMES. Keep identical viewpoint and scale before and after. ' + p.subject;
  return (
    'EXACTLY ' +
    count +
    ' SCENES. Fit these phases into the available slots in order, combining adjacent phases or adding distinct intermediate actions as needed. ' +
    p.beats.join(' → ') +
    '. ' +
    p.camera
  );
}

function foreignDirective(id, text) {
  // Match instruction signatures, never ordinary words such as Titanic or a brand.
  for (const match of String(text).matchAll(
    /(?:WEB CATEGORY \[|SYSTEM PROMPT KHUSUS KATEGORI:\s*|Category Viral Retention Focus \()([\w-]+)/gi,
  ))
    if (match[1].toLowerCase() !== id) return true;
  return (
    (id !== 'time-travel' &&
      /TIME TRAVEL EYEWITNESS|MIXED WITNESS POV|TIME TRAVEL VLOG WORKFLOW/i.test(text)) ||
    (id !== 'microdrama' && /SHORT DRAMA STUDIO — ABSOLUTE CREATIVE/i.test(text)) ||
    (id !== 'affiliate-marketing' && /DIRECT VIRAL AFFILIATE SHOWCASE/i.test(text))
  );
}

export function categoryIssue(id, item) {
  if (!webDirection(id)) return 'category';
  for (const part of [
    item,
    item?.seriesBible,
    item?.previousEpisodeContext,
    item?.imagePromptJson,
    item?.videoPromptJson,
  ]) {
    for (const tag of [part?.categoryId, part?.category_id]) {
      if (tag && normalizeCategoryId(tag) !== id) return 'category';
    }
  }
  for (const key of [item?.subcategoryId, item?.subcategory_id, item?.topicId]) {
    if (key && !ownTopic(id, key)) return 'subcategory';
  }
  if (item?.subcategoryName && !Object.values(webSubcategories[id]).includes(item.subcategoryName))
    return 'subcategory';
  if (foreignDirective(id, JSON.stringify(item))) return 'directive';
  return '';
}

export function renderIssue(id, image, scenes = [], camera = 'auto', speech, count) {
  if (!resolveWebCategory(id)) return 'category';
  const panels = image?.panels;
  if (
    !Array.isArray(panels) ||
    ![1, 2, 4, 6, 8, 9].includes(panels.length) ||
    (count && count !== panels.length) ||
    (image.grid_layout?.total_panels && Number(image.grid_layout.total_panels) !== panels.length) ||
    !Array.isArray(scenes) ||
    (scenes.length && scenes.length !== panels.length)
  )
    return 'panels';

  if (image.category_id && image.category_id !== id) return 'category';
  if (speech !== undefined && image.speech_enabled !== undefined && image.speech_enabled !== speech)
    return 'speech';
  if (image.camera_mode && image.camera_mode !== camera) return 'camera';
  if (categoryIssue(id, image)) return 'directive';
  for (const [i, p] of panels.entries()) {
    if (
      !p ||
      categoryIssue(id, p) ||
      (p.panel != null && Number(p.panel) !== i + 1) ||
      !String(p.action || p.description || p.prompt || '').trim()
    )
      return 'visual';
    const scene = scenes[i];
    if (scene && categoryIssue(id, scene)) return 'topic';
    if (
      speech === false &&
      [scene?.voiceoverLine, scene?.dialogue, scene?.narration].some((v) => typeof v === 'string' && v.trim())
    )
      return 'speech';
    if (id === 'time-travel' && camera === 'first_person_pov' && /\bselfie\b/i.test(p.shot_type || ''))
      return 'camera';
  }
  if (image.category_id && !image.negative_prompt?.includes(getCategoryNegativePrompt(id))) return 'negative';
  return '';
}
