import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CONTENT_CATEGORIES, CONTEXT_PRESETS } from '@/context-engine';
import {
  evaluateCategorySwitchGuard,
  shouldShowStudioStoryboardResult,
  isExplicitProjectResultRoute,
  shouldAutoArchiveStoryboardOnTopicChange,
  shouldShowHeaderProjectBadge,
  resolveStoryboardCreditMode,
  resolvePostLoginDestination,
  shouldRedirectAuthenticatedLanding,
  resolveInitialStudioStep,
} from '@/lib/studio-ux-guards';
import { useProjectStore } from '@/stores/project-store';
import { getCategoryMediaRule } from '@/lib/flowstoryboard/category-media-rules.mjs';
import { calculateActionCredits } from '@/stores/subscription-store';
import { useNavigationGuardStore } from '@/stores/navigation-guard-store';
import type { ContentIdea, Project } from '@/types';

function createMockProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'proj_test_1',
    userId: 'user_test_1',
    name: 'Ekspedisi Majapahit 1350',
    categoryId: 'time-travel',
    status: 'completed',
    targetModel: 'universal-neutral',
    contextProfile: CONTEXT_PRESETS.indonesia_natural,
    characters: [],
    scenes: [
      {
        sceneNumber: 1,
        durationSeconds: 1.5,
        summary: 'Adegan pembuka di pasar kuno.',
        shotType: 'Medium Shot',
        cameraAngle: 'Eye Level',
        cameraMovement: 'Handheld walk',
        lighting: 'Golden hour',
        action: 'Host menyapa kamera',
        dialogue: 'Halo semuanya!',
        sfx: 'Suara pasar',
      } as any,
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Studio UX & Cross-Menu Navigation Guards', () => {
  beforeEach(() => {
    useNavigationGuardStore.setState({
      activeTasks: {},
      unsavedSettings: { isDirty: false },
      pendingNavigation: null,
    });
  });

  describe('evaluateCategorySwitchGuard', () => {
    it('allows instant category switch without modal when current category has zero inputs', () => {
      const result = evaluateCategorySwitchGuard({
        currentCategoryId: 'time-travel',
        nextCategoryId: 'educational-facts',
        additionalTheme: '   ',
        productBrandName: '',
        hasUploadedModelImage: false,
        hasUploadedProductImage: false,
        hasTransferredCoverAsset: false,
        selectedTimeTravelLocationId: '',
        ideas: [],
      });

      expect(result.isSameCategory).toBe(false);
      expect(result.isDirty).toBe(false);
      expect(result.shouldConfirm).toBe(false);
      expect(result.dirtyItems).toEqual([]);
    });

    it('ignores clicks on the already selected category', () => {
      const result = evaluateCategorySwitchGuard({
        currentCategoryId: 'time-travel',
        nextCategoryId: 'time-travel',
        additionalTheme: 'Vlog ke Majapahit',
        productBrandName: '',
        hasUploadedModelImage: true,
        hasUploadedProductImage: false,
        hasTransferredCoverAsset: false,
        selectedTimeTravelLocationId: 'majapahit_trowulan_1350',
        ideas: [],
      });

      expect(result.isSameCategory).toBe(true);
      expect(result.shouldConfirm).toBe(false);
    });

    it('requires confirmation and lists exact dirty items when switching away from a populated category', () => {
      const mockIdeas = [{ id: 'idea_1', title: 'Ide 1' } as ContentIdea];
      const result = evaluateCategorySwitchGuard({
        currentCategoryId: 'time-travel',
        nextCategoryId: 'product-story',
        additionalTheme: 'Menjelajahi Pelabuhan Sunda Kelapa',
        productBrandName: '',
        hasUploadedModelImage: true,
        hasUploadedProductImage: false,
        hasTransferredCoverAsset: false,
        selectedTimeTravelLocationId: 'sunda_kelapa_1527',
        ideas: mockIdeas,
        language: 'id',
      });

      expect(result.shouldConfirm).toBe(true);
      expect(result.dirtyItems).toHaveLength(4);
      expect(result.dirtyItems).toContain('Teks ide / topik yang sudah diketik');
      expect(result.dirtyItems).toContain('Foto referensi model (IMAGE_A)');
      expect(result.dirtyItems).toContain('Pilihan lokasi sejarah / masa depan');
      expect(result.dirtyItems).toContain('1 kartu ide konten yang sudah di-generate');
    });

    it('does not treat stale selectedTimeTravelLocationId as dirty when current category is not time-travel', () => {
      const result = evaluateCategorySwitchGuard({
        currentCategoryId: 'educational-facts',
        nextCategoryId: 'mystery-horror',
        additionalTheme: '',
        productBrandName: '',
        hasUploadedModelImage: false,
        hasUploadedProductImage: false,
        hasTransferredCoverAsset: false,
        selectedTimeTravelLocationId: 'sunda_kelapa_1527',
        ideas: [],
      });

      expect(result.shouldConfirm).toBe(false);
      expect(result.dirtyItems).toEqual([]);
    });
  });

  describe('shouldShowStudioStoryboardResult', () => {
    it('shows storyboard result panel when active project has scenes and matches selected category', () => {
      const proj = createMockProject({ id: 'p1', categoryId: 'time-travel' });
      expect(
        shouldShowStudioStoryboardResult({
          currentProject: proj,
          selectedCategoryId: 'time-travel',
          dismissedProjectId: null,
        })
      ).toBe(true);
    });

    it('hides storyboard result panel when user switches to a different category', () => {
      const proj = createMockProject({ id: 'p1', categoryId: 'time-travel' });
      expect(
        shouldShowStudioStoryboardResult({
          currentProject: proj,
          selectedCategoryId: 'affiliate-marketing',
          dismissedProjectId: null,
        })
      ).toBe(false);
    });

    it('hides storyboard result panel when project was explicitly dismissed via category reset', () => {
      const proj = createMockProject({ id: 'p1', categoryId: 'time-travel' });
      expect(
        shouldShowStudioStoryboardResult({
          currentProject: proj,
          selectedCategoryId: 'time-travel',
          dismissedProjectId: 'p1',
        })
      ).toBe(false);
    });
  });

  describe('shouldShowHeaderProjectBadge', () => {
    it('shows project badge only on storyboard-relevant routes (/studio, /projects, /byok) and hides on unrelated menus', () => {
      const proj = createMockProject();

      expect(shouldShowHeaderProjectBadge({ pathname: '/studio', currentProject: proj })).toBe(true);
      expect(shouldShowHeaderProjectBadge({ pathname: '/projects', currentProject: proj })).toBe(true);
      expect(shouldShowHeaderProjectBadge({ pathname: '/byok', currentProject: proj })).toBe(true);

      // Must be hidden on standalone menus so users are never confused
      expect(shouldShowHeaderProjectBadge({ pathname: '/tools', currentProject: proj })).toBe(false);
      expect(
        shouldShowHeaderProjectBadge({ pathname: '/tools/image-to-prompt', currentProject: proj })
      ).toBe(false);
      expect(shouldShowHeaderProjectBadge({ pathname: '/trends', currentProject: proj })).toBe(false);
      expect(shouldShowHeaderProjectBadge({ pathname: '/settings', currentProject: proj })).toBe(false);
      expect(shouldShowHeaderProjectBadge({ pathname: '/pricing', currentProject: proj })).toBe(false);
      expect(shouldShowHeaderProjectBadge({ pathname: '/studio', currentProject: null })).toBe(false);
    });
  });

  describe('useNavigationGuardStore', () => {
    it('blocks navigation when an AI render task is active and allows stay vs leave anyway', () => {
      const store = useNavigationGuardStore.getState();
      store.registerActiveTask({
        id: 'storyboard-render',
        labelId: 'Sedang merender storyboard...',
        labelEn: 'Rendering storyboard...',
      });

      const onProceed = vi.fn();
      const allowed = useNavigationGuardStore.getState().attemptNavigation({
        targetPath: '/tools',
        currentPath: '/studio',
        onProceed,
      });

      expect(allowed).toBe(false);
      expect(onProceed).not.toHaveBeenCalled();
      expect(useNavigationGuardStore.getState().pendingNavigation?.reason).toBe('active_render');

      // User clicks "Stay & Wait"
      useNavigationGuardStore.getState().cancelPendingNavigation();
      expect(useNavigationGuardStore.getState().pendingNavigation).toBeNull();
      expect(onProceed).not.toHaveBeenCalled();

      // User triggers again and confirms "Leave Anyway"
      useNavigationGuardStore.getState().attemptNavigation({
        targetPath: '/tools',
        currentPath: '/studio',
        onProceed,
      });
      useNavigationGuardStore.getState().confirmLeaveAnyway();
      expect(onProceed).toHaveBeenCalledTimes(1);
      expect(Object.keys(useNavigationGuardStore.getState().activeTasks)).toHaveLength(0);
    });

    it('blocks navigation when Settings has unsaved changes and supports Save & Switch vs Discard & Leave', () => {
      const onSave = vi.fn();
      const onDiscard = vi.fn();
      const onProceed = vi.fn();

      useNavigationGuardStore.getState().setUnsavedSettingsGuard({
        isDirty: true,
        onSave,
        onDiscard,
      });

      const allowed = useNavigationGuardStore.getState().attemptNavigation({
        targetPath: '/studio',
        currentPath: '/settings',
        onProceed,
      });

      expect(allowed).toBe(false);
      expect(useNavigationGuardStore.getState().pendingNavigation?.reason).toBe('unsaved_settings');

      // Test Save & Switch
      useNavigationGuardStore.getState().confirmSaveAndLeave();
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onDiscard).not.toHaveBeenCalled();
      expect(onProceed).toHaveBeenCalledTimes(1);
      expect(useNavigationGuardStore.getState().unsavedSettings.isDirty).toBe(false);
    });
  });

  describe('resolveStoryboardCreditMode & 24-Category Reference+Model Toggle', () => {
    it('charges 3 credits across all 24 categories when Reference+Model toggle is OFF and 15 credits when ON', () => {
      expect(CONTENT_CATEGORIES.length).toBe(24);

      for (const cat of CONTENT_CATEGORIES) {
        const rule = getCategoryMediaRule(cat.id);
        expect(rule.supportsUpload).toBe(true);
        expect(rule.supportsProductUpload).toBe(true);
        expect(rule.supportsModelUpload).toBe(true);
        expect(rule.productSlotLabel.length).toBeGreaterThan(5);
        expect(rule.modelSlotLabel.length).toBeGreaterThan(5);

        // Toggle OFF -> 3 Credits for both Free Trial and Paid users across every category
        const offFree = resolveStoryboardCreditMode({ isReferenceBundleEnabled: false, isPaid: false });
        const offPaid = resolveStoryboardCreditMode({ isReferenceBundleEnabled: false, isPaid: true });
        expect(offFree.creditCost).toBe(3);
        expect(offPaid.creditCost).toBe(3);
        expect(offPaid.bundleImageRender).toBe(false);
        expect(calculateActionCredits(offPaid.storyboardAction, 80, { hasVisionImages: false }).totalCost).toBe(3);

        // Toggle ON (Paid or active 24h Trial with visual bundle access) -> 15 Credits across every category
        const onPaid = resolveStoryboardCreditMode({ isReferenceBundleEnabled: true, isPaid: true });
        expect(onPaid.creditCost).toBe(15);
        expect(onPaid.bundleImageRender).toBe(true);
        expect(calculateActionCredits(onPaid.storyboardAction, 80, { hasVisionImages: true }).totalCost).toBe(15);

        const onActiveTrial = resolveStoryboardCreditMode({
          isReferenceBundleEnabled: true,
          isPaid: false,
          canAccessVisualBundle: true,
        });
        expect(onActiveTrial.creditCost).toBe(15);
        expect(onActiveTrial.bundleImageRender).toBe(true);
      }
    });
  });

  describe('Post-Login Redirect & 2-Step Category-to-Parameter Studio Flow', () => {
    it('routes all generic/public login origins directly to /studio while preserving deep-linked studio routes', () => {
      expect(resolvePostLoginDestination(undefined)).toBe('/studio');
      expect(resolvePostLoginDestination('')).toBe('/studio');
      expect(resolvePostLoginDestination('/')).toBe('/studio');
      expect(resolvePostLoginDestination('/login')).toBe('/studio');
      expect(resolvePostLoginDestination('/signup')).toBe('/studio');
      expect(resolvePostLoginDestination('/auth/confirm')).toBe('/studio');
      expect(resolvePostLoginDestination('/harga')).toBe('/studio');

      expect(resolvePostLoginDestination('/tools')).toBe('/tools');
      expect(resolvePostLoginDestination('/projects')).toBe('/projects');
      expect(resolvePostLoginDestination('/settings')).toBe('/settings');
    });

    it('auto-redirects authenticated users from / to /studio while allowing explicit logo clicks (/?home=1)', () => {
      expect(
        shouldRedirectAuthenticatedLanding({
          isAuthenticated: true,
          initialized: true,
          search: '',
        })
      ).toBe(true);

      expect(
        shouldRedirectAuthenticatedLanding({
          isAuthenticated: true,
          initialized: true,
          search: '?home=1',
        })
      ).toBe(false);

      expect(
        shouldRedirectAuthenticatedLanding({
          isAuthenticated: false,
          initialized: true,
          search: '',
        })
      ).toBe(false);
    });

    it('starts Studio on category gallery by default and jumps straight to configure_params on deep links', () => {
      expect(resolveInitialStudioStep({ hasRouteCategoryId: false, search: '' })).toBe('select_category');
      expect(resolveInitialStudioStep({ hasRouteCategoryId: true, search: '' })).toBe('configure_params');
      expect(resolveInitialStudioStep({ hasRouteCategoryId: false, search: '?view=result' })).toBe(
        'configure_params'
      );
    });
  });

  describe('Same-Category New Description Auto-Clear & Proyek Saya Archive', () => {
    it('only hydrates existing project results when explicitly opened from Proyek Saya (?view=result)', () => {
      expect(isExplicitProjectResultRoute('')).toBe(false);
      expect(isExplicitProjectResultRoute('?step=params')).toBe(false);
      expect(isExplicitProjectResultRoute('?view=result')).toBe(true);

      const proj = createMockProject({ id: 'proj_same_cat', categoryId: 'time-travel' });

      // Fresh /studio entry or after reset (activeSessionProjectId = null) must NOT leak old Code Block 1 & 2
      expect(
        shouldShowStudioStoryboardResult({
          currentProject: proj,
          selectedCategoryId: 'time-travel',
          dismissedProjectId: null,
          activeSessionProjectId: null,
        })
      ).toBe(false);

      // Active generation session or explicit ?view=result from Proyek Saya shows the result panel
      expect(
        shouldShowStudioStoryboardResult({
          currentProject: proj,
          selectedCategoryId: 'time-travel',
          dismissedProjectId: null,
          activeSessionProjectId: 'proj_same_cat',
        })
      ).toBe(true);
    });

    it('auto-archives completed storyboard when user types a new description in the same category, without clearing while composing', () => {
      // Composing before storyboard exists -> do NOT clear other fields
      expect(
        shouldAutoArchiveStoryboardOnTopicChange({
          hasActiveStoryboardResult: false,
          previousValue: 'Majapahit',
          nextValue: 'Majapahit 1350',
        })
      ).toBe(false);

      // Completed storyboard exists on screen & user modifies description -> clear old Code Block 1 & 2 immediately
      expect(
        shouldAutoArchiveStoryboardOnTopicChange({
          hasActiveStoryboardResult: true,
          previousValue: 'Pasar Majapahit 1350',
          nextValue: 'Pelabuhan Sunda Kelapa 1527',
        })
      ).toBe(true);
    });

    it('archiveCurrentProjectToHistory clears active Studio currentProject while keeping Code Block 1 & 2 saved in Proyek Saya', () => {
      useProjectStore.setState({ projects: [], currentProject: null });
      const created = useProjectStore
        .getState()
        .createProject('Pasar Majapahit 1350', 'time-travel', 'indonesia_natural');
      useProjectStore.getState().updateCurrentProject({
        status: 'completed',
        scenes: createMockProject().scenes,
        masterStoryboardImagePrompt: { task: 'code_block_1_image_json' } as any,
        masterStoryboardVideoPrompt: { task: 'code_block_2_video_json' } as any,
      });

      expect(useProjectStore.getState().currentProject?.id).toBe(created.id);

      // User starts a new description in the same category -> archives active Studio project
      useProjectStore.getState().archiveCurrentProjectToHistory();

      expect(useProjectStore.getState().currentProject).toBeNull();
      const savedInProjects = useProjectStore.getState().projects.find((p) => p.id === created.id);
      expect(savedInProjects).toBeDefined();
      expect((savedInProjects?.masterStoryboardImagePrompt as any)?.task).toBe('code_block_1_image_json');
      expect((savedInProjects?.masterStoryboardVideoPrompt as any)?.task).toBe('code_block_2_video_json');
      expect(savedInProjects?.scenes).toHaveLength(1);
    });
  });

  describe('Category-Matched Placeholders, Clean Processing Popup & Clean Post-Storyboard View', () => {
    it('defines dedicated bilingual placeholders for all 24 categories including kids-animation without mismatched group examples', async () => {
      const { CONTENT_CATEGORIES } = await import('@/context-engine');
      const { CATEGORY_IDEA_PLACEHOLDERS, getCategoryIdeaPlaceholder } = await import('@/lib/studio-ux-guards');

      expect(CONTENT_CATEGORIES.length).toBe(24);
      for (const cat of CONTENT_CATEGORIES) {
        expect(CATEGORY_IDEA_PLACEHOLDERS[cat.id]).toBeDefined();
        expect(CATEGORY_IDEA_PLACEHOLDERS[cat.id].id.length).toBeGreaterThan(20);
        expect(CATEGORY_IDEA_PLACEHOLDERS[cat.id].en.length).toBeGreaterThan(20);

        const idPlaceholder = getCategoryIdeaPlaceholder(cat.id, cat.group, 'manual_input', 'id');
        const enPlaceholder = getCategoryIdeaPlaceholder(cat.id, cat.groupEn || cat.group, 'ai_generate', 'en');
        expect(idPlaceholder).toContain('Tulis ide cerita atau urutan adegan versi Anda sendiri.');
        expect(idPlaceholder).toContain(CATEGORY_IDEA_PLACEHOLDERS[cat.id].id);
        expect(enPlaceholder).toBe(CATEGORY_IDEA_PLACEHOLDERS[cat.id].en);
      }

      const kidsPlaceholder = getCategoryIdeaPlaceholder('kids-animation', 'Visual & AI Creativity', 'manual_input', 'id');
      expect(kidsPlaceholder.toLowerCase()).toContain('animasi');
      expect(kidsPlaceholder).not.toContain('pasar tradisional');
    });

    it('uses a centered processing infographic overlay and clears old ideas after storyboard creation', async () => {
      const fs = await import('fs');
      const path = await import('path');
      const studioSrc = fs.readFileSync(
        path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
        'utf-8'
      );
      const overlaySrc = fs.readFileSync(
        path.resolve(process.cwd(), 'src/components/studio/StudioProcessingOverlay.tsx'),
        'utf-8'
      );

      expect(studioSrc).not.toContain('ScoreInfographicCard');
      expect(studioSrc).not.toContain('GenerationProgressInfographic');
      expect(studioSrc).not.toContain('progressInfographicRef');
      expect(studioSrc).toContain('<StudioProcessingOverlay');
      expect(overlaySrc).toContain('role="dialog"');
      expect(overlaySrc).toContain('aria-live="polite"');
      expect(studioSrc).toContain('{!showStoryboardResultPanel && ideas.length > 0 && (');

      const clearMatches = studioSrc.match(/setIdeas\(\[\]\);/g) || [];
      expect(clearMatches.length).toBeGreaterThanOrEqual(2);
    });
  });
});
