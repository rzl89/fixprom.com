import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type {
  VisualStyle,
  Platform,
  DurationRange,
  DialogLanguage,
  DialogueMode,
  DialoguePsychologyMode,
  CameraPerspectiveMode,
} from '@/types';

export const STUDIO_PREFS_KEY = 'fixprom_user_studio_prefs';

export type DefaultVisualStylePref = 'auto_category' | VisualStyle;
export type ActiveStudioDuration = '5s' | '10s' | '15s' | '30s' | '60s';

export interface StudioPreferences {
  defaultModelId: string;
  defaultVisualStyle: DefaultVisualStylePref;
  defaultCameraMode: CameraPerspectiveMode;
  defaultPlatform: Platform;
  defaultDuration: DurationRange;
  defaultDialogLanguage: DialogLanguage;
  defaultDialogueMode: DialogueMode;
  defaultDialoguePsychology?: DialoguePsychologyMode;
  defaultIdeaCount: number;
  updatedAt?: string;
}

export const ACTIVE_STUDIO_DURATIONS: ActiveStudioDuration[] = ['5s', '10s', '15s', '30s', '60s'];

const VALID_PLATFORMS = new Set<Platform>([
  'tiktok',
  'instagram_reels',
  'youtube_shorts',
  'multi_platform',
  'facebook_reels',
]);

const VALID_DIALOG_LANGUAGES = new Set<DialogLanguage>([
  'indonesian',
  'english',
  'javanese',
  'sundanese',
  'mixed',
  'none',
]);

const VALID_DIALOGUE_MODES = new Set<DialogueMode>(['auto', 'character_dialogue', 'narration', 'none']);

const VALID_CAMERA_MODES = new Set<CameraPerspectiveMode>([
  'auto',
  'vlog_host',
  'first_person_pov',
  'cinematic_third_person',
]);

export const DEFAULT_STUDIO_PREFERENCES: StudioPreferences = {
  defaultModelId: 'universal-neutral',
  defaultVisualStyle: 'auto_category',
  defaultCameraMode: 'auto',
  defaultPlatform: 'tiktok',
  defaultDuration: '15s',
  defaultDialogLanguage: 'indonesian',
  defaultDialogueMode: 'auto',
  defaultIdeaCount: 3,
};

export function sanitizeStudioDuration(raw?: string | null): ActiveStudioDuration {
  if (!raw) return '15s';
  if ((ACTIVE_STUDIO_DURATIONS as string[]).includes(raw)) {
    return raw as ActiveStudioDuration;
  }
  // Obsolete long durations (90s, 1-3min) map cleanly to 60s
  if (raw === '90s' || raw === '1-3min') return '60s';
  return '15s';
}

export function sanitizeStudioPreferences(
  raw?: Partial<Record<keyof StudioPreferences, unknown>> | null
): StudioPreferences {
  const src = raw && typeof raw === 'object' ? raw : {};

  const modelId =
    typeof src.defaultModelId === 'string' && src.defaultModelId.trim().length > 0
      ? src.defaultModelId.trim()
      : DEFAULT_STUDIO_PREFERENCES.defaultModelId;

  const visualStyle =
    typeof src.defaultVisualStyle === 'string' && src.defaultVisualStyle.trim().length > 0
      ? (src.defaultVisualStyle.trim() as DefaultVisualStylePref)
      : DEFAULT_STUDIO_PREFERENCES.defaultVisualStyle;

  const cameraMode =
    typeof src.defaultCameraMode === 'string' &&
    VALID_CAMERA_MODES.has(src.defaultCameraMode as CameraPerspectiveMode)
      ? (src.defaultCameraMode as CameraPerspectiveMode)
      : DEFAULT_STUDIO_PREFERENCES.defaultCameraMode;

  const platform =
    typeof src.defaultPlatform === 'string' && VALID_PLATFORMS.has(src.defaultPlatform as Platform)
      ? (src.defaultPlatform as Platform)
      : DEFAULT_STUDIO_PREFERENCES.defaultPlatform;

  const duration = sanitizeStudioDuration(
    typeof src.defaultDuration === 'string' ? src.defaultDuration : undefined
  );

  const dialogLanguage =
    typeof src.defaultDialogLanguage === 'string' &&
    VALID_DIALOG_LANGUAGES.has(src.defaultDialogLanguage as DialogLanguage)
      ? (src.defaultDialogLanguage as DialogLanguage)
      : DEFAULT_STUDIO_PREFERENCES.defaultDialogLanguage;

  const dialogueMode =
    typeof src.defaultDialogueMode === 'string' &&
    VALID_DIALOGUE_MODES.has(src.defaultDialogueMode as DialogueMode)
      ? (src.defaultDialogueMode as DialogueMode)
      : DEFAULT_STUDIO_PREFERENCES.defaultDialogueMode;

  const parsedCount = Number(src.defaultIdeaCount);
  const ideaCount =
    Number.isFinite(parsedCount) && parsedCount >= 1 && parsedCount <= 5
      ? Math.round(parsedCount)
      : DEFAULT_STUDIO_PREFERENCES.defaultIdeaCount;

  const updatedAt = typeof src.updatedAt === 'string' ? src.updatedAt : undefined;

  return {
    defaultModelId: modelId,
    defaultVisualStyle: visualStyle,
    defaultCameraMode: cameraMode,
    defaultPlatform: platform,
    defaultDuration: duration,
    defaultDialogLanguage: dialogLanguage,
    defaultDialogueMode: dialogueMode,
    defaultIdeaCount: ideaCount,
    ...(updatedAt ? { updatedAt } : {}),
  };
}

export function readLocalStudioPreferences(): StudioPreferences {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { ...DEFAULT_STUDIO_PREFERENCES };
  }
  try {
    const raw = localStorage.getItem(STUDIO_PREFS_KEY);
    if (!raw) return { ...DEFAULT_STUDIO_PREFERENCES };
    return sanitizeStudioPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STUDIO_PREFERENCES };
  }
}

/**
 * Safely merges partial updates into `fixprom_user_studio_prefs` without overwriting sibling fields.
 */
export function mergeAndSaveLocalStudioPreferences(
  partial: Partial<StudioPreferences>,
  options?: { dispatchEvent?: boolean }
): StudioPreferences {
  let existingRaw: Record<string, unknown> = {};
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(STUDIO_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') existingRaw = parsed;
      }
    } catch {
      // ignore corrupted storage
    }
  }

  const merged = sanitizeStudioPreferences({
    ...existingRaw,
    ...partial,
    updatedAt: partial.updatedAt || new Date().toISOString(),
  });

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STUDIO_PREFS_KEY, JSON.stringify({ ...existingRaw, ...merged }));
      if (options?.dispatchEvent !== false) {
        window.dispatchEvent(new CustomEvent('fixprom:studio-prefs-updated', { detail: merged }));
      }
    } catch (e) {
      console.warn('[StudioPrefs] Failed to persist studio prefs locally', e);
    }
  }

  return merged;
}

/**
 * Hydrate preferences from Supabase user_metadata.studio_prefs when logging in across devices.
 */
export function hydrateStudioPreferencesFromCloudUser(
  user?: User | null
): StudioPreferences | null {
  const cloudRaw = user?.user_metadata?.studio_prefs;
  if (!cloudRaw || typeof cloudRaw !== 'object') return null;

  const cloudPrefs = sanitizeStudioPreferences(cloudRaw);
  const hasLocal =
    typeof window !== 'undefined' &&
    typeof localStorage !== 'undefined' &&
    Boolean(localStorage.getItem(STUDIO_PREFS_KEY));

  if (!hasLocal) {
    return mergeAndSaveLocalStudioPreferences(cloudPrefs);
  }

  const localPrefs = readLocalStudioPreferences();
  const cloudTime = cloudPrefs.updatedAt ? Date.parse(cloudPrefs.updatedAt) : 0;
  const localTime = localPrefs.updatedAt ? Date.parse(localPrefs.updatedAt) : 0;

  if (cloudTime > localTime) {
    return mergeAndSaveLocalStudioPreferences(cloudPrefs);
  }
  return localPrefs;
}

/**
 * Saves studio preferences to both local storage (instant) and Supabase Auth user_metadata (cloud sync).
 */
export async function saveStudioPreferencesToCloud(
  partial: Partial<StudioPreferences>,
  uiLanguage?: 'id' | 'en'
): Promise<{ prefs: StudioPreferences; cloudSynced: boolean; error?: string }> {
  const merged = mergeAndSaveLocalStudioPreferences({
    ...partial,
    updatedAt: new Date().toISOString(),
  });

  if (!isSupabaseConfigured()) {
    return { prefs: merged, cloudSynced: false };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session?.user) {
      return { prefs: merged, cloudSynced: false };
    }
    const payload: Record<string, unknown> = { studio_prefs: merged };
    if (uiLanguage) payload.ui_language = uiLanguage;

    const { error } = await supabase.auth.updateUser({ data: payload });
    if (error) {
      return { prefs: merged, cloudSynced: false, error: error.message };
    }
    return { prefs: merged, cloudSynced: true };
  } catch (err: any) {
    return { prefs: merged, cloudSynced: false, error: err?.message || 'Cloud sync failed' };
  }
}

export interface CreditHistoryItem {
  id: string;
  timestamp: string;
  amount: number;
  balanceAfter: number;
  actionType: string;
  label: string;
  source: 'cloud' | 'local';
}

export function formatCreditActionLabel(
  actionType: string,
  description?: string | null,
  lang: 'id' | 'en' = 'id'
): string {
  if (description && description.trim().length > 3) {
    return description.trim();
  }
  const key = String(actionType || '').toLowerCase().trim();
  const mapId: Record<string, string> = {
    generate_ideas: 'Generate Ide Konten AI',
    generate_viral_ideas: 'Generate Ide Viral (MCP/API)',
    enhance_idea: 'Pertajam & Riset Ide AI',
    develop_story: 'Susun Naskah Storyboard',
    generate_storyboard: 'Susun Storyboard JSON (3 Kredit)',
    generate_storyboard_bundle: 'Storyboard + Foto Referensi & Render Visual (15 Kredit)',
    regenerate_storyboard: 'Regenerate Storyboard JSON (3 Kredit)',
    regenerate_storyboard_bundle: 'Regenerate Storyboard + Render Visual (15 Kredit)',
    regenerate_single_scene: 'Regenerate 1 Adegan Storyboard',
    storyboard_render_medium: 'Render Visual Grid Storyboard (15 Kredit)',
    vision_analyze: 'Analisis Foto Referensi AI Vision',
    fashion_3qv_medium: 'Fashion Outfit 3 Quarter View (Standar)',
    fashion_3qv_high: 'Fashion Outfit 3 Quarter View (HD)',
    packshot_medium: 'Packshot Studio Produk (Standar)',
    packshot_high: 'Packshot Studio Produk (HD)',
    packshot_qa: 'Vision QA Packshot Produk',
    nano_banana_medium: 'AI Image Tool (Standar)',
    nano_banana_high: 'AI Image Tool (HD)',
    image_to_prompt_standard: 'Image-to-Prompt (Standar)',
    image_to_prompt_cinema_pro: 'Image-to-Prompt (Cinema Pro)',
    grant: 'Penambahan / Top-Up Kredit AI',
    admin_grant: 'Alokasi Paket / Top-Up Kredit AI',
    topup: 'Top-Up Booster Kredit AI',
    subscription_activation: 'Aktivasi Paket Langganan',
  };
  const mapEn: Record<string, string> = {
    generate_ideas: 'Generate AI Content Ideas',
    generate_viral_ideas: 'Generate Viral Ideas (MCP/API)',
    enhance_idea: 'Enhance & Research AI Idea',
    develop_story: 'Develop Storyboard Script',
    generate_storyboard: 'Storyboard JSON Generation (3 Credits)',
    generate_storyboard_bundle: 'Storyboard + Reference Photo & Visual Render (15 Credits)',
    regenerate_storyboard: 'Regenerate Storyboard JSON (3 Credits)',
    regenerate_storyboard_bundle: 'Regenerate Storyboard + Visual Render (15 Credits)',
    regenerate_single_scene: 'Regenerate Single Scene',
    storyboard_render_medium: 'Render Storyboard Visual Grid (15 Credits)',
    vision_analyze: 'AI Vision Reference Analysis',
    fashion_3qv_medium: 'Fashion Outfit 3 Quarter View (Standard)',
    fashion_3qv_high: 'Fashion Outfit 3 Quarter View (HD)',
    packshot_medium: 'Product Packshot Studio (Standard)',
    packshot_high: 'Product Packshot Studio (HD)',
    packshot_qa: 'Product Packshot Vision QA',
    nano_banana_medium: 'AI Image Tool (Standard)',
    nano_banana_high: 'AI Image Tool (HD)',
    image_to_prompt_standard: 'Image-to-Prompt (Standard)',
    image_to_prompt_cinema_pro: 'Image-to-Prompt (Cinema Pro)',
    grant: 'AI Credit Grant / Top-Up',
    admin_grant: 'Plan Allocation / Credit Top-Up',
    topup: 'Credit Booster Top-Up',
    subscription_activation: 'Subscription Plan Activation',
  };
  const dict = lang === 'en' ? mapEn : mapId;
  return dict[key] || (actionType ? actionType.replace(/_/g, ' ') : lang === 'en' ? 'Credit Activity' : 'Aktivitas Kredit');
}
