import { create } from 'zustand';
import type {
  Project,
  ContentIdea,
  CharacterBible,
  WorldBible,
  Scene,
  QCResult,
  ContextProfilePreset,
  ContextProfile,
} from '@/types';
import { resolveContextProfile } from '@/context-engine';
import { syncProjectToSupabase, deleteProjectFromSupabase } from '@/lib/supabase';
import { useSubscriptionStore } from './subscription-store';
import { useAdminStore } from './admin-store';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;

  // Actions
  createProject: (
    name: string,
    categoryId: string,
    preset?: ContextProfilePreset,
    overrides?: Partial<ContextProfile>
  ) => Project;
  setCurrentProject: (project: Project | null) => void;
  archiveCurrentProjectToHistory: () => void;
  updateCurrentProject: (updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  setSelectedIdea: (idea: ContentIdea) => void;
  addCharacter: (character: Omit<CharacterBible, 'id' | 'projectId'>) => void;
  updateCharacter: (id: string, updates: Partial<CharacterBible>) => void;
  removeCharacter: (id: string) => void;
  updateWorldBible: (updates: Partial<WorldBible>) => void;
  setScenes: (scenes: Scene[]) => void;
  updateScene: (sceneNumber: number, updates: Partial<Scene>) => void;
  setQCResult: (result: QCResult) => void;
  setTargetModel: (modelId: string) => void;
  resetProjectsOnSignOut: () => void;
}

export const FREE_MAX_PROJECTS = 1;
export const PRO_MAX_PROJECTS = 5;
export const STUDIO_MAX_PROJECTS = 15;
export const MAX_HISTORY_PER_CATEGORY = 5;
export const MAX_TOTAL_PROJECTS = STUDIO_MAX_PROJECTS;

export function resolveProjectSaveLimit(tier?: string | null, isAdmin = false): number {
  if (isAdmin) return Infinity;
  if (tier === 'studio') return STUDIO_MAX_PROJECTS;
  if (tier === 'pro') return PRO_MAX_PROJECTS;
  return FREE_MAX_PROJECTS;
}

export function getCurrentProjectSaveLimit(): number {
  try {
    const isAdmin = Boolean(useAdminStore.getState?.()?.isAuthenticated);
    const tier = useSubscriptionStore.getState?.()?.subscription?.tier;
    return resolveProjectSaveLimit(tier, isAdmin);
  } catch {
    return FREE_MAX_PROJECTS;
  }
}

const STORAGE_KEY = 'temporaforge_projects_v1';

/**
 * Strips all Base64 / heavy image fields from a Project when moving into History or syncing to DB,
 * keeping 100% of project summary (`storyboardPlanSummary`), `selectedIdea` text, `scenes[]`,
 * `CODE BLOCK 1` (`masterStoryboardImagePrompt`), and `CODE BLOCK 2` (`masterStoryboardVideoPrompt`).
 */
export function stripProjectImagesForHistory(proj: Project): Project {
  const strippedCompletedEpisodes =
    proj.completedEpisodes && typeof proj.completedEpisodes === 'object'
      ? Object.fromEntries(
          Object.entries(proj.completedEpisodes).map(([epKey, snap]) => [
            epKey,
            snap
              ? {
                  ...snap,
                  storyboardRenderedImage: undefined,
                  characters: Array.isArray(snap.characters)
                    ? snap.characters.map((c) =>
                        c.photoReference ? { ...c, photoReference: undefined } : c
                      )
                    : snap.characters,
                }
              : snap,
          ])
        )
      : proj.completedEpisodes;

  return {
    ...proj,
    modelReferenceImage: undefined,
    coStarReferenceImage: undefined,
    productReferenceImage: undefined,
    storyboardRenderedImage: undefined,
    productReferenceImages: undefined,
    pendingAutoStoryboardRender: false,
    pendingStoryboardBundleToken: undefined,
    completedEpisodes: strippedCompletedEpisodes,
    characters: Array.isArray(proj.characters)
      ? proj.characters.map((c) =>
          c.photoReference ? { ...c, photoReference: undefined } : c
        )
      : proj.characters,
    selectedIdea: proj.selectedIdea
      ? {
          ...proj.selectedIdea,
          dramaCast: proj.selectedIdea.dramaCast?.map(({name,role,relationship})=>({name,role,relationship})),
          modelReferenceImage: undefined,
          coStarReferenceImage: undefined,
          productReferenceImage: undefined,
          productReferenceImages: undefined,
        }
      : proj.selectedIdea,
  };
}

/**
 * Enforces:
 *  1. Images are retained ONLY on `activeProjectId` (all other history items are 100% image-free).
 *  2. Total saved projects capped by active plan limit (`free: 1`, `pro: 5`, `studio: 15`, `admin: Infinity`),
 *     evicting oldest projects automatically when full.
 */
export function pruneAndSanitizeProjectHistory(
  projects: Project[],
  activeProjectId: string | null,
  maxTotal: number = getCurrentProjectSaveLimit()
): { kept: Project[]; evictedIds: string[] } {
  const sorted = [...projects].sort((a, b) => {
    if (a.id === activeProjectId) return -1;
    if (b.id === activeProjectId) return 1;
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });

  const kept: Project[] = [];
  const evictedIds: string[] = [];

  for (const rawProj of sorted) {
    const isActive = rawProj.id === activeProjectId;

    if (!isActive && Number.isFinite(maxTotal) && kept.length >= maxTotal) {
      evictedIds.push(rawProj.id);
      continue;
    }

    kept.push(isActive ? rawProj : stripProjectImagesForHistory(rawProj));
  }

  return { kept, evictedIds };
}

function hasWorkingLocalStorage(): boolean {
  return (
    typeof localStorage !== 'undefined' &&
    localStorage !== null &&
    typeof localStorage.getItem === 'function' &&
    typeof localStorage.setItem === 'function'
  );
}

function loadProjectsFromStorage(): Project[] {
  if (!hasWorkingLocalStorage()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const activeId = parsed[0]?.id ?? null;
    return pruneAndSanitizeProjectHistory(parsed, activeId).kept;
  } catch (e) {
    console.error('Failed to parse projects from storage', e);
    return [];
  }
}

function persistProjects(projects: Project[], activeProjectId: string | null) {
  const { kept, evictedIds } = pruneAndSanitizeProjectHistory(projects, activeProjectId);
  for (const id of evictedIds) {
    void deleteProjectFromSupabase(id);
  }
  if (!hasWorkingLocalStorage()) return kept;
  try {
    // Store history lightweight in localStorage; if active project carries a large PNG that exceeds quota,
    // fall back to stripping data URLs in localStorage while keeping the active PNG live in memory state.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  } catch {
    try {
      const allStripped = kept.map((p) => stripProjectImagesForHistory(p));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allStripped));
    } catch (innerErr) {
      console.error('Failed to save projects to storage', innerErr);
    }
  }
  return kept;
}

const initialProjects = loadProjectsFromStorage();

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: initialProjects,
  currentProject: initialProjects.length > 0 ? initialProjects[0] : null,
  isLoading: false,

  createProject: (name, categoryId, preset = 'indonesia_natural', overrides) => {
    const resolvedProfile = resolveContextProfile(preset, overrides);
    const newId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newProject: Project = {
      id: newId,
      userId: 'user_local_owner',
      name: name.trim() || 'Untitled Content Project',
      categoryId,
      contextProfile: resolvedProfile,
      characters: [],
      scenes: [],
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const rawList = [newProject, ...get().projects];
    const keptProjects = persistProjects(rawList, newProject.id);

    // Sync lightweight metadata/summary to Supabase in background (zero heavy image bloat)
    void syncProjectToSupabase(stripProjectImagesForHistory(newProject));

    set({
      projects: keptProjects,
      currentProject: newProject,
    });

    return newProject;
  },

  setCurrentProject: (project) => {
    if (!project) {
      const keptProjects = persistProjects(get().projects, null);
      set({ projects: keptProjects, currentProject: null });
      return;
    }
    // Moving away from a previous active project strips its cached Base64 image so History stays 100% image-free
    const nextActiveId = project.id;
    const rawList = get().projects.some((p) => p.id === nextActiveId)
      ? get().projects
      : [project, ...get().projects];
    const keptProjects = persistProjects(rawList, nextActiveId);
    const syncedTarget = keptProjects.find((p) => p.id === nextActiveId) || project;
    set({
      projects: keptProjects,
      currentProject: syncedTarget,
    });
  },

  archiveCurrentProjectToHistory: () => {
    const keptProjects = persistProjects(get().projects, null);
    set({
      projects: keptProjects,
      currentProject: null,
    });
  },

  updateCurrentProject: (updates) => {
    const current = get().currentProject;
    if (!current) return;

    const updated: Project = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const rawList = get().projects.some((p) => p.id === updated.id)
      ? get().projects.map((p) => (p.id === updated.id ? updated : p))
      : [updated, ...get().projects];
    const keptProjects = persistProjects(rawList, updated.id);

    // Sync summary/JSON without heavy Base64 images to Supabase in background
    void syncProjectToSupabase(stripProjectImagesForHistory(updated));

    set({
      currentProject: updated,
      projects: keptProjects,
    });
  },

  deleteProject: (id) => {
    const remaining = get().projects.filter((p) => p.id !== id);
    const current = get().currentProject;
    const nextCurrent = current?.id === id ? (remaining[0] ?? null) : current;
    const keptProjects = persistProjects(remaining, nextCurrent?.id ?? null);

    // Delete from Supabase in background
    void deleteProjectFromSupabase(id);

    set({
      projects: keptProjects,
      currentProject: nextCurrent,
    });
  },

  setSelectedIdea: (idea) => {
    const current = get().currentProject;
    if (!current) return;

    get().updateCurrentProject({
      selectedIdea: idea,
      categoryId: idea.categoryId,
    });
  },

  addCharacter: (charData) => {
    const current = get().currentProject;
    if (!current) return;

    const newChar: CharacterBible = {
      ...charData,
      id: `char_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      projectId: current.id,
    };

    get().updateCurrentProject({
      characters: [...current.characters, newChar],
    });
  },

  updateCharacter: (id, updates) => {
    const current = get().currentProject;
    if (!current) return;

    const nextChars = current.characters.map((c) => (c.id === id ? { ...c, ...updates } : c));
    get().updateCurrentProject({ characters: nextChars });
  },

  removeCharacter: (id) => {
    const current = get().currentProject;
    if (!current) return;

    const nextChars = current.characters.filter((c) => c.id !== id);
    get().updateCurrentProject({ characters: nextChars });
  },

  updateWorldBible: (updates) => {
    const current = get().currentProject;
    if (!current) return;

    const baseWorld = current.worldBible || {
      id: `wb_${Date.now()}`,
      projectId: current.id,
      name: `${current.name} World`,
      environmentType: current.contextProfile.environment,
      description: 'Dunia cerita yang dibangun dengan konsistensi visual.',
      timeOfDay: 'Siang hari natural',
      weather: 'Cerah berawan',
      props: [],
      rules: ['Patuhi konsistensi pencahayaan', 'Patuhi batasan teknologi era'],
      moodAndTone: 'Cinematic, engaging, authentic',
      colorPalette: ['#1A1A24', '#F59E0B', '#10B981'],
    };

    get().updateCurrentProject({
      worldBible: { ...baseWorld, ...updates },
    });
  },

  setScenes: (scenes) => {
    get().updateCurrentProject({ scenes });
  },

  updateScene: (sceneNumber, updates) => {
    const current = get().currentProject;
    if (!current) return;

    const nextScenes = current.scenes.map((s) =>
      s.sceneNumber === sceneNumber ? { ...s, ...updates } : s
    );

    get().updateCurrentProject({ scenes: nextScenes });
  },

  setQCResult: (result) => {
    get().updateCurrentProject({ qcResult: result });
  },

  setTargetModel: (modelId) => {
    get().updateCurrentProject({ targetModel: modelId });
  },

  resetProjectsOnSignOut: () => {
    if (hasWorkingLocalStorage()) {
      for (const key of [
        STORAGE_KEY,
        'fixprom_recent_visual_decodes_v2',
        'fixprom_recent_ideas_v1',
        'fixprom_packshot_style_profiles_v1',
      ]) {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore storage restrictions
        }
      }
    }
    set({
      projects: [],
      currentProject: null,
      isLoading: false,
    });
  },
}));

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('fixprom:auth-signout', () => {
    useProjectStore.getState().resetProjectsOnSignOut();
  });
}
