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
import { canArchiveStoryboards, fetchProjectsFromSupabase, readStoryboard, syncProjectToSupabase, deleteProjectFromSupabase } from '@/lib/supabase';
import { useSubscriptionStore } from './subscription-store';
import { useAdminStore } from './admin-store';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;

  ownerId: string | null;
  archiveEnabled: boolean | null;
  historyError: boolean;
  failedSaves: string[];
  bindOwner: (id: string) => Promise<void>;
  refreshHistory: () => Promise<void>;
  openSavedProject: (project: Project) => Promise<boolean>;
  retrySave: (id: string) => void;
  completeRegeneration: (source: Project, changes: Partial<Project>) => string;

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
    const { ownerId, archiveEnabled } = useProjectStore.getState();
    const isAdmin = ownerId ? archiveEnabled !== false : Boolean(useAdminStore.getState?.()?.isAuthenticated);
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
    return parsed;
  } catch (e) {
    console.error('Failed to parse projects from storage', e);
    return [];
  }
}

function persistProjects(projects: Project[], activeProjectId: string | null) {
  const { kept } = pruneAndSanitizeProjectHistory(projects, activeProjectId);
  // Cache eviction must never delete cloud history during account or plan hydration.
  const cache = kept.slice(0, STUDIO_MAX_PROJECTS);
  if (!hasWorkingLocalStorage()) return kept;
  try {
    // Store history lightweight in localStorage; if active project carries a large PNG that exceeds quota,
    // fall back to stripping data URLs in localStorage while keeping the active PNG live in memory state.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    try {
      const allStripped = cache.map((p) => stripProjectImagesForHistory(p));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allStripped));
    } catch (innerErr) {
      console.error('Failed to save projects to storage', innerErr);
    }
  }
  return kept;
}

export async function waitForStoryboardSave(id: string) {
  while (writing.has(id)) await writing.get(id);
  return !unsaved.has(id);
}


const writing = new Map<string, Promise<void>>();
const unsaved = new Map<string, Project>();
let access: Promise<void> | undefined;
let historyVersion = 0;

function enqueueSave(project: Project) {
  const { ownerId } = useProjectStore.getState();
  if (!ownerId || ownerId !== project.userId) return;
  const id = project.id;
  unsaved.set(id, project);
  // A slow draft write must finish before the completed storyboard is written.
  const task = (writing.get(id) ?? Promise.resolve()).then(async () => {
    await access;
    const state = useProjectStore.getState();
    if (state.ownerId !== ownerId || unsaved.get(id) !== project) return;
    const full = state.archiveEnabled && project.scenes?.length > 0;
    const result = await syncProjectToSupabase(stripProjectImagesForHistory(project), full ? project : undefined)
      .catch(() => ({ success: false }));
    if (unsaved.get(id) !== project) return;
    if (result.success && state.archiveEnabled !== null) unsaved.delete(id);
    useProjectStore.setState(s => ({
      failedSaves: [...s.failedSaves.filter(key => key !== id), ...(unsaved.has(id) ? [id] : [])],
    }));
  }).finally(() => {
    if (writing.get(id) === task) writing.delete(id);
  });
  writing.set(id, task);
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  ownerId: null,
  archiveEnabled: null,
  historyError: false,
  failedSaves: [],
  bindOwner: async ownerId => {
    if (get().ownerId === ownerId && (get().archiveEnabled !== null || !get().historyError)) return access;
    if (get().ownerId !== ownerId) {
      historyVersion++;
      unsaved.clear();
      const projects = loadProjectsFromStorage().filter(p => p.userId === ownerId);
      set({ ownerId, projects, currentProject: projects[0] ?? null, archiveEnabled: null, failedSaves: [], historyError: false, isLoading: false });
    }
    access = canArchiveStoryboards().then(archiveEnabled => {
      if (get().ownerId !== ownerId) return;
      set({ archiveEnabled, historyError: false });
    }).catch(() => {
      if (get().ownerId === ownerId) set({ historyError: true });
    });
    await access;
  },
  refreshHistory: async () => {
    const owner = get().ownerId;
    if (!owner) return;
    await get().bindOwner(owner);
    if (get().ownerId !== owner || get().archiveEnabled === null) return;
    const limit = getCurrentProjectSaveLimit();
    const version = ++historyVersion;
    set({ isLoading: true, historyError: false });
    try {
      const cloud = await fetchProjectsFromSupabase(owner, limit);
      if (version !== historyVersion || get().ownerId !== owner) return;
      const all = new Map(cloud.map(p => [p.id, stripProjectImagesForHistory(p)]));
      for (const local of get().projects) {
        if (local.userId !== owner) continue;
        const remote = all.get(local.id);
        if (unsaved.has(local.id) || !remote || Date.parse(local.updatedAt) >= Date.parse(remote.updatedAt)) {
          all.set(local.id, local);
        }
      }
      const projects = pruneAndSanitizeProjectHistory(Array.from(all.values()), get().currentProject?.id ?? null, limit).kept;
      set({ projects, isLoading: false });
    } catch {
      if (version === historyVersion) set({ historyError: true, isLoading: false });
    }
  },
  openSavedProject: async project => {
    const { ownerId, archiveEnabled } = get();
    if (ownerId && project.userId !== ownerId) return false;
    let restored = unsaved.get(project.id);
    if (ownerId && archiveEnabled && !restored) {
      restored = await readStoryboard(ownerId, project.id);
    }
    if (get().ownerId !== ownerId || !get().projects.some(p => p.id === project.id)) return false;
    get().setCurrentProject(restored ?? project);
    return true;
  },
  retrySave: id => {
    const project = unsaved.get(id);
    if (project) void get().bindOwner(project.userId).then(() => enqueueSave(project));
  },
  completeRegeneration: (source, changes) => {
    if (get().currentProject?.id !== source.id) throw new Error('Proyek aktif sudah berubah.');
    if (get().archiveEnabled === false || !get().ownerId) {
      get().updateCurrentProject(changes);
      return source.id;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const next = { ...source, ...changes, id, createdAt: now, updatedAt: now };
    next.characters = (next.characters ?? []).map(c => ({ ...c, projectId: id }));
    if (next.worldBible) next.worldBible = { ...next.worldBible, projectId: id };
    next.scenes = (next.scenes ?? []).map(scene => ({ ...scene, projectId: id }));
    get().setCurrentProject(next);
    enqueueSave(next);
    return next.id;
  },
  projects: [],
  currentProject: null,
  isLoading: false,

  createProject: (name, categoryId, preset = 'indonesia_natural', overrides) => {
    const resolvedProfile = resolveContextProfile(preset, overrides);
    const newId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newProject: Project = {
      id: newId,
      userId: get().ownerId ?? 'user_local_owner',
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

    enqueueSave(newProject);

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
      ? get().projects.map(p => p.id === nextActiveId ? project : p)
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

    enqueueSave(updated);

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
    historyVersion++;
    unsaved.delete(id);
    set({ isLoading: false, failedSaves: get().failedSaves.filter(key => key !== id) });
    void (writing.get(id) ?? Promise.resolve()).then(() => deleteProjectFromSupabase(id));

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
    historyVersion++;
    unsaved.clear();
    access = undefined;
    set({ ownerId: null, archiveEnabled: null, failedSaves: [], historyError: false });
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
