import { renderIssue } from '../lib/flowstoryboard/web-category-policy.mjs';
import { expect, it } from 'vitest';
import { buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { buildPanelTimelineSpec } from '../lib/flowstoryboard/video-duration.mjs';
import { buildMusePrompts } from '../lib/muse-prompts';
import { affiliateDirection } from '../lib/flowstoryboard/affiliate-video.mjs';

const categoryId = 'affiliate-marketing';
const scenes = ['Lifts bottle', 'Turns bottle', 'Shows cap', 'Holds bottle still']
  .map((englishAction, i) => ({ sceneNumber: i + 1, englishAction }));
const options = {
  categoryId, totalSec: 15, targetPanelCount: 4, targetAspectRatio: '9:16',
  isAdOrAffiliate: true, includeVoiceover: false, timelineSpec: buildPanelTimelineSpec(15, 4, categoryId),
};

it.each(['vlog', 'mirror'])('carries %s through story, frames, video and Muse', affiliateFormat => {
  const idea = { categoryId, affiliateFormat };
  const { systemPrompt } = buildStaticFirstStorySystemPrompt({ ...options, affiliateFormat });
  const pkg = compileCanonicalStoryboardBlueprint({ scenes }, { ...options, idea });
  const { imagePromptJson: image, videoPromptJson: video } = pkg;
  const render = buildStoryboardRenderPrompt({ categoryId, imagePromptJson: image, scenes: pkg.scenes, hasModelImage: true, hasProductImage: true });
  const muse = buildMusePrompts({categoryId, scenes: pkg.scenes, selectedIdea: idea}, image, video, false, 'image');
  const direction = affiliateDirection(categoryId, affiliateFormat);
  for (const text of [systemPrompt, render, image.camera_direction, video.camera_direction, pkg.scenes[0].imagePrompt,
    pkg.scenes[0].videoPrompt, muse.full(), muse.clips[0].prompt()]) {
    expect(text).toContain(direction);
  }
  expect(renderIssue(categoryId, image, pkg.scenes)).toBe('');
  expect(renderIssue(categoryId, { ...image, negative_prompt: image.negative_prompt.replace('duplicate phone', '') }, pkg.scenes)).toBe('negative');
  expect(video.negative_prompt).toContain('duplicate phone');
  expect(render).toContain('mismatched reflection pose');
  if (affiliateFormat === 'mirror') {
    expect([systemPrompt, render, JSON.stringify(pkg)].join(' ')).not.toMatch(/mirror-free|background floor mirror|tanpa cermin latar|DILARANG KERAS meletakkan cermin/i);
    expect(image.negative_prompt).toContain('switching phone hands');
  } else {
    expect(render).toContain('ANTI-MIRROR-CLONE');
  }
});

it('keeps other categories independent and rejects arbitrary format instructions', () => {
  expect(affiliateDirection('product-story', 'mirror')).toBe('');
  expect(affiliateDirection(categoryId, 'unspecified')).toBe('');
});
