export type AdaptivePanelMode = 'auto' | '1' | '2' | '4' | '6' | 'full';
export type SupportedPanelCount = 1 | 2 | 4 | 6 | 8 | 9;

export interface AdaptivePanelModeOption {
  id: AdaptivePanelMode;
  panelCount?: SupportedPanelCount;
  shortLabelId: string;
  shortLabelEn: string;
  descriptionId: string;
  descriptionEn: string;
}

export const SUPPORTED_PANEL_COUNTS: readonly SupportedPanelCount[];
export const KEYFRAME_MORPH_MAX_SECONDS: number;
export const ADAPTIVE_PANEL_MODE_OPTIONS: readonly AdaptivePanelModeOption[];

export function normalizeSupportedPanelCount(
  rawCount: unknown,
  isAdOrAffiliate?: boolean
): SupportedPanelCount;

export function normalizeAdaptivePanelMode(rawMode: unknown): AdaptivePanelMode;

export function resolveRecommendedPanelCount(params?: {
  categoryId?: string;
  subcategoryId?: string;
  duration?: string | number;
  isAdOrAffiliate?: boolean;
  totalEpisodes?: number;
}): {
  panelCount: SupportedPanelCount;
  reasonId: string;
  reasonEn: string;
};

export interface EffectivePanelSpec {
  mode: AdaptivePanelMode;
  panelCount: SupportedPanelCount;
  isAutoRecommended: boolean;
  recommendedPanelCount: SupportedPanelCount;
  recommendationReasonId: string;
  recommendationReasonEn: string;
  keyframeDurationLimited: boolean;
  keyframeLimitNoticeId: string;
  keyframeLimitNoticeEn: string;
  formatMode: string;
  badgeId: string;
  badgeEn: string;
  taskDescription: string;
  sourceImageLabel: string;
  negativeGridGuardrails: string;
  gridLayout: {
    total_panels: SupportedPanelCount;
    rows: number;
    columns: number;
    reading_order: string;
    panel_borders: string;
    panel_numbers: string;
    format_mode: string;
  };
  defaultBeats: Array<{
    beat: string;
    shot: string;
    angle: string;
    movement: string;
    framing: string;
    emotion: string;
  }> | null;
}

export function resolveEffectivePanelSpec(params?: {
  mode?: string;
  explicitPanelCount?: number;
  categoryId?: string;
  subcategoryId?: string;
  duration?: string | number;
  isAdOrAffiliate?: boolean;
  totalEpisodes?: number;
  aspectRatio?: string;
}): EffectivePanelSpec;

export function buildAdaptivePanelPromptDirective(params?: {
  panelSpec?: EffectivePanelSpec;
  totalSec?: number;
  categoryId?: string;
  isAdOrAffiliate?: boolean;
}): string;

export function buildContinuousShotSpec(params?: {
  categoryId?: string;
  totalSec?: number;
  aspectRatio?: string;
  targetModel?: string;
  scene?: Record<string, any>;
  anchor?: string;
  styleLabel?: string;
  includeVoiceover?: boolean;
  voLine?: string;
}): {
  shot_mode: 'seamless_ambient_loop' | 'single_take_continuous_choreography';
  is_seamless_loop: boolean;
  recommended_engines: string[];
  camera_arc: string;
  loop_bridge_instruction: string;
  ready_to_paste_i2v_prompt: string;
};

export function stripDialogueFromKeyframeAction(rawText?: string, fallback?: string): string;

export function buildKeyframeInterpolationSpec(params?: {
  categoryId?: string;
  subcategoryId?: string;
  totalSec?: number;
  aspectRatio?: string;
  targetModel?: string;
  scenes?: Array<Record<string, any>>;
  anchor?: string;
  styleLabel?: string;
  voLines?: Array<{ time?: string; line?: string }>;
}): {
  interpolation_mode: 'first_to_last_frame_morph' | 'two_beat_contrast_cut';
  clip_duration_seconds: number;
  max_supported_seconds: number;
  exceeds_clip_limit: boolean;
  audio_rule: string;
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
  voiceover_for_editing: string[];
};

export function buildAdaptiveImageRenderGridInstruction(params?: {
  panelCount?: number;
  aspectRatio?: string;
  categoryId?: string;
}): string;
