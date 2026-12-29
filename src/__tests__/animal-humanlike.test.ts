import { describe, expect, it } from 'vitest';
import type { StoryboardImagePromptJSON, StoryboardVideoPromptJSON } from '@/types';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { animalHumanlikeTheme, animalHumanlikeLock, animalHumanlikeSelection } from '@/lib/flowstoryboard/animal-humanlike.mjs';
import { webSubcategories } from '@/lib/flowstoryboard/web-subcategories.mjs';
import { topics } from '@/lib/studio-topics.mjs';
import { getSharedTemplateIdeasForCategory, buildTemplateVariationDirective } from '@/lib/flowstoryboard/category-template-ideas.mjs';
import { resolveCategoryPrompt, buildCategorySystemPrompt } from '@/lib/flowstoryboard/category-prompt-registry.mjs';
// @ts-expect-error Node server entry point has no TS declarations.
import { buildStaticFirstIdeasSystemPrompt, buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
// @ts-expect-error MCP server module has no TS declarations.
import { hostCreativeGuidance } from '@/lib/flowstoryboard/mcp-host-generation.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildStoryboardRenderPrompt } from '@/lib/flowstoryboard/storyboard-image-renderer.mjs';
import { buildVideoTextExport } from '@/lib/flowstoryboard/video-text-export.mjs';

const categoryId = 'animal-pet';
const subcategoryId = animalHumanlikeTheme.id;
const templateId = categoryId + '::sub::' + subcategoryId;

describe('fictional human-like animal theme', () => {
  it('adds exactly one consistent sixth theme in Studio, server, API catalog and shared templates', () => {
    const cat = CONTENT_CATEGORIES.find(c => c.id === categoryId)!;
    expect(cat.subcategories).toHaveLength(6);
    expect(cat.subcategories.find(c => c.id === subcategoryId)).toMatchObject(animalHumanlikeTheme);
    expect(webSubcategories[categoryId][subcategoryId]).toBe(animalHumanlikeTheme.name);
    expect(topics[categoryId].find(c => c.id === subcategoryId)?.name).toBe(animalHumanlikeTheme.name);
    const template = getSharedTemplateIdeasForCategory(categoryId).flatMap(g => g.items).find(t => t.id === templateId)!;
    expect(template.description).toBe(animalHumanlikeTheme.description);
    expect(getSharedTemplateIdeasForCategory(categoryId, 'en').flatMap(g => g.items).find(t => t.id === templateId)?.label).toBe(animalHumanlikeTheme.nameEn);
    expect(buildTemplateVariationDirective(categoryId, template, 'test')).toContain('jangan memaksakan dialog');
    expect(animalHumanlikeSelection(categoryId, '', templateId)).toBe(subcategoryId);
    expect(animalHumanlikeSelection(categoryId, '', '', animalHumanlikeTheme.name)).toBe(subcategoryId);
    expect(animalHumanlikeSelection('comedy-meme', subcategoryId, templateId)).toBe('');
    expect(animalHumanlikeSelection(categoryId, 'animal-pov', templateId)).toBe('');
  });

  it('replaces only the selected creative profile; other pet and non-pet prompts remain untouched', () => {
    const pet = resolveCategoryPrompt(categoryId)!;
    const selected = buildCategorySystemPrompt(pet, { subcategoryId });
    const base = buildCategorySystemPrompt(pet);
    expect(selected).toContain(animalHumanlikeLock);
    expect(selected).not.toContain('Pet Selfie VLOG & Monolog Pikiran Hewan');
    expect(base).toContain('Pet Selfie VLOG & Monolog Pikiran Hewan');
    expect(base).not.toContain(animalHumanlikeLock);
    expect(buildCategorySystemPrompt(pet, { subcategoryId: 'animal-pov' })).toBe(base);
    expect(buildCategorySystemPrompt(resolveCategoryPrompt('comedy-meme')!, { subcategoryId })).not.toContain(animalHumanlikeLock);
  });

  it('carries theme through Web idea and storyboard system prompts, without natural-only beats', () => {
    const ideas = buildStaticFirstIdeasSystemPrompt({categoryId, subcategoryId, ideaPanelCount: 4, spoken: false}).systemPrompt;
    const story = buildStaticFirstStorySystemPrompt({categoryId, subcategoryId, includeVoiceover: false}).systemPrompt;
    expect(ideas).toContain(animalHumanlikeLock);
    expect(ideas).toContain('Silent sequence');
    expect(story).toContain(animalHumanlikeLock);
    expect(story).toContain('Human-like action visible immediately');
    expect(story).not.toContain('Instinctive response');
    expect(story).toContain('Voiceover is disabled');
  });

  it('shares selected creative rules with the host-only MCP for both stages', async () => {
    for (const stage of ['ideas','storyboard']) {
      const list = await hostCreativeGuidance(null, {categoryId, category: categoryId, subcategoryId, topic: 'Kucing berjoget', dialogueMode: 'none'}, stage);
      const prompt = list.join('\n');
      expect(prompt).toContain(animalHumanlikeLock);
      expect(prompt).toContain('Confirmed silent mode');
      expect(prompt).toContain('subcategory_id');
      expect(prompt).not.toContain('Pet Selfie VLOG & Monolog Pikiran Hewan');
    }
  });

  it('preserves exact animal anatomy in image, video, text and render prompt with no human reference lock', () => {
    const scenes = [
      {englishAction:'Orange tabby stands on both hind paws and raises its front paws.', action:'Kucing berdiri dan mengangkat kaki depan.'},
      {englishAction:'Same tabby pivots gently on its hind paws and settles.', action:'Kucing berputar dan berhenti.'},
    ];
    const result = compileCanonicalStoryboardBlueprint({scenes}, {categoryId, idea:{subcategoryId}, totalSec:15, targetPanelCount:2, includeVoiceover:false, hasModelImg:true});
    const image = result.imagePromptJson as StoryboardImagePromptJSON;
    const video = result.videoPromptJson as StoryboardVideoPromptJSON;
    expect(image.subcategory_id).toBe(subcategoryId);
    expect(video.subcategory_id).toBe(subcategoryId);
    expect(image.global_consistency.anchor_description).toContain(animalHumanlikeLock);
    expect(video.consistency_lock).toBe(image.global_consistency.anchor_description);
    expect(buildVideoTextExport(video, image, {includeVoiceover:false}).fullText).toContain(animalHumanlikeLock);
    const render = buildStoryboardRenderPrompt({categoryId, imagePromptJson:image, scenes:result.scenes, hasModelImage:true});
    expect(render).toContain('UPLOADED ANIMAL IDENTITY LOCK');
    expect(render).toContain(animalHumanlikeLock);
    expect(render).not.toContain('UPLOADED MODEL ANATOMICAL IDENTITY LOCK');
    expect(render).toContain('Orange tabby');
    expect(video.audio_design.voiceover.lines).toEqual([]);
  });
});
