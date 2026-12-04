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

declare module '@/lib/flowstoryboard/category-defaults.mjs' {
  export const DEFAULT_CATEGORY_PROMPTS: Record<
    string,
    {
      creativeFramework: string;
      hookStyle: string;
      visualGuidance: string;
      globalGuidance: string;
      customDirective: string;
      negativePrompt?: string;
    }
  >;

  export const SILENT_BY_DEFAULT_CATEGORIES: Set<string>;
  export function sanitizeVoiceoverLine(rawText?: string, maxWords?: number): string;
  export function getCategoryNegativePrompt(categoryId?: string): string;
}

declare module '@/lib/flowstoryboard/prompt-engine-registry.mjs' {
  export const PROMPT_ENGINE_SETTINGS_KEY: string;
  export const CATEGORY_ARCHETYPE_MAP: Record<
    string,
    'commercial' | 'how_to' | 'thought_experiment' | 'storytelling'
  >;

  export interface EngineArchetypeDefault {
    id: 'commercial' | 'how_to' | 'thought_experiment' | 'storytelling';
    name: string;
    shortName: string;
    badge: string;
    description: string;
    defaultIdeasPrompt: string;
    defaultStoryboardPrompt: string;
  }

  export const ENGINE_ARCHETYPE_DEFAULTS: Record<string, EngineArchetypeDefault>;

  export interface EngineOverrideEntry {
    ideasPrompt?: string;
    storyboardPrompt?: string;
  }

  export interface CategoryPromptOverrideEntry {
    creativeFramework?: string;
    hookStyle?: string;
    visualGuidance?: string;
    globalGuidance?: string;
    customDirective?: string;
    disableBuiltinDirective?: boolean;
  }

  export interface PromptEngineOverrides {
    engines: Record<string, EngineOverrideEntry>;
    categories: Record<string, CategoryPromptOverrideEntry>;
  }

  export function getArchetypeForCategory(
    categoryId?: string
  ): 'commercial' | 'how_to' | 'thought_experiment' | 'storytelling';

  export function getBuiltinCategoryDirective(categoryId?: string): string;

  export function resolveCategoryWithOverrides<
    T extends {
      id: string;
      creativeFramework: string;
      hookStyle: string;
      visualGuidance: string;
      globalGuidance?: string;
      customDirective?: string;
    },
  >(
    categoryObj: T,
    overrides?: Partial<PromptEngineOverrides>
  ): T & { customDirective: string; disableBuiltinDirective: boolean; isCustomized: boolean };

  export function clearPromptEngineCache(): void;

  export const VIRAL_ENGAGEMENT_RUBRIC_V3: string;

  export function resolveEffectiveEnginePrompts(
    archetype?: string,
    overrides?: Partial<PromptEngineOverrides>
  ): {
    ideasPrompt: string;
    storyboardPrompt: string;
    isIdeasOverridden: boolean;
    isStoryboardOverridden: boolean;
  };

  export function buildLiveTrendDirectiveForCategory(
    trendRadarConfig: unknown,
    categoryId?: string,
    trendApproach?: string
  ): {
    directiveBlock: string;
    matchedTrends: Array<Record<string, unknown>>;
  };

  export function stripLegacyEngineOverrides(overrides?: Partial<PromptEngineOverrides>): {
    cleaned: PromptEngineOverrides;
    changed: boolean;
  };
  export function fetchPromptEngineOverrides(supabaseClient: unknown): Promise<PromptEngineOverrides>;
  export function fetchGlobalSystemPromptOverride(supabaseClient: unknown): Promise<string | null>;
  export function fetchActiveTrendRadarForPromptEngine(supabaseClient: unknown): Promise<Record<string, unknown> | null>;
}

declare module '@/lib/flowstoryboard/visual-styles-registry.mjs' {
  export interface VisualStyleRegistryEntry {
    code: string;
    id: string;
    mcpId: string;
    label: string;
    name: string;
    category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
    description: string;
    promptKeywords: string;
    negativePrompt: string;
    mcpNegativePrompt: string;
    sampleImageUrl: string;
  }

  export interface FlowStoryboardStyleEntry {
    code: string;
    id: string;
    shortId: string;
    name: string;
    numberedName: string;
    category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
    description: string;
    promptKeywords: string;
    negative_prompt: string;
    negativePrompt: string;
    sampleImageUrl: string;
  }

  export const VISUAL_STYLES_REGISTRY: VisualStyleRegistryEntry[];
  export const FLOWSTORYBOARD_STYLES_REGISTRY: FlowStoryboardStyleEntry[];
  export function findVisualStyleEntry(idOrCode?: string): VisualStyleRegistryEntry;
}

declare module '@/lib/flowstoryboard/video-duration.mjs' {
  import type { DurationRange, StoryboardVideoPromptJSON } from '@/types';

  export interface PanelTimelineSpec {
    totalSeconds: number;
    panelCount: number;
    slots: string[];
    panelSeconds: number[];
    commercialVoWindows: [string, string];
    hookWindow: string;
    midWindow: string;
    endWindow: string;
    perPanelWordLimit: number;
    commercialMaxWords: number;
    playbookWordBudgetLabel: string;
    sliceSummaryLabel: string;
  }

  export function parseDurationSeconds(rawInput?: unknown, fallbackSeconds?: number): number;
  export function formatDurationPreset(seconds: unknown): DurationRange;
  export function buildPanelTimelineSpec(totalSecondsInput?: unknown, panelCountInput?: number): PanelTimelineSpec;
  export function synchronizeVideoJsonDuration(
    videoJson: StoryboardVideoPromptJSON,
    totalSecondsInput: unknown,
    panelCountInput?: number
  ): StoryboardVideoPromptJSON;
  export function synchronizePlanSummaryDuration(
    planSummary: string[] | undefined,
    totalSecondsInput: unknown
  ): string[];
}
