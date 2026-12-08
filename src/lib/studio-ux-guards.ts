import type { ContentIdea, Project } from '@/types';

export interface StudioCategoryDraftSnapshot {
  currentCategoryId: string;
  nextCategoryId: string;
  additionalTheme: string;
  productBrandName: string;
  hasUploadedModelImage: boolean;
  hasUploadedProductImage: boolean;
  hasTransferredCoverAsset: boolean;
  selectedTimeTravelLocationId: string;
  ideas: ContentIdea[];
  isReferenceBundleEnabled?: boolean;
  language?: 'id' | 'en';
}

export interface CategorySwitchGuardEvaluation {
  isSameCategory: boolean;
  isDirty: boolean;
  shouldConfirm: boolean;
  dirtyItems: string[];
}

/**
 * Evaluates whether switching from `currentCategoryId` to `nextCategoryId` in Content Idea Studio
 * requires user confirmation ("Cancel & Reset Previous Category" vs "Continue Current Category").
 *
 * If the current category is completely empty (no typed idea/brand, no uploaded photos, no selected
 * historical/future location preset, and no generated ideas), switching is instant without a popup.
 */
export function evaluateCategorySwitchGuard(
  snapshot: StudioCategoryDraftSnapshot
): CategorySwitchGuardEvaluation {
  const isEn = snapshot.language === 'en';
  if (!snapshot.nextCategoryId || snapshot.nextCategoryId === snapshot.currentCategoryId) {
    return {
      isSameCategory: true,
      isDirty: false,
      shouldConfirm: false,
      dirtyItems: [],
    };
  }

  const dirtyItems: string[] = [];

  if (snapshot.additionalTheme.trim().length > 0) {
    dirtyItems.push(
      isEn ? 'Typed idea / topic draft' : 'Teks ide / topik yang sudah diketik'
    );
  }

  if (snapshot.productBrandName.trim().length > 0) {
    dirtyItems.push(
      isEn ? 'Product / brand name' : 'Nama produk / merek'
    );
  }

  if (snapshot.hasUploadedModelImage) {
    dirtyItems.push(
      isEn ? 'Uploaded model reference photo (IMAGE_A)' : 'Foto referensi model (IMAGE_A)'
    );
  }

  if (snapshot.hasUploadedProductImage) {
    dirtyItems.push(
      isEn ? 'Uploaded product reference photo' : 'Foto referensi produk'
    );
  }

  if (snapshot.hasTransferredCoverAsset) {
    dirtyItems.push(
      isEn ? 'Concept visual from AI Image Tools' : 'Visual konsep dari AI Image Tools'
    );
  }

  if (
    snapshot.currentCategoryId === 'time-travel' &&
    snapshot.selectedTimeTravelLocationId.trim().length > 0
  ) {
    dirtyItems.push(
      isEn
        ? 'Selected historical / future destination'
        : 'Pilihan lokasi sejarah / masa depan'
    );
  }

  if (Array.isArray(snapshot.ideas) && snapshot.ideas.length > 0) {
    dirtyItems.push(
      isEn
        ? `${snapshot.ideas.length} generated content ideas`
        : `${snapshot.ideas.length} kartu ide konten yang sudah di-generate`
    );
  }

  if (snapshot.isReferenceBundleEnabled && !snapshot.hasUploadedModelImage && !snapshot.hasUploadedProductImage) {
    dirtyItems.push(
      isEn
        ? 'Reference + Model visual mode enabled'
        : 'Mode Foto Referensi + Model aktif'
    );
  }

  const isDirty = dirtyItems.length > 0;
  return {
    isSameCategory: false,
    isDirty,
    shouldConfirm: isDirty,
    dirtyItems,
  };
}

/**
 * Checks whether the current URL query explicitly asks to inspect a saved storyboard result
 * opened from the "Proyek Saya" (My Projects) page (`/studio?view=result`).
 */
export function isExplicitProjectResultRoute(search?: string): boolean {
  return Boolean(search && search.includes('view=result'));
}

/**
 * Determines whether editing a topic input in the same category should automatically archive
 * the previously rendered storyboard result from the Studio screen (while keeping it saved in Proyek Saya).
 */
export function shouldAutoArchiveStoryboardOnTopicChange(params: {
  hasActiveStoryboardResult: boolean;
  previousValue: string;
  nextValue: string;
}): boolean {
  if (!params.hasActiveStoryboardResult) return false;
  return params.previousValue !== params.nextValue;
}

/**
 * Determines whether the bottom `<StoryboardResultPanel />` should be visible inside Content Idea Studio.
 * Hides previous storyboards unless the project belongs to the active Studio generation session
 * (or was explicitly opened from `Proyek Saya`), and matches `selectedCategoryId`.
 */
export function shouldShowStudioStoryboardResult(params: {
  currentProject: Project | null;
  selectedCategoryId: string;
  dismissedProjectId: string | null;
  activeSessionProjectId?: string | null;
}): boolean {
  const { currentProject, selectedCategoryId, dismissedProjectId, activeSessionProjectId } = params;
  if (!currentProject || !Array.isArray(currentProject.scenes) || currentProject.scenes.length === 0) {
    return false;
  }
  if (activeSessionProjectId !== undefined && currentProject.id !== activeSessionProjectId) {
    return false;
  }
  if (dismissedProjectId && currentProject.id === dismissedProjectId) {
    return false;
  }
  if (currentProject.categoryId && currentProject.categoryId !== selectedCategoryId) {
    return false;
  }
  return true;
}

/**
 * Determines whether the top header `Proyek: <Name>` pill should be shown on the current route.
 * Only shown on storyboard-centric routes (`/studio`, `/projects`, `/byok`) when an actual project exists
 * and matches the active context, avoiding confusion on standalone menus like AI Image Tools or Settings.
 */
export function shouldShowHeaderProjectBadge(params: {
  pathname: string;
  currentProject: Project | null;
}): boolean {
  const { pathname, currentProject } = params;
  if (!currentProject) return false;

  const cleanPath = (pathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  const relevantRoutes = new Set(['/studio', '/projects', '/byok']);
  if (!relevantRoutes.has(cleanPath)) {
    return false;
  }

  // On /studio, only display the active project badge if it actually has storyboard scenes or custom user work
  if (cleanPath === '/studio') {
    const hasScenes = Array.isArray(currentProject.scenes) && currentProject.scenes.length > 0;
    const hasSelectedIdea = Boolean(currentProject.selectedIdea);
    return hasScenes || hasSelectedIdea;
  }

  return true;
}

/**
 * Resolves the unified storyboard credit mode across ALL 31 categories based on the optional
 * "Upload Foto Referensi + Model" toggle:
 *  - Toggle ON (Creator Pro / Studio Business): 15 Credits (Reference + Model Lock + Simultaneous Storyboard Image Render)
 *  - Toggle OFF: 3 Credits across ALL categories (Fast Storyboard JSON Prompt only)
 */
export function resolveStoryboardCreditMode(params: {
  isReferenceBundleEnabled: boolean;
  isPaid: boolean;
}): {
  activeBundleMode: boolean;
  storyboardAction: 'generate_storyboard_bundle' | 'generate_storyboard';
  creditCost: 15 | 3;
  bundleImageRender: boolean;
} {
  const activeBundleMode = Boolean(params.isPaid && params.isReferenceBundleEnabled);
  return {
    activeBundleMode,
    storyboardAction: activeBundleMode ? 'generate_storyboard_bundle' : 'generate_storyboard',
    creditCost: activeBundleMode ? 15 : 3,
    bundleImageRender: activeBundleMode,
  };
}

const PUBLIC_OR_AUTH_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/auth/confirm',
  '/demo',
  '/fitur',
  '/kategori',
  '/harga',
]);

/**
 * Resolves the post-login destination route, guaranteeing `/studio` (Content Idea Studio)
 * whenever no protected studio sub-route was originally requested.
 */
export function resolvePostLoginDestination(fromPathname?: string | null): string {
  const clean = (fromPathname || '').trim().split('?')[0].replace(/\/+$/, '') || '/';
  if (!clean.startsWith('/') || PUBLIC_OR_AUTH_PATHS.has(clean)) {
    return '/studio';
  }
  return clean;
}

/**
 * Determines whether an authenticated user opening `/` (`LandingPage`) should be redirected
 * automatically to `/studio`, while still allowing explicit logo clicks (`/?home=1`).
 */
export function shouldRedirectAuthenticatedLanding(params: {
  isAuthenticated: boolean;
  initialized: boolean;
  search?: string;
  scrollToSection?: string;
  allowLandingState?: boolean;
}): boolean {
  if (!params.initialized || !params.isAuthenticated) return false;
  if (params.scrollToSection) return false;
  if (params.allowLandingState) return false;
  const qs = params.search || '';
  if (qs.includes('home=1')) return false;
  return true;
}

/**
 * Determines the initial view step inside `Content Idea Studio`:
 *  - `'configure_params'` when deep-linked from Trend Radar (`routeState.categoryId`) or Proyek Saya (`?view=result`)
 *  - `'select_category'` by default so the user picks one of 31 categories and immediately enters Parameter Configuration
 */
export function resolveInitialStudioStep(params: {
  hasRouteCategoryId: boolean;
  search?: string;
}): 'select_category' | 'configure_params' {
  const qs = params.search || '';
  if (params.hasRouteCategoryId || qs.includes('view=result') || qs.includes('step=params')) {
    return 'configure_params';
  }
  return 'select_category';
}


