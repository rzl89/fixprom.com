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
  import type { CameraPerspectiveMode } from '@/types';

  export const CAMERA_PERSPECTIVE_MODES: CameraPerspectiveMode[];
  export function normalizeCameraMode(rawMode?: string): CameraPerspectiveMode;
  export function buildCameraModeDirective(params?: {
    cameraMode?: string;
    categoryId?: string;
    dialogLanguage?: string;
    stage?: 'ideas' | 'storyboard';
  }): string;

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
  export const ALLOWED_VOICE_TAG_MAP: Readonly<Record<string, string>>;
  export function extractLeadingVoiceTag(rawText?: string): {
    voiceTag: string;
    cleanedText: string;
  };
  export function normalizeSceneVoiceTag(
    rawTag?: string,
    options?: { hasSpeech?: boolean; isFinalPanel?: boolean; priorHighEnergy?: boolean }
  ): string;
  export function voiceTagToVideoDeliveryPhrase(voiceTag?: string): string;
  export function formatTtsExportLine(params?: {
    index?: number;
    timeSlot?: string;
    voiceTag?: string;
    line?: string;
  }): string;
  export function extractQuotedDialogueOrNull(rawText?: string): string | null;
  export function isStageDirectionNotDialogue(rawText?: string): boolean;
  export function stripSpeakerPrefix(rawText?: string): string;
  export function sanitizeVoiceoverLine(
    rawText?: string,
    maxWords?: number,
    options?: { preserveSpeakerPrefix?: boolean }
  ): string;
  export function classifyPanelVoiceoverDelivery(params?: {
    shot?: string;
    angle?: string;
    actionText?: string;
    cameraMode?: string;
  }): {
    mode: 'on_camera_lipsync' | 'off_camera_vo' | 'first_person_pov_vo';
    faceVisible: boolean;
    audioVoLabel: string;
    actionSyncNote: string;
  };
  export function polishNaturalIndonesianVo(rawText?: string): string;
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
    finalPanelWordLimit: number;
    maxSpokenPanels: number;
    recommendedSpokenPanels: number[];
    maxTotalVoWords: number;
    endBufferSeconds: number;
    commercialMaxWords: number;
    playbookWordBudgetLabel: string;
    sliceSummaryLabel: string;
  }

  export function parseDurationSeconds(rawInput?: unknown, fallbackSeconds?: number): number;
  export function formatDurationPreset(seconds: unknown): DurationRange;
  export function computeAutoClipSegmentationSpec(
    totalSecondsInput?: unknown,
    targetModel?: string
  ): {
    totalSeconds: number;
    segmentCount: number;
    maxClipSeconds: number;
    avgClipSeconds: number;
    shouldSegment: boolean;
    isGoogleFlow: boolean;
    slots: string[];
    segmentSeconds: number[];
  };
  export function buildPanelTimelineSpec(totalSecondsInput?: unknown, panelCountInput?: number): PanelTimelineSpec;
  export function allocateVoiceoverAcrossPanels(
    panelCandidates?: Array<string | { rawVo?: string; faceVisible?: boolean; voiceTag?: string }>,
    specInput?: PanelTimelineSpec | null,
    options?: { preserveSpeakerPrefix?: boolean }
  ): {
    panelLines: string[];
    panelVoiceTags: string[];
    voTimelineLines: Array<{ time: string; line: string; voice_tag?: string }>;
    totalWords: number;
  };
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

declare module '@/lib/flowstoryboard/category-media-rules.mjs' {
  import type { ReferenceLockMode } from '@/types';

  export type CategoryMediaMode =
    | 'commercial_ad'
    | 'pet_subject'
    | 'location_scene'
    | 'stickman_traits'
    | 'presenter_hands'
    | 'era_transform_character'
    | 'kids_stylized_character'
    | 'presenter_or_subject'
    | 'character_reference';

  export interface CategoryMediaRule {
    categoryId: string;
    mediaMode: CategoryMediaMode;
    supportsUpload: boolean;
    supportsProductUpload: boolean;
    supportsModelUpload: boolean;
    supportsCoStarUpload: boolean;
    usesOutfit3QuarterView: boolean;
    allowProductCta: boolean;
    supportsLockModeToggle: boolean;
    defaultLockMode: ReferenceLockMode;
    uploadTitle: string;
    modelSlotLabel: string;
    coStarSlotLabel: string;
    productSlotLabel: string;
    helperText: string;
  }

  export const COMMERCIAL_CATEGORY_IDS: Set<string>;
  export const NON_MODEL_CATEGORY_IDS: Set<string>;
  export const HOW_TO_PRESENTER_CATEGORY_IDS: Set<string>;
  export const HUMAN_CHARACTER_CATEGORY_IDS: Set<string>;
  export const ERA_TRANSFORM_CATEGORY_IDS: Set<string>;
  export const KIDS_STYLIZED_CATEGORY_IDS: Set<string>;
  export const THOUGHT_EXPERIMENT_CATEGORY_IDS: Set<string>;
  export const CREATIVE_OBJECT_STORY_CATEGORY_IDS: Set<string>;

  export interface CategoryModelActingSpec {
    categoryId: string;
    roleSummaryId: string;
    recommendedAiToolId: string;
    secondaryAiToolId?: string;
    recommendedAiToolLabelId: string;
    recommendedAiToolBrief: string;
    actingOverrideEn: string;
    wardrobeRuleEn: string;
    isolationGuardrailEn: string;
  }

  export function normalizeReferenceLockMode(rawMode?: unknown, categoryId?: string): ReferenceLockMode;
  export function getCategoryMediaRule(categoryId?: string, storyboardType?: string): CategoryMediaRule;
  export function getCategoryModelActingSpec(
    categoryId?: string,
    options?: { referenceLockMode?: ReferenceLockMode; cameraMode?: string }
  ): CategoryModelActingSpec;
  export function buildCharacterAnchorDirective(params?: {
    categoryId?: string;
    modelDescription?: string;
    imageARef?: string;
    imageCoStarRef?: string;
    imageBRef?: string;
    visionNotes?: string;
    characters?: string;
    referenceLockMode?: ReferenceLockMode;
  }): {
    directiveText: string;
    anchorHint: string;
    ingredientsReferences: Array<{ id: string; description: string; used_in_panels: number[] }>;
  };
  export function buildVisionIdeasDirective(params?: {
    categoryId?: string;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
    hasProductImg?: boolean;
    referenceLockMode?: ReferenceLockMode;
  }): string;
  export function buildVisionStoryDirective(params?: {
    categoryId?: string;
    isAdOrAffiliate?: boolean;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
    hasProductImg?: boolean;
    referenceLockMode?: ReferenceLockMode;
  }): string;
  export function synchronizeReferenceLocksOnPackage<T>(
    parsedPkg: T,
    options?: {
      hasModelImg?: boolean;
      hasCoStarImg?: boolean;
      hasProductImg?: boolean;
      categoryId?: string;
      referenceLockMode?: ReferenceLockMode;
    }
  ): T;
}

declare module '@/lib/flowstoryboard/decoded-visual-schema.mjs' {
  export const DECODED_VISUAL_REQUIRED_KEYS: readonly string[];
  export const DECODED_VISUAL_JSON_SCHEMA: Record<string, unknown>;
  export function normalizeMotionBlueprint(raw: unknown): {
    beat_00_03: string;
    beat_03_07: string;
    beat_07_10: string;
  } | null;
  export const DecodedVisualSchema: {
    safeParse: (input: unknown) =>
      | { success: true; data: Record<string, unknown> }
      | { success: false; errors: string[] };
    parse: (input: unknown) => Record<string, unknown>;
  };
}

declare module '@/lib/flowstoryboard/vision-prompt-decoder.mjs' {
  export const IMAGE_TO_PROMPT_CREDIT_COSTS: Readonly<{ standard: number; cinema_pro: number }>;
  export const MAX_DECODER_DATA_URL_LENGTH: number;
  export function buildVisionDecoderSystemPrompt(analysisDepth?: string): string;
  export function callVisionDecoderModel(params?: {
    model?: string;
    systemPrompt?: string;
    userPrompt?: string;
    imageDataUrl?: string;
    analysisDepth?: string;
    isByok?: boolean;
    apiKey?: string;
    baseUrl?: string;
    provider?: string;
    llmConfig?: unknown;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }): Promise<{
    rawContent: string;
    modelUsed: string;
    usage?: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
      cached_tokens: number;
      uncached_prompt_tokens: number;
      cache_hit_percent: number;
    } | null;
  }>;
  export function checkDecoderRateLimit(
    actorKey?: string,
    maxPerMinute?: number,
    nowMs?: number
  ): { allowed: boolean; retryAfterSeconds: number };
  export function normalizeDecoderInput(payload?: Record<string, unknown>): Record<string, unknown>;
  export function clearHotDecodeCacheForTests(): void;
  export function computeImageDataUrlSha256(imageDataUrl?: string): Promise<string>;
  export function deriveTenantScopedImageHash(
    rawImageHash?: string,
    userId?: string | null
  ): Promise<string>;
  export function findCachedImageDecode(params?: {
    sampleId?: string;
    imageHash?: string;
    analysisDepth?: string;
    userId?: string | null;
    requireTenantScope?: boolean;
    supabaseClient?: unknown;
  }): Promise<{
    hit: boolean;
    source?: string;
    imageHash?: string;
    analysisDepth?: string;
    aspectRatio?: string;
    dominantColors?: string[];
    decodedLayers?: Record<string, unknown>;
    hitCount?: number;
  }>;
  export function decodeImageVisualLayers(params?: {
    imageDataUrl?: string;
    imageHash?: string;
    analysisDepth?: string;
    aspectRatio?: string;
    dominantColors?: string[];
    userId?: string | null;
    isByok?: boolean;
    enforceServerHash?: boolean;
    supabaseClient?: unknown;
    llmConfig?: unknown;
    apiKey?: string;
    replicateApiToken?: string;
    fetchImpl?: typeof fetch;
  }): Promise<{
    ok: boolean;
    status?: number;
    reason?: string;
    error?: string;
    imageHash?: string;
    analysisDepth?: string;
    aspectRatio?: string;
    dominantColors?: string[];
    decodedLayers?: Record<string, unknown>;
    hybridStatus?: string;
    modelUsed?: string;
    creditsCost?: number;
    cacheHit?: boolean;
  }>;
  export function fetchRecentUserDecodes(params?: {
    supabaseClient?: unknown;
    userId?: string;
    limit?: number;
  }): Promise<Array<Record<string, unknown>>>;
}

declare module '@/lib/flowstoryboard/clip-interrogator-client.mjs' {
  export const DEFAULT_CLIP_INTERROGATOR_VERSION: string;
  export const DEFAULT_CLIP_MODEL_NAME: string;
  export const DEFAULT_CLIP_MODE: string;
  export function parseClipInterrogatorOutput(
    rawOutput: unknown,
    meta?: { clipModelName?: string; mode?: string }
  ): {
    raw_prompt: string;
    blip_caption: string;
    raw_tags: string[];
    clean_style_tags: string[];
    clip_model: string;
    mode: string;
  } | null;
  export function runClipInterrogator(params?: {
    imageDataUrl?: string;
    mode?: string;
    clipModelName?: string;
    version?: string;
    replicateApiToken?: string;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }): Promise<{
    ok: boolean;
    skipped?: boolean;
    reason?: string;
    error?: string;
    clipInterrogator?: {
      raw_prompt: string;
      blip_caption: string;
      raw_tags: string[];
      clean_style_tags: string[];
      clip_model: string;
      mode: string;
    };
  }>;
}

declare module '*/image-to-prompt-samples.mjs' {
  export const IMAGE_TO_PROMPT_SAMPLES: readonly Record<string, unknown>[];
  export function findSamplePresetByHashOrId(hashOrId?: string): Record<string, unknown> | null;
}

declare module '@/lib/flowstoryboard/storyboard-fast-compiler.mjs' {
  export function formatVendorVideoPrompt(params?: Record<string, unknown>): string;
  export function formatVendorTimelineShot(params?: {
    targetModel?: string;
    shot?: string;
    movement?: string;
    baseAction?: string;
    lighting?: string;
  }): { action: string; cameraMove: string };
  export function buildCanonicalStoryboardSchemaPrompt(params?: Record<string, unknown>): string;
  export function compileCanonicalStoryboardBlueprint(
    rawBlueprint?: Record<string, unknown>,
    options?: Record<string, unknown>
  ): Record<string, unknown>;
}

declare module '@/lib/flowstoryboard/storyboard-image-renderer.mjs' {
  export const STORYBOARD_RENDER_CREDIT_COSTS: Readonly<{ medium: number }>;
  export const STORYBOARD_BUNDLE_CREDIT_COST: number;
  export const STORYBOARD_MAX_REF_DATAURL_LEN: number;
  export function resolveStoryboardCanvasSize(params?: {
    panelCount?: number;
    aspectRatio?: string;
  }): string;
  export function buildStoryboardRenderPrompt(params?: Record<string, unknown>): string;
  export function generateStoryboardGridImage(params?: Record<string, unknown>): Promise<{
    ok: boolean;
    status?: number;
    reason?: string;
    error?: string;
    imageDataUrl?: string;
    promptUsed?: string;
    modelUsed?: string;
    aiImageToolApplied?: string;
    quality?: 'medium' | 'high';
    panelCount?: number;
    aspectRatio?: string;
    size?: string;
    usedModelReference?: boolean;
    usedCoStarReference?: boolean;
    usedProductReference?: boolean;
    creditsCost?: number;
  }>;
  export function resolveAiImageToolActingBlock(
    categoryId?: string,
    referenceLockMode?: string,
    cameraMode?: string
  ): string;
}

declare module '@/data/time-travel-locations.mjs' {
  export interface TimeTravelLocationGroup {
    id: 'nusantara_history' | 'nusantara_folklore' | 'indonesia_future' | 'world_history_future';
    labelId: string;
    labelEn: string;
  }
  export interface TimeTravelLocationPreset {
    id: string;
    group: 'nusantara_history' | 'nusantara_folklore' | 'indonesia_future' | 'world_history_future';
    region: string;
    eraBadge: string;
    titleId: string;
    titleEn: string;
    researchFactId: string;
    englishSettingAnchor: string;
    eraWardrobeHint: string;
  }
  export const TIME_TRAVEL_LOCATION_GROUPS: TimeTravelLocationGroup[];
  export const TIME_TRAVEL_LOCATIONS: TimeTravelLocationPreset[];
  export function getTimeTravelLocationById(
    locationId?: string,
    customLocations?: TimeTravelLocationPreset[]
  ): TimeTravelLocationPreset | null;
  export function buildTimeTravelLocationDirective(params?: {
    categoryId?: string;
    locationId?: string;
    customLocation?: TimeTravelLocationPreset | null;
    userBrief?: string;
    stage?: 'ideas' | 'storyboard';
  }): string;
}

declare module '@/lib/flowstoryboard/user-brief-grounding.mjs' {
  export const SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES: ReadonlySet<string>;
  export const STORYTELLING_DOPAMINE_CATEGORIES: ReadonlySet<string>;
  export const STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT: string;
  export const STATIC_STORYTELLING_WOW_CONTRACT: string;
  export const STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT: string;
  export const CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT: string;
  export function isScientificResearchCategory(categoryId?: string): boolean;
  export function isStorytellingCategory(categoryId?: string): boolean;
  export function isInfiniteProbabilityWhatIfCategory(categoryId?: string): boolean;
  export function classifyUserBriefDepth(rawText?: string): {
    cleanBrief: string;
    wordCount: number;
    depth: 'none' | 'seed_keywords' | 'detailed_brief';
  };
  export function getCategoryScientificResearchLens(categoryId?: string): string;
  export function buildUserPrimaryBriefDirective(params?: {
    userBrief?: string;
    categoryId?: string;
    subcategoryId?: string;
    subcatName?: string;
    subcatDescription?: string;
    tropeArchetype?: string;
    cliffhangerStyle?: string;
    cameraMode?: string;
    visualStyle?: string;
    stage?: 'ideas' | 'storyboard';
    ideaCount?: number;
  }): string;
}

declare module '@/lib/flowstoryboard/mcp-quick-pick-catalog.mjs' {
  export interface McpCategoryGroup {
    id: string;
    code: string;
    icon: string;
    title: string;
    shortDesc: string;
    isCommercialGroup: boolean;
    categoryIds: string[];
  }
  export interface McpProductAdSubcategory {
    id: string;
    slug: string;
    name: string;
    desc: string;
    styleId: string;
    alternatives: string[];
    reason: string;
  }
  export const MCP_CATEGORY_GROUPS: McpCategoryGroup[];
  export const MCP_PRODUCT_AD_SUBCATEGORIES: McpProductAdSubcategory[];
  export const MCP_ALL_31_CATEGORIES: Array<{ id: string; name: string; groupId: string }>;
  export function buildGrouped31CategoriesCatalog(categories?: Array<Record<string, unknown>>): Array<{
    id: string;
    categories: Array<Record<string, unknown>>;
    [key: string]: unknown;
  }>;
  export const MCP_CATEGORY_STYLE_MAP: Record<
    string,
    { styleId: string; alternatives: string[]; reason: string }
  >;
  export const MCP_TARGET_VIDEO_MODELS: Array<{ id: string; label: string }>;
  export function resolveMcpCategorySmartDefaults(
    categoryId?: string,
    productCategory?: string
  ): {
    categoryId: string;
    projectType: 'ad' | 'cinematic';
    visualStyleId: string;
    visualStyleName: string;
    alternatives: Array<{ id: string; name: string }>;
    styleReason: string;
    duration: string;
    aspectRatio: string;
    cameraMode: string;
    voiceoverLanguage: string;
    dialogueMode: string;
    targetModel: string;
    useReferenceBundle: boolean;
  };
  export function buildGuidedQuickPickStepText(params?: Record<string, unknown>): string;
}

declare module '@/lib/flowstoryboard/mcp-quick-studio-widget.mjs' {
  export const MCP_QUICK_STUDIO_URI: string;
  export const MCP_QUICK_STUDIO_MIME: string;
  export function getMcpQuickStudioToolMeta(
    invoking?: string,
    invoked?: string
  ): Record<string, unknown>;
  export function buildMcpQuickStudioHtml(params?: Record<string, unknown>): string;
}

declare module '@/lib/flowstoryboard/microdrama-series-engine.mjs' {
  import type {
    CharacterBible,
    CharacterTurnaroundSheetPromptItem,
    EpisodeCountPreset,
    EpisodeStoryboardSnapshot,
    EpisodicProductionConfig,
    IndividualSceneVideoPromptItem,
    MicrodramaCliffhangerStyle,
    MicrodramaCulturalStylePreset,
    MicrodramaSeriesBible,
    MicrodramaTropeArchetype,
    PreviousEpisodeBridgeContext,
    Scene,
    WorldBible,
  } from '@/types';

  export const EPISODIC_CAPABLE_CATEGORY_IDS: Set<string>;
  export const VALID_EPISODE_COUNTS: readonly EpisodeCountPreset[];
  export const EPISODE_COUNT_PRESETS: ReadonlyArray<{
    count: EpisodeCountPreset;
    id: string;
    shortId: string;
    labelId: string;
    labelEn: string;
    badgeId: string;
    descriptionId: string;
  }>;
  export const MICRODRAMA_TROPE_ARCHETYPES: ReadonlyArray<{
    id: MicrodramaTropeArchetype;
    labelId: string;
    labelEn: string;
    promptRuleEn: string;
  }>;
  export const MICRODRAMA_CLIFFHANGER_STYLES: ReadonlyArray<{
    id: MicrodramaCliffhangerStyle;
    labelId: string;
    labelEn: string;
    promptRuleEn: string;
  }>;
  export const MICRODRAMA_CULTURAL_STYLE_PRESETS: ReadonlyArray<{
    id: MicrodramaCulturalStylePreset;
    labelId: string;
    labelEn: string;
    shortLabelId: string;
    badgeId: string;
    descriptionId: string;
  }>;

  export function isEpisodicCategorySupported(categoryId?: string): boolean;
  export function isPrimaryMicrodramaCategory(categoryId?: string): boolean;
  export function normalizeEpisodeCountPreset(rawCount?: unknown, categoryId?: string): EpisodeCountPreset;
  export function normalizeTropeArchetype(rawTrope?: string, categoryId?: string): MicrodramaTropeArchetype;
  export function normalizeCliffhangerStyle(rawStyle?: string, categoryId?: string): MicrodramaCliffhangerStyle;
  export function normalizeMicrodramaCulturalStylePreset(
    rawPreset?: string,
    categoryId?: string
  ): MicrodramaCulturalStylePreset;
  export function buildMicrodramaCulturalStyleDirective(params?: {
    categoryId?: string;
    culturalStylePreset?: string;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
    stage?: 'ideas' | 'storyboard';
  }): string;
  export function normalizeEpisodicConfig(
    raw?: Partial<EpisodicProductionConfig> | Record<string, unknown>,
    categoryId?: string
  ): Required<
    Pick<
      EpisodicProductionConfig,
      | 'enabled'
      | 'totalEpisodes'
      | 'episodeNumber'
      | 'tropeArchetype'
      | 'cliffhangerStyle'
      | 'culturalStylePreset'
    >
  >;
  export function resolveEpisodeNarrativeRole(
    episodeNumberInput?: number,
    totalEpisodesInput?: number
  ): {
    episodeNumber: number;
    totalEpisodes: number;
    roleCode:
      | 'STANDALONE_TWIST'
      | 'PILOT_HARD_HOOK'
      | 'ESCALATION_PRESSURE'
      | 'MID_SERIES_REVERSAL'
      | 'PRE_FINALE_CRISIS'
      | 'FINALE_CATHARTIC_PAYOFF';
    roleLabelId: string;
    roleLabelEn: string;
    allowsFullResolution: boolean;
    coldOpenRuleEn: string;
    pacingCurveEn: string;
    endingRuleEn: string;
  };
  export function buildFallbackSeriesBible(params?: {
    categoryId?: string;
    title?: string;
    hook?: string;
    premise?: string;
    conflict?: string;
    ending?: string;
    suggestedLocation?: string;
    totalEpisodes?: number;
    tropeArchetype?: string;
  }): MicrodramaSeriesBible;
  export function normalizeSeriesBible(
    rawBible?: unknown,
    fallbackOpts?: Record<string, unknown>
  ): MicrodramaSeriesBible;
  export function buildEpisodicIdeasDirective(params?: {
    categoryId?: string;
    totalEpisodes?: number;
    tropeArchetype?: string;
    cliffhangerStyle?: string;
    culturalStylePreset?: string;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
  }): string;
  export function buildEpisodicStoryboardDirective(params?: {
    categoryId?: string;
    episodeNumber?: number;
    totalEpisodes?: number;
    tropeArchetype?: string;
    cliffhangerStyle?: string;
    culturalStylePreset?: string;
    seriesBible?: MicrodramaSeriesBible | null;
    previousEpisodeContext?: PreviousEpisodeBridgeContext | null;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
  }): string;
  export function buildEpisodeStoryboardSnapshot(params?: Record<string, unknown>): EpisodeStoryboardSnapshot;
  export function buildPreviousEpisodeBridgeContext(
    snapshot?: EpisodeStoryboardSnapshot | null
  ): PreviousEpisodeBridgeContext | null;
  export function buildCharacterTurnaroundSheetPrompts(params?: {
    characters?: CharacterBible[];
    categoryId?: string;
    culturalStylePreset?: string;
    visualStyleLabel?: string;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
  }): {
    items: CharacterTurnaroundSheetPromptItem[];
    copyAllText: string;
  };
  export function buildIndividualSceneVideoPromptsBatch(params?: {
    scenes?: Scene[];
    characters?: CharacterBible[];
    worldBible?: WorldBible | null;
    aspectRatio?: string;
    totalSeconds?: number;
    categoryId?: string;
    culturalStylePreset?: string;
    visualStyleKeywords?: string;
    targetModel?: string;
    includeVoiceover?: boolean;
  }): {
    clipDurationSeconds: number;
    items: IndividualSceneVideoPromptItem[];
    copyAllBatchText: string;
  };

  export interface ContinuousClipSegmentItem {
    segmentNumber: number;
    headerLabel: string;
    beatTitle: string;
    timeSlot: string;
    durationSeconds: number;
    startPanelNumber: number;
    endPanelNumber: number;
    coveredPanels: number[];
    bridgeFromPrevLastFrame: boolean;
    flowUploadGuideId: string;
    voiceoverText: string;
    voiceTag: string;
    speakerAttribution?: string;
    estimatedSpeechSeconds: number;
    breathingBufferSeconds: number;
    promptText: string;
  }

  export interface ContinuousClipSegmentsPack {
    totalSeconds: number;
    segmentCount: number;
    avgClipSeconds: number;
    shouldSegment: boolean;
    isGoogleFlow: boolean;
    items: ContinuousClipSegmentItem[];
    fullContinuousVoiceoverScript: string;
    fullTimedVoiceoverScript: string;
    copyAllSegmentsPromptText: string;
  }

  export function buildContinuousClipSegmentsPack(params?: {
    scenes?: Scene[];
    characters?: CharacterBible[];
    worldBible?: WorldBible | null;
    aspectRatio?: string;
    totalSeconds?: number;
    categoryId?: string;
    culturalStylePreset?: string;
    visualStyleKeywords?: string;
    targetModel?: string;
    includeVoiceover?: boolean;
    dialogueMode?: string;
    hasModelImg?: boolean;
    hasCoStarImg?: boolean;
    hasProductImg?: boolean;
    productBrandName?: string;
    panelCount?: number;
  }): ContinuousClipSegmentsPack;
}

declare module '@/lib/flowstoryboard/llm-config.mjs' {
  export const LLM_CONFIG_SETTINGS_KEY: string;
  export type VisionReasoningEffort = 'none' | 'low' | 'medium';
  export type LlmProvider = 'openai' | 'gemini';

  export interface LlmConfigShape {
    defaultModel: string;
    geminiImageModel?: string;
    temperature: number;
    visionTemperature: number;
    visionReasoningEffort: VisionReasoningEffort;
    enablePromptCaching: boolean;
  }

  export interface LlmCatalogOption {
    id: string;
    provider: LlmProvider;
    label: string;
    badge: string;
    description: string;
  }

  export interface GeminiImageModelOption {
    id: string;
    label: string;
  }

  export const LLM_PROVIDER_CATALOG: readonly LlmCatalogOption[];
  export const GEMINI_IMAGE_MODELS: readonly GeminiImageModelOption[];
  export const DEFAULT_LLM_CONFIG: LlmConfigShape & { geminiImageModel: string };
  export function resolveLlmProviderFromModel(model?: string): LlmProvider;
  export function resolveGeminiImageModel(llmConfig?: Partial<LlmConfigShape>): string;
  export function normalizeLlmConfig(raw?: Partial<LlmConfigShape> | Record<string, unknown>): LlmConfigShape;
  export function resolveImageEditFidelity(visionTemperature?: number): 'high' | 'low';
  export function buildLlmSamplingParams(params?: {
    model?: string;
    temperature?: number;
    hasVisionImages?: boolean;
    llmConfig?: Partial<LlmConfigShape>;
    apiSurface?: 'chat' | 'responses';
  }): Record<string, unknown>;
  export function hashApiKeyFingerprint(apiKey?: string): string;
  export function buildOpenAIPromptCacheKey(params?: {
    scope?: string;
    archetype?: string;
    categoryId?: string;
    variant?: string;
    isByok?: boolean;
    apiKey?: string;
    endpointUrl?: string;
    llmConfig?: Partial<LlmConfigShape>;
  }): string | undefined;
  export function shouldRetryWithoutPromptCacheKey(status?: number, errorMessage?: string): boolean;
  export function extractOpenAIUsageWithCacheMetrics(rawUsage?: unknown): {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cached_tokens: number;
    uncached_prompt_tokens: number;
    cache_hit_percent: number;
    prompt_tokens_details?: Record<string, unknown>;
    input_tokens_details?: Record<string, unknown>;
    completion_tokens_details?: Record<string, unknown>;
    output_tokens_details?: Record<string, unknown>;
  };
  export function clearLlmConfigCache(): void;
  export function fetchLlmConfig(supabaseClient: unknown): Promise<LlmConfigShape>;
}

declare module '@/lib/flowstoryboard/category-viral-presets.mjs' {
  import type {
    CameraPerspectiveMode,
    DialogLanguage,
    DialogueMode,
    DurationRange,
    Platform,
  } from '@/types';

  export interface CategoryTropeOption {
    id: string;
    labelId: string;
    labelEn: string;
    promptRuleEn: string;
  }

  export interface CategoryClosingOption {
    id: string;
    labelId: string;
    labelEn: string;
    promptRuleEn: string;
  }

  export interface CategoryNarrativeTaxonomy {
    tropeFieldLabelId: string;
    tropeFieldLabelEn: string;
    closingFieldLabelId: string;
    closingFieldLabelEn: string;
    signaturePropDefaultId: string;
    signaturePropRuleEn: string;
    panel1GenreHookRuleEn?: string;
    tropes: readonly CategoryTropeOption[];
    closings: readonly CategoryClosingOption[];
  }

  export interface CategoryViralPreset {
    duration: DurationRange;
    platform: Platform;
    cameraMode: CameraPerspectiveMode;
    dialogLanguage: DialogLanguage;
    dialogueMode: DialogueMode;
    defaultEpisodes: 1 | 3 | 5 | 8;
    storyboardType: 'clip' | 'ad';
    defaultIdeaCount: number;
    defaultTargetModel: string;
    recommendedVideoModelId: string;
    recommendedVideoModelLabel: string;
    recommendedVideoModelReasonId: string;
    viralPresetBadgeId: string;
  }

  export const MICRODRAMA_CANONICAL_TROPES: readonly CategoryTropeOption[];
  export const MICRODRAMA_CANONICAL_CLIFFHANGERS: readonly CategoryClosingOption[];
  export const CATEGORY_VIRAL_PRESETS: Readonly<Record<string, CategoryViralPreset>>;

  export function getCategoryNarrativeTaxonomy(categoryId?: string): CategoryNarrativeTaxonomy;
  export function normalizeCategoryTropeId(rawTrope?: unknown, categoryId?: string): string;
  export function normalizeCategoryClosingId(rawClosing?: unknown, categoryId?: string): string;
  export function getCategoryViralPreset(categoryId?: string): CategoryViralPreset;
  export function buildCategoryViralArcDirective(params?: {
    categoryId?: string;
    tropeArchetype?: string;
    cliffhangerStyle?: string;
    stage?: 'ideas' | 'storyboard';
  }): string;
}

declare module '@/lib/flowstoryboard/character-turnaround-studio.mjs' {
  export const TURNAROUND_CREDIT_COSTS: { canon: number; medium: number; high: number };
  export const TURNAROUND_STUDIO_DIRECTIVE: string;
  export const TURNAROUND_NEGATIVE_PROMPT: string;

  export interface CharacterCanonShape {
    characterId: string;
    canonVersion: string;
    typeApparentAge: string;
    heightProportions: string;
    skinTone: string;
    face: string;
    hair: string;
    outfit: string;
    footwear: string;
    accessories: string;
    asymmetricMarks: string;
    artStyle: string;
    palette: string;
    backViewInference: string;
    openQuestions: string;
  }

  export const TURNAROUND_PURPOSES: ReadonlyArray<{
    id: 'standard_5view' | 'modeling_3d' | 'video_ai_ref' | 'animation_2d';
    code: string;
    labelId: string;
    labelEn: string;
    subtitleId: string;
    viewCount: number;
    aspectRatio: string;
    size: string;
    viewLabels: string[];
  }>;

  export const TURNAROUND_SINGLE_VIEWS: ReadonlyArray<{
    id: 'C0' | 'C1' | 'C2' | 'C3' | 'C4';
    labelId: string;
    shortLabel: string;
    requiresFrontMaster: boolean;
    aspectRatio: string;
    size: string;
    instruction: string;
  }>;

  export const TURNAROUND_COMPANION_SHEETS: ReadonlyArray<{
    id: 'D1_expression' | 'D2_head' | 'D3_hands_props' | 'D5_costume_variant';
    code: string;
    labelId: string;
    descId: string;
    aspectRatio: string;
    size: string;
    viewCount: number;
    viewLabels: string[];
  }>;

  export const TURNAROUND_QA_CHECKLIST: ReadonlyArray<{
    id: string;
    labelId: string;
  }>;

  export function createEmptyCharacterCanon(characterId?: string, version?: string): CharacterCanonShape;
  export function formatCanonText(canonInput?: Partial<CharacterCanonShape>): string;
  export function buildCanonExtractorSystemPrompt(params?: { characterNotes?: string }): string;
  export function buildTurnaroundMasterPrompt(params?: {
    mode?: 'track1_sheet' | 'track2_view' | 'companion';
    purposeId?: string;
    videoSubMode?: 'v1_6view' | 'v2_expressions';
    viewId?: string;
    companionId?: string;
    useTpose?: boolean;
    hasReferenceImage?: boolean;
    canon?: Partial<CharacterCanonShape> | null;
    canonText?: string;
    fallbackDescription?: string;
    newOutfitSpec?: string;
    fixHint?: string;
  }): {
    promptText: string;
    negativePrompt: string;
    aspectRatio: string;
    size: string;
    viewLabels: string[];
    viewCount: number;
  };
  export function buildTurnaroundJsonSpec(params?: {
    purposeId?: string;
    canon?: Partial<CharacterCanonShape> | null;
    useTpose?: boolean;
  }): Record<string, unknown>;
}

declare module '@/lib/flowstoryboard/video-generator-tutorials.mjs' {
  export const TUTORIAL_RULES_UPDATED_DATE: string;
  export const SUPPORTED_TUTORIAL_MODELS: ReadonlyArray<string>;
  export const VIDEO_GENERATOR_TUTORIALS_DEC2026: Readonly<Record<string, Record<string, unknown>>>;
  export function normalizeTutorialModelId(rawModelId?: string): string;
  export function buildFinalPromptUsageTutorial(params?: {
    targetModel?: string;
    totalSeconds?: number;
    panelCount?: number;
    isAffiliateCategory?: boolean;
    isKeyframeMorph?: boolean;
    isSingleContinuous?: boolean;
    includeVo?: boolean;
    hasSegmentPack?: boolean;
    segmentCount?: number;
    avgClipSeconds?: number;
    aspectRatio?: string;
  }): {
    updatedLabel: string;
    modelId: string;
    generatorName: string;
    maxSingleClipSpec: string;
    referenceSlotsSpec: string;
    audioSpec: string;
    steps: Array<{ stepNumber: number; title: string; detail: string }>;
    recommendations: {
      recommendedMaxClipSeconds: number;
      summary: string;
      durationNotice: string | null;
      parameters: string[];
      promptIntegrityNote: string;
    } | null;
    avoidLegacyRules: string[];
  };
}

declare module '@/lib/flowstoryboard/nano-banana-engine.mjs' {
  export const NANO_BANANA_CREDIT_COSTS: Readonly<{ medium: number; high: number }>;
  export const NANO_BANANA_MAX_IMAGE_DATA_URL_LENGTH: number;
  export const NANO_BANANA_MAX_TOTAL_IMAGE_DATA_URL_LENGTH: number;
  export function getNanoBananaTool(toolId: string): Record<string, unknown> | null;
  export function validateNanoBananaInput(params?: {
    tool?: Record<string, unknown> | null;
    userBrief?: string;
    referenceImages?: Array<{ slotId?: string; dataUrl?: string }>;
  }): {
    ok: boolean;
    status?: number;
    reason?: string;
    error?: string;
    referenceImages?: Array<{ slotId: string; label: string; dataUrl: string }>;
  };
  export function generateNanoBananaImage(params?: Record<string, unknown>): Promise<Record<string, unknown>>;
}
