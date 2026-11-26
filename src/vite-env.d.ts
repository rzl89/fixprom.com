/// <reference types="vite/client" />

// Ambient module declarations for .mjs files in src/lib/flowstoryboard
// (allowArbitraryExtensions + bundler moduleResolution path-alias workaround for TS 7+)

declare module '@/lib/flowstoryboard/kids-animation-prompt.mjs' {
  export const VISUAL_STYLE_SPEC_MAP: Record<
    string,
    { label: string; promptKeywords: string; negativePrompt: string }
  >;

  export function resolveStyleSpec(styleId?: string): {
    id: string;
    label: string;
    promptKeywords: string;
    negativePrompt: string;
  };

  export const KIDS_ANIMATION_CHARACTER_GUIDE: string;
  export const KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT: string;
  export const KIDS_ANIMATION_STORY_SYSTEM_PROMPT: string;

  export interface ClipPrompt {
    sceneNumber: number;
    sceneCode: string;
    beatTitle: string;
    timeSlot: string;
    videoPrompt: string;
    audioDesign: string;
    continuity: string;
  }

  export function buildPerClipVideoPrompts(
    flowstoryboard?: { imageJson?: Record<string, unknown>; videoJson?: Record<string, unknown> },
    meta?: { visualStyle?: string; aspectRatio?: string; targetModel?: string; characterAnchor?: string }
  ): { clipPrompts: ClipPrompt[]; copyAllVideoPrompts: string };

  export const PILOT_VIRAL_CATEGORY_IDS: Set<string>;
  export const STICKMAN_VIRAL_BLUEPRINT: string;
  export const KIDS_ANIMATION_VIRAL_BLUEPRINT: string;

  export function getPilotViralDirective(categoryId?: string): string;

  export interface PublishingPackFallback {
    viralTitle: string;
    hookOverlay3s: string;
    caption: string;
    hashtags: string[];
    loopCue: string;
  }

  export function buildPublishingPackFallback(
    idea: { title?: string; hook?: string; categoryId?: string },
    scenes?: { beatTitle?: string }[],
    dialogLang?: string
  ): PublishingPackFallback | undefined;
}
