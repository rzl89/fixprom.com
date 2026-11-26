// Type declarations for kids-animation-prompt.mjs (ES module, no TS source)

export declare const VISUAL_STYLE_SPEC_MAP: Record<
  string,
  { label: string; promptKeywords: string; negativePrompt: string }
>;

export declare function resolveStyleSpec(styleId?: string): {
  id: string;
  label: string;
  promptKeywords: string;
  negativePrompt: string;
};

export declare const KIDS_ANIMATION_CHARACTER_GUIDE: string;
export declare const KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT: string;
export declare const KIDS_ANIMATION_STORY_SYSTEM_PROMPT: string;

export interface ClipPrompt {
  sceneNumber: number;
  sceneCode: string;
  beatTitle: string;
  timeSlot: string;
  videoPrompt: string;
  audioDesign: string;
  continuity: string;
}

export interface ClipBundle {
  clipPrompts: ClipPrompt[];
  copyAllVideoPrompts: string;
}

export declare function buildPerClipVideoPrompts(
  flowstoryboard?: { imageJson?: Record<string, unknown>; videoJson?: Record<string, unknown> },
  meta?: { visualStyle?: string; aspectRatio?: string; targetModel?: string; characterAnchor?: string }
): ClipBundle;

export declare const PILOT_VIRAL_CATEGORY_IDS: Set<string>;

export declare const STICKMAN_VIRAL_BLUEPRINT: string;
export declare const KIDS_ANIMATION_VIRAL_BLUEPRINT: string;

export declare function getPilotViralDirective(categoryId?: string): string;

export interface PublishingPackFallback {
  viralTitle: string;
  hookOverlay3s: string;
  caption: string;
  hashtags: string[];
  loopCue: string;
}

export declare function buildPublishingPackFallback(
  idea: { title?: string; hook?: string; categoryId?: string },
  scenes?: { beatTitle?: string }[],
  dialogLang?: string
): PublishingPackFallback | undefined;
