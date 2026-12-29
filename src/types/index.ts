// ============================================================================
// Fixprom — Type Definitions
// ============================================================================

// ---------------------------------------------------------------------------
// Core Enums / Union Types
// ---------------------------------------------------------------------------


export interface CategoryPromptOverrides {
  categories: Record<string, {
    creativeFramework?: string;
    hookStyle?: string;
    visualGuidance?: string;
    globalGuidance?: string;
    customDirective?: string;
    disableBuiltinDirective?: boolean;
  }>;
}

export type EnvironmentType =
  | 'urban'
  | 'suburban'
  | 'rural'
  | 'public_space'
  | 'natural'
  | 'indoor'
  | 'historical'
  | 'fantasy'
  | 'futuristic'
  | 'mixed';

export type VisualStyle =
  | 'cinematic_realistic'
  | 'anime_ghibli'
  | '3d_animation'
  | '2d_cartoon'
  | '2d_animation'
  | 'anime'
  | 'claymation'
  | '3d_product_commercial'
  | 'vintage_35mm'
  | 'neon_music_video'
  | 'documentary_realism'
  | 'stickman'
  | 'stylized'
  | 'surreal_fantasy'
  | 'minimalist_faceless'
  | 'ugc_handheld'
  | 'spiderverse_halftone'
  | 'y2k_minidv'
  | 'dark_editorial_3d'
  | 'isometric_diorama'
  | 'paper_felt_craft'
  | 'motion_explainer'
  | 'dark_noir_mystery'
  | 'macro_asmr_culinary'
  | 'quiet_luxury_editorial'
  | 'imax_epic_historical'
  | 'korean_webtoon'
  | 'microdrama_vertical'
  | 'indonesia_cinema'
  | 'kdrama_soft'
  | 'chinese_vertical'
  | 'kinetic_fight'
  | 'urban_boxing'
  | 'wuxia_ink'
  | 'atmospheric_horror'
  | 'epic_myth'
  | 'restoration_macro'
  | 'landscape_film'
  | 'wildlife_field'
  | 'science_cutaway'
  | 'food_overhead'
  | 'workshop'
  | 'outdoor_field'
  | 'botanical'
  | 'clean_desk'
  | 'luxury_packshot'
  | 'speculative_vfx'
  | 'miniature_macro'
  | 'mixed_depth'
  | 'ink_noir'
  | 'cyber_film';

export type ContextProfilePreset =
  | 'indonesia_natural'
  | 'indonesia_urban'
  | 'indonesia_rural'
  | 'global_neutral'
  | 'southeast_asia'
  | 'fantasy_custom';

export type Platform =
  | 'tiktok'
  | 'instagram_reels'
  | 'youtube_shorts'
  | 'facebook_reels'
  | 'multi_platform'
  | 'custom';

export type DurationRange =
  | '5s'
  | '8s'
  | '10s'
  | '15s'
  | '30s'
  | '45s'
  | '60s'
  | '90s'
  | '180s'
  | '10-15s'
  | '15-30s'
  | '30-60s'
  | '1-3min'
  | 'custom';

export type TrendApproach =
  | 'trend_first'       // Start from a trending format and adapt content to it
  | 'topic_first'       // Start from the topic and find a trending wrapper
  | 'evergreen'         // Ignore trends, focus on timeless content
  | 'hybrid';           // Blend trending format with evergreen substance

export type DialogLanguage =
  | 'indonesian'
  | 'javanese'
  | 'sundanese'
  | 'english'
  | 'malay'
  | 'none'             // No dialogue (text overlay / narration only)
  | 'mixed';           // Code-switching, e.g. Indonesian + English

export type DialogueMode =
  | 'auto'               // Otomatis sesuai kategori (default)
  | 'narration'          // Narasi / voiceover pencerita
  | 'character_dialogue' // Dialog langsung antar 2+ karakter (tanpa narasi)
  | 'none';              // Tanpa dialog & tanpa suara (ekspresi, perilaku, aksi visual)

export type DialoguePsychologyMode =
  | 'auto'
  | 'escalating_curious_to_panic'
  | 'panic_urgent'
  | 'fear_dread'
  | 'awe_wonder'
  | 'curious_puzzled';

export type CameraPerspectiveMode =
  | 'auto'                   // Otomatis variatif sesuai format viral kategori (VLOG / POV / Sinematik)
  | 'vlog_host'              // Karakter utama / model tampil memegang kamera VLOG & berinteraksi langsung
  | 'first_person_pov'       // Sudut mata orang pertama (POV) + voiceover orang pertama interaktif ala vlogger
  | 'cinematic_third_person'; // Kamera sinematik orang ketiga multi-angle

// ---------------------------------------------------------------------------
// Microdrama & Multi-Episode Mini-Series Types
// ---------------------------------------------------------------------------

export type EpisodeCountPreset = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12;
export type StoryFormat = 'microdrama' | 'mini_series';
export type EpisodeCountMode = 'auto' | 'manual';

/** 12 canonical story types from the Short Drama Studio rules (microdrama only). */
export type MicrodramaStoryType =
  | 'auto'
  | 'hidden_status'
  | 'forced_deal'
  | 'payback'
  | 'second_chance'
  | 'wrong_person'
  | 'love_with_enemy'
  | 'secret_on_timer'
  | 'underdog_on_stage'
  | 'family_war'
  | 'trap'
  | 'dark_deal'
  | 'snowball_lie';

export type MicrodramaTropeArchetype =
  | 'auto'
  | 'hidden_identity_karma'
  | 'betrayal_comeback'
  | 'family_inheritance_sandwich'
  | 'secret_past_romance'
  | 'psychological_evidence_mystery'
  | (string & {});

export type MicrodramaCliffhangerStyle =
  | 'auto'
  | 'identity_reveal_cut'
  | 'shock_arrival'
  | 'evidence_exposed'
  | 'moral_dilemma_debate'
  | 'cathartic_finale_payoff'
  | (string & {});

/** Strictly scoped to categoryId === 'microdrama' */
export type MicrodramaCulturalStylePreset =
  | 'indonesia_modern'
  | 'korean_drama_realistic';

export interface CharacterTurnaroundSheetPromptItem {
  index: number;
  characterName: string;
  role: string;
  slotLabel: string;
  hasPhotoLock: boolean;
  promptText: string;
}

export interface IndividualSceneVideoPromptItem {
  sceneNumber: number;
  headerLabel: string;
  beatTitle: string;
  durationHintSeconds: number;
  visibleCharacters: string[];
  speakerAttribution?: string;
  promptText: string;
}

export interface MicrodramaEpisodeOutlineItem {
  episodeNumber: number;
  title: string;
  roleLabel?: string;
  hook0to3s: string;
  coreConflict: string;
  keyVisualProp: string;
  midTwist: string;
  endingCliffhanger: string;
}

export interface MicrodramaCastSummaryItem {
  slot: 'REF_CHARACTER_01' | 'REF_CHARACTER_02' | 'SUPPORTING_03' | 'SUPPORTING_04';
  name: string;
  role: string;
  visualAnchor: string;
  hiddenSecretOrGoal: string;
}

export interface MicrodramaSeriesBible {
  seriesTitle: string;
  logline: string;
  totalEpisodes: EpisodeCountPreset;
  /** Canonical Short Drama Studio story type (microdrama only). */
  storyType?: MicrodramaStoryType;
  tropeArchetype: MicrodramaTropeArchetype;
  locationLock: string;
  signatureProp: string;
  castSummary: MicrodramaCastSummaryItem[];
  episodesOutline: MicrodramaEpisodeOutlineItem[];
}

export interface PreviousEpisodeBridgeContext {
  spokenTurns?: Array<{ speaker: string; line: string }>;
  fromEpisodeNumber: number;
  episodeTitle?: string;
  endingCliffhanger: string;
  panel8Summary?: string;
  panel8EnglishAction?: string;
  lockedLocationName?: string;
  lockedEnglishEnvironment?: string;
  lockedCharacters?: Array<{
    name: string;
    role: string;
    appearance: string;
    clothing: string;
    voiceStyle?: string;
    consistencyAnchors?: string[];
    englishAnchor?: string;
  }>;
}

export interface EpisodicProductionConfig {
  enabled?: boolean;
  totalEpisodes: EpisodeCountPreset;
  episodeNumber: number;
  tropeArchetype?: MicrodramaTropeArchetype;
  cliffhangerStyle?: MicrodramaCliffhangerStyle;
  /** Canonical Short Drama Studio story type. Strictly used for microdrama. */
  storyType?: MicrodramaStoryType;
  /** Strictly used ONLY when categoryId === 'microdrama' */
  culturalStylePreset?: MicrodramaCulturalStylePreset;
  /** Distinct narrative grammar for short Microdrama vs a longer Mini Series. */
  storyFormat?: StoryFormat;
  /** Auto selects an episode count from story complexity; manual honors totalEpisodes. */
  episodeCountMode?: EpisodeCountMode;
  seriesBible?: MicrodramaSeriesBible;
  previousEpisodeContext?: PreviousEpisodeBridgeContext | null;
}

// ---------------------------------------------------------------------------
// Context Profile
// ---------------------------------------------------------------------------

/** Localization hints embedded in a context profile. */
export interface ContextLocalization {
  /** Default region for location suggestions (e.g. "Indonesia", "Southeast Asia"). */
  region: string;
  /** Cultural notes the LLM should respect when generating ideas/scenes. */
  culturalNotes: string[];
  /** Names pool style — e.g. "indonesian_common", "global_neutral". */
  namingConvention: string;
  /** Currency symbol used in price/business scenarios. */
  currency: string;
  /** Landscape / nature descriptors typical for the region. */
  typicalLandscapes: string[];
}

export interface ContextProfile {
  id: string;
  name: string;
  targetMarket: string;
  environment: EnvironmentType;
  visualStyle: VisualStyle;
  dialogLanguage: DialogLanguage;
  captionLanguage: string;
  /** Prompt language is always English for maximum model compatibility. */
  promptLanguage: 'en';
  localization: ContextLocalization;
  preset: ContextProfilePreset;
  /** Optional per-project overrides that patch any field above. */
  overrides?: Partial<Omit<ContextProfile, 'id' | 'overrides'>>;
}

// ---------------------------------------------------------------------------
// Content Archetype
// ---------------------------------------------------------------------------

/**
 * Four top-level content production archetypes.
 * Determines the system prompt engine, beat structure, and adaptive UI labels.
 */
export type ContentArchetype = 'how_to' | 'thought_experiment' | 'commercial' | 'storytelling';

/** Localized display labels for a given archetype */
export interface ArchetypeLabels {
  /** Badge label shown in parameter form */
  badge: string;
  badgeEn: string;
  /** Primary field label (replaces "Premis Inti") */
  primaryLabel: string;
  primaryLabelEn: string;
  /** Secondary field label (replaces "Sinopsis Singkat") */
  secondaryLabel: string;
  secondaryLabelEn: string;
  /** Story beats section label */
  beatsLabel: string;
  beatsLabelEn: string;
  /** Ending/payoff section label */
  endingLabel: string;
  endingLabelEn: string;
  /** Short description of what the archetype produces */
  description: string;
  descriptionEn: string;
  /** Tailwind color classes for the badge */
  colorClass: string;
}

// ---------------------------------------------------------------------------
// Content Categories
// ---------------------------------------------------------------------------

export interface CategorySubcategory {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
}

export interface ContentCategory {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  /** Thumbnail preview image URL for visual style & category card showcase */
  thumbnailUrl?: string;
  /** Grouping label for the sidebar (e.g. "Emotional", "Educational"). */
  group: string;
  groupEn?: string;
  subcategories: CategorySubcategory[];
  /** High-level storytelling framework (e.g. "3-act micro-arc"). */
  creativeFramework: string;
  creativeFrameworkEn?: string;
  /** Recommended hook style (e.g. "question", "shock_statement", "visual_mystery"). */
  hookStyle: string;
  hookStyleEn?: string;
  /** Visual direction notes for this category. */
  visualGuidance: string;
  visualGuidanceEn?: string;
  /** Global mixed cultural and architectural guidance. */
  globalGuidance?: string;
  globalGuidanceEn?: string;
  /** Additional category-level rules & constraints (column 5 in Prompt Engine). */
  customDirective?: string;
  suggestedDuration: DurationRange[];
  exampleIdeas: string[];
  exampleIdeasEn?: string[];
  icon: string;
}

// ---------------------------------------------------------------------------
// Content Ideas
// ---------------------------------------------------------------------------

export type ReferenceLockMode = 'face_and_outfit' | 'face_only_adaptive';
export type AdaptivePanelMode = 'auto' | '1' | '2' | '4' | '6' | 'full';

export interface TimeTravelLocationItem {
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

export interface ContentIdea {
  affiliateFormat?: string;
  dramaCast?: import('../lib/flowstoryboard/drama-catalog.mjs').DramaRole[];
  id: string;
  title: string;
  hook: string;
  premise: string;
  synopsis: string;
  storyBeats: string[];
  conflict: string;
  ending: string;
  estimatedDuration: DurationRange;
  visualStyle: VisualStyle;
  platform?: Platform;
  productBrandName?: string;
  targetModel?: string;
  targetAudience?: string;
  suggestedLocation: string;
  localizationNotes: string;
  creativeRationale: string;
  trendEvidence?: string;
  storyboardType?: 'clip' | 'ad';
  categoryId: string;
  subcategoryId?: string;
  subcatName?: string;
  subcatDescription?: string;
  saved: boolean;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  viralMetrics?: {
    viralScore: number;
    hookScore: number;
    retentionScore: number;
    visualFitScore: number;
  };
  productReferenceImages?: string[];
  modelReferenceImage?: string;
  coStarReferenceImage?: string;
  productReferenceImage?: string;
  referenceLockMode?: ReferenceLockMode;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  cameraMode?: CameraPerspectiveMode;
  /** Strictly used ONLY when categoryId === 'time-travel' */
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  /** Multi-episode Series Bible (microdrama: 1, 4, 8, or 12 episodes; legacy counts remain accepted) */
  seriesBible?: MicrodramaSeriesBible;
  episodicConfig?: EpisodicProductionConfig;
  tropeArchetype?: MicrodramaTropeArchetype;
  cliffhangerStyle?: MicrodramaCliffhangerStyle;
  storyDNA?: {
    version?: number;
    storyFormat?: StoryFormat;
    totalEpisodes?: number;
    genreMix?: string[];
    premise?: string;
    conflictEngine?: string;
    protagonistDrive?: string;
    characterDynamics?: string[];
    twistMechanism?: string;
    setting?: string;
    endingType?: string;
    themes?: string[];
    fingerprint?: string;
  };
  recommendedPanelCount?: number;
  /** Original verbatim idea/description typed by the user (Priority #1 story reference) */
  userBrief?: string;
  storySource?: string;
  isDirectUserBrief?: boolean;
  createdAt: string; // ISO-8601
}

export interface DevelopStoryOptions {
  backgroundDelivery?: boolean;
  parentProject?: string;
  resumeDelivery?: string;
  platform?: Platform;
  aspectRatio?: string;
  visualStyle?: VisualStyle;
  duration?: DurationRange | string;
  storyboardType?: 'clip' | 'ad';
  panelMode?: AdaptivePanelMode;
  targetSceneCount?: number;
  productBrandName?: string;
  targetModel?: string;
  targetAudience?: string;
  customTopic?: string;
  subcategoryId?: string;
  subcatName?: string;
  subcatDescription?: string;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  viralMetrics?: {
    viralScore: number;
    hookScore: number;
    retentionScore: number;
    visualFitScore: number;
  };
  includeVoiceoverInVideo?: boolean;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  cameraMode?: CameraPerspectiveMode;
  productImage?: string;
  modelImage?: string;
  coStarImage?: string;
  referenceLockMode?: ReferenceLockMode;
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  userBrief?: string;
  episodicConfig?: EpisodicProductionConfig;
  tropeArchetype?: MicrodramaTropeArchetype;
  cliffhangerStyle?: MicrodramaCliffhangerStyle;
  singleSceneOnly?: boolean;
  bundleImageRender?: boolean;
}

export interface IdeaGenerationConfig {
  dramaCast?: import('../lib/flowstoryboard/drama-catalog.mjs').DramaRole[];
  creativeBrief?: {values:Record<string,string>;locks:string[];vary:boolean};
  projectId?: string;
  categoryId: string;
  subcategoryId?: string;
  platform: Platform;
  duration: DurationRange;
  visualStyle: VisualStyle;
  contextProfile: ContextProfile;
  dialogLanguage: DialogLanguage;
  trendApproach: TrendApproach;
  additionalTheme?: string;
  targetAudience?: string;
  ideaCount: number;
  storyboardType?: 'clip' | 'ad';
  ideaMode?: 'ai_generate' | 'manual_input';
  productBrandName?: string;
  targetModel?: string;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  viralMetrics?: {
    viralScore: number;
    hookScore: number;
    retentionScore: number;
    visualFitScore: number;
  };
  productReferenceImages?: string[];
  productImage?: string;
  modelImage?: string;
  coStarImage?: string;
  referenceLockMode?: ReferenceLockMode;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  cameraMode?: CameraPerspectiveMode;
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  userBrief?: string;
  episodicConfig?: EpisodicProductionConfig;
  tropeArchetype?: MicrodramaTropeArchetype;
  cliffhangerStyle?: MicrodramaCliffhangerStyle;
  panelMode?: AdaptivePanelMode;
  targetSceneCount?: number;
}

// ---------------------------------------------------------------------------
// Character & World Bibles
// ---------------------------------------------------------------------------

export interface CharacterBible {
  id: string;
  projectId: string;
  name: string;
  age?: number;
  gender?: string;
  appearance: string;
  clothing: string;
  personality: string;
  role: string;
  backstory?: string;
  voiceStyle?: string;
  photoReference?: string;
  /** Visual anchors that must stay consistent across scenes. */
  consistencyAnchors: string[];
  /** Pure English canonical visual anchor used strictly for AI image/video execution prompts. */
  englishAnchor?: string;
}

export interface WorldBible {
  id: string;
  projectId: string;
  name: string;
  environmentType: EnvironmentType;
  description: string;
  /** Pure English master environment description used for AI image/video execution prompts. */
  englishEnvironment?: string;
  timeOfDay: string;
  weather: string;
  props: string[];
  rules: string[];
  moodAndTone: string;
  colorPalette: string[];
}

// ---------------------------------------------------------------------------
// Scene System
// ---------------------------------------------------------------------------

export interface SceneLocation {
  environmentType: EnvironmentType;
  description: string;
  specificPlace?: string;
  region?: string;
  timeOfDay: string;
  weather: string;
}

export interface SceneCamera {
  shot: string;
  angle: string;
  movement: string;
  framing: string;
}

export interface Scene {
  id: string;
  projectId: string;
  sceneNumber: number;
  beatTitle: string;
  purpose: string;
  summary: string;
  location: SceneLocation;
  characterActions: string;
  props: string[];
  dialogue?: string;
  beats?: Array<{ title:string; place:string; time:string; action:string; englishAction:string; start:number; end:number;
    turns: Array<{speaker:string;line:string;delivery?:string;gesture?:string}> }>;
  script?: Partial<Record<'title'|'delivery'|'camera'|'insert'|'sfx'|'vfx'|'transition'|'endCard'|'state'|'directionEn', string>>;
  /** Exact Character Bible name of the on-camera speaker for this scene. */
  dialogueSpeaker?: string;
  /** Reason this utterance belongs to the visible panel. */
  dialogueIntent?: string;
  /** Previous dialogue/event this utterance answers. */
  dialogueRespondsTo?: string;
  /** Canonical Character Bible names visible in this panel. */
  visibleCharacters?: string[];
  /** Required rationale for an intentional silent reaction beat. */
  silentBeatReason?: string;
  narration?: string;
  camera: SceneCamera;
  lighting: string;
  /** Cross-scene consistency references (e.g. "character wears same red scarf"). */
  continuityAnchors: string[];
  imagePrompt: string;
  videoPrompt: string;
  negativePrompt: string;
  locked: boolean;
  action?: string;
  reaction?: string;
  keyObject?: string;
  emotion?: string;
  voiceTag?: string;
  voiceoverLine?: string;
  timeHint?: string;
  /** Pure English physical action description used for AI image/video execution prompts. */
  englishAction?: string;
  fightState?: { start: string; end: string; continues: boolean };
  englishEquipment?: string;
  englishSetting?: string;
  englishKeyObject?: string;
  englishReaction?: string;
  englishEmotion?: string;
  englishSfx?: string;
}

// ---------------------------------------------------------------------------
// Storyboard Master Prompt Types (FlowStoryboard-Pro)
// ---------------------------------------------------------------------------

export interface StoryboardPanelItem {
  panel: number;
  beat: string;
  shot_type: string;
  camera: string;
  description: string;
  action?: string;
  reaction?: string;
  time_hint?: string;
  key_object?: string;
  emotion?: string;
  voiceover?: string;
  dialogue_speaker?: string;
  dialogue_intent?: string;
}

export interface StoryboardOnScreenPlacement {
  panel?: number;
  appears_at?: string;
  text: string;
  style?: string;
  animation?: string;
}

export interface StoryboardIngredientRef {
  id: string;
  source_image?: string;
  description: string;
  used_in_panels?: number[];
}

export interface StoryboardImagePromptJSON {
  subcategory_id?: string;
  affiliate_format?: string;
  camera_direction?: string;
  task: string;
  style: string;
  aspect_ratio: string;
  header?: {
    video_title?: string;
    total_video_time?: string;
    shots_count?: number;
    keywords?: string[];
    legend_icons?: string[];
  };
  grid_layout: {
    total_panels: number;
    rows: number;
    columns: number;
    reading_order: string;
    panel_borders: string;
    panel_numbers: string;
    format_mode?: string;
  };
  global_consistency: {
    anchor_description: string;
    color_palette: string;
    lighting: string;
    environment: string;
  };
  on_screen_text: {
    rule: string;
    placements: StoryboardOnScreenPlacement[];
  };
  ingredients_references: StoryboardIngredientRef[];
  panels: StoryboardPanelItem[];
  negative_prompt: string;
}

export interface StoryboardTimelineEntry {
  shots?: Array<{
    action: string;
    direction: string;
    duration_seconds: number;
    sound: string;
    dialogue: Array<{speaker: string; line: string; gesture?: string; delivery?: string}>;
  }>;
  frame_ref: string;
  time: string;
  action: string;
  camera_move: string;
  motion_intensity: string;
  transition_to_next: string;
  audio: string;
}

export interface StoryboardVideoPromptJSON {
  affiliate_format?: string;
  camera_direction?: string;
  task: string;
  category_id?: string;
  subcategory_id?: string;
  storyboard_reference_rule?: string;
  single_frame_i2v_rule?: string;
  source_image: string;
  style: string;
  aspect_ratio: string;
  duration_seconds: number;
  model_target?: string;
  dialogue_language?: DialogLanguage;
  dialogue_mode?: DialogueMode | 'none';
  ingredients_references: string[];
  on_screen_text: {
    rule: string;
    placements: StoryboardOnScreenPlacement[];
  };
  timeline: StoryboardTimelineEntry[];
  audio_design: {
    music_mood: string;
    sfx_layers: string;
    voiceover: {
      coverage_rule: string;
      voice_match_rule: string;
      lines: Array<{ time: string; line: string; speaker?: string; voice_tag?: string }>;
      total_word_limit: string;
    };
    dialogue_for_cinematic?: string;
  };
  consistency_lock: string;
  negative_prompt: string;
  closing_directive?: string;
  continuous_shot_spec?: {
    shot_mode: 'seamless_ambient_loop' | 'single_take_continuous_choreography';
    is_seamless_loop: boolean;
    recommended_engines: string[];
    camera_arc: string;
    loop_bridge_instruction: string;
    ready_to_paste_i2v_prompt: string;
  };
  keyframe_interpolation_spec?: {
    interpolation_mode: 'first_to_last_frame_morph' | 'two_beat_contrast_cut';
    clip_duration_seconds?: number;
    max_supported_seconds?: number;
    exceeds_clip_limit?: boolean;
    audio_rule?: string;
    voiceover_for_editing?: string[];
    supported_workflows: string[];
    first_frame_keyframe: {
      panel_ref: string;
      crop_region: string;
      state_summary: string;
    };
    last_frame_keyframe: {
      panel_ref: string;
      crop_region: string;
      state_summary: string;
    };
    morph_transition_prompt: string;
  };
}

export interface StoryboardValidationReport {
  timingTotal10s: boolean;
  anchorConsistent: boolean;
  ingredientRefsMatch: boolean;
  styleAspectIdentical: boolean;
  onScreenTextRuleCompliant: boolean;
  voiceoverRuleCompliant: boolean;
  microdramaDialogueRuleCompliant?: boolean;
  microdramaWardrobeRuleCompliant?: boolean;
  microdramaQualityRuleCompliant?: boolean;
  microdramaValidation?: ReturnType<typeof import('../lib/flowstoryboard/drama-output.mjs').validateDrama>;
  microdramaDialogueTurns?: number;
  microdramaDialogueSpeakers?: number;
  timestamp: string;
}

// ---------------------------------------------------------------------------
// Model Capabilities
// ---------------------------------------------------------------------------

export interface ModelCapability {
  modelId: string;
  provider: string;
  displayName: string;
  supportedDurations: string[];
  aspectRatios: string[];
  resolutions: string[];
  audioMode: string;
  dialogueLipSync: boolean | 'unknown';
  inputTypes: string[];
  maxReferences: number | 'unknown';
  endpointAvailable: boolean;
  regions: string[];
  commercialUse: boolean | 'unknown';
  documentationUrl: string;
  lastVerifiedAt: string; // ISO-8601
  verificationStatus: 'verified' | 'unknown' | 'needs_verification';
}

// ---------------------------------------------------------------------------
// Quality Control
// ---------------------------------------------------------------------------

export type QCStatus = 'PASS' | 'REVIEW' | 'FAIL';

export interface QCIssue {
  field: string;
  severity: QCStatus;
  message: string;
  suggestion?: string;
}

export interface QCResult {
  overallStatus: QCStatus;
  issues: QCIssue[];
  checkedAt: string; // ISO-8601
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------

export interface PublishingPack {
  viralTitle: string;
  hookOverlay3s: string;
  caption: string;
  hashtags: string[];
  loopCue: string;
}

export interface EpisodeStoryboardSnapshot {
  episodeNumber: number;
  totalEpisodes: number;
  episodeTitle: string;
  endingCliffhanger: string;
  panel8Summary?: string;
  panel8EnglishAction?: string;
  characters: CharacterBible[];
  worldBible?: WorldBible;
  scenes: Scene[];
  masterStoryboardImagePrompt?: StoryboardImagePromptJSON | string;
  masterStoryboardVideoPrompt?: StoryboardVideoPromptJSON | string;
  storyboardPlanSummary?: string[];
  storyboardValidationReport?: StoryboardValidationReport;
  publishingPack?: PublishingPack;
  storyboardRenderedImage?: string;
  storyboardRenderedAt?: string;
  storyboardRenderedModel?: string;
  storyboardRenderedSize?: string;
  generatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description?: string;
  categoryId: string;
  contextProfile: ContextProfile;
  selectedIdea?: ContentIdea;
  characters: CharacterBible[];
  worldBible?: WorldBible;
  scenes: Scene[];
  qcResult?: QCResult;
  targetModel?: string;
  platform?: Platform;
  cameraMode?: CameraPerspectiveMode;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  viralMetrics?: {
    viralScore: number;
    hookScore: number;
    retentionScore: number;
    visualFitScore: number;
  };
  productReferenceImages?: string[];
  modelReferenceImage?: string;
  modelReferenceName?: string;
  coStarReferenceImage?: string;
  coStarReferenceName?: string;
  productReferenceImage?: string;
  productReferenceName?: string;
  referenceLockMode?: ReferenceLockMode;
  masterStoryboardImagePrompt?: StoryboardImagePromptJSON | string;
  masterStoryboardVideoPrompt?: StoryboardVideoPromptJSON | string;
  storyboardPlanSummary?: string[];
  storyboardValidationReport?: StoryboardValidationReport;
  publishingPack?: PublishingPack;
  includeVoiceoverInVideo?: boolean;
  /** Rendered final 8/9-panel storyboard contact sheet image (compressed data URL) */
  storyboardRenderedImage?: string;
  storyboardRenderedAt?: string;
  storyboardRenderedModel?: string;
  storyboardRenderedSize?: string;
  pendingAutoStoryboardRender?: boolean;
  storyboardIncludeImage?: boolean;
  pendingStoryboardBundleToken?: string;
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  userBrief?: string;
  episodicConfig?: EpisodicProductionConfig;
  seriesBible?: MicrodramaSeriesBible;
  activeEpisodeNumber?: number;
  completedEpisodes?: Record<number, EpisodeStoryboardSnapshot>;
  status: 'draft' | 'in_progress' | 'completed';
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

// ---------------------------------------------------------------------------
// Trends
// ---------------------------------------------------------------------------

export interface TrendObservation {
  id: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  platform: Platform;
  region: string;
  regionEn?: string;
  observedAt: string; // ISO-8601
  sourceUrl: string;
  format: string;
  formatEn?: string;
  evidence: string;
  evidenceEn?: string;
  status: 'verified_trend' | 'trend_inspired' | 'evergreen' | 'unverified';
  categoryRelevance: string[];
  pinned?: boolean;
  isManual?: boolean;
}

export type TrendRefreshSource = 'default' | 'ai_web_search' | 'ai_llm_fallback' | 'admin_manual';

export interface TrendRadarConfig {
  autoRefreshEnabled: boolean;
  refreshIntervalDays: number;
  lastAutoRefreshedAt: string | null;
  lastManualSavedAt: string | null;
  lastRefreshAttemptAt?: string | null;
  lastRefreshSource: TrendRefreshSource;
  weekLabelId: string;
  weekLabelEn: string;
  items: TrendObservation[];
}

// ---------------------------------------------------------------------------
// Provider Credentials
// ---------------------------------------------------------------------------

export interface ProviderCredential {
  id: string;
  providerId?: string;
  modelId?: string;
  provider: string;
  maskedKey: string;
  status: 'active' | 'inactive' | 'unconfigured' | 'unverified' | 'failed';
  verificationMessage?: string;
  createdAt: string; // ISO-8601
  lastUsedAt?: string; // ISO-8601
}

// ---------------------------------------------------------------------------
// Video Generation
// ---------------------------------------------------------------------------

export type VideoJobStatus =
  | 'queued'
  | 'submitted'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface VideoGenerationJob {
  id: string;
  projectId: string;
  sceneNumber: number;
  modelId: string;
  providerId?: string;
  status: VideoJobStatus;
  providerJobId?: string;
  outputUrl?: string;
  error?: string;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  badge?: string | number;
}

// ---------------------------------------------------------------------------
// Subscription & Monetization
// ---------------------------------------------------------------------------

export type PlanTier = 'free' | 'pro' | 'studio';
export type BillingCycle = 'monthly' | 'yearly';
export type PaymentMethodType =
  | 'bca'
  | 'mandiri'
  | 'bri'
  | 'bni'
  | 'bsi'
  | 'cimb'
  | 'qris'
  | 'gopay'
  | 'dana'
  | 'ovo'
  | 'shopeepay'
  | (string & {});

export interface SubscriptionOrder {
  invoiceNumber: string;
  planTier: PlanTier;
  billingCycle: BillingCycle;
  amount: number;
  uniqueCode: number;
  totalAmount: number;
  paymentMethod: PaymentMethodType;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
}

export interface UserSubscription {
  tier: PlanTier;
  billingCycle?: BillingCycle;
  status: 'active' | 'trial' | 'expired' | 'pending_verification';
  trialStartedAt: string;
  trialEndsAt: string;
  expiresAt?: string;
  creditsBalance?: number;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  amount: number;
  balanceAfter: number;
  actionType: string;
  description?: string;
  createdAt: string;
}

export interface TopUpPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  popular?: boolean;
  description: string;
}

// ---------------------------------------------------------------------------
// Help & Support
// ---------------------------------------------------------------------------

export interface SupportFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  isActive: boolean;
  order: number;
}

export interface SupportConfig {
  email: string;
  whatsapp: string;
  showWhatsapp?: boolean;
  phone?: string;
  hours: string;
  address: string;
  helpdeskNote?: string;
  faqs: SupportFaqItem[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  admin_notes?: string;
  created_at: string;
  updated_at?: string;
}
