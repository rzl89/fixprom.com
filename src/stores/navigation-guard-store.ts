import { useEffect } from 'react';
import { create } from 'zustand';

export interface ActiveRenderTask {
  id: string;
  labelId: string;
  labelEn: string;
  startedAt: number;
}

export interface UnsavedSettingsGuard {
  isDirty: boolean;
  onSave?: () => void;
  onDiscard?: () => void;
}

export type PendingNavigationReason = 'active_render' | 'unsaved_settings';

export interface PendingGuardedNavigation {
  reason: PendingNavigationReason;
  targetPath: string;
  proceed: () => void;
}

interface NavigationGuardState {
  activeTasks: Record<string, ActiveRenderTask>;
  unsavedSettings: UnsavedSettingsGuard;
  pendingNavigation: PendingGuardedNavigation | null;

  registerActiveTask: (task: Omit<ActiveRenderTask, 'startedAt'>) => void;
  unregisterActiveTask: (id: string) => void;
  clearAllActiveTasks: () => void;

  setUnsavedSettingsGuard: (guard: UnsavedSettingsGuard) => void;
  clearUnsavedSettingsGuard: () => void;

  attemptNavigation: (params: {
    targetPath: string;
    currentPath: string;
    onProceed: () => void;
  }) => boolean;

  cancelPendingNavigation: () => void;
  confirmLeaveAnyway: () => void;
  confirmSaveAndLeave: () => void;
}

function normalizeRoutePath(rawPath: string): string {
  const withoutHash = (rawPath || '').replace(/^#/, '');
  const [pathname] = withoutHash.split('?');
  return pathname.replace(/\/+$/, '') || '/';
}

export const useNavigationGuardStore = create<NavigationGuardState>((set, get) => ({
  activeTasks: {},
  unsavedSettings: { isDirty: false },
  pendingNavigation: null,

  registerActiveTask: (task) =>
    set((state) => ({
      activeTasks: {
        ...state.activeTasks,
        [task.id]: {
          ...task,
          startedAt: state.activeTasks[task.id]?.startedAt ?? Date.now(),
        },
      },
    })),

  unregisterActiveTask: (id) =>
    set((state) => {
      if (!state.activeTasks[id]) return state;
      const next = { ...state.activeTasks };
      delete next[id];
      return { activeTasks: next };
    }),

  clearAllActiveTasks: () => set({ activeTasks: {} }),

  setUnsavedSettingsGuard: (guard) => set({ unsavedSettings: guard }),

  clearUnsavedSettingsGuard: () => set({ unsavedSettings: { isDirty: false } }),

  attemptNavigation: ({ targetPath, currentPath, onProceed }) => {
    const normTarget = normalizeRoutePath(targetPath);
    const normCurrent = normalizeRoutePath(currentPath);

    // Navigating to the exact same route never blocks
    if (normTarget === normCurrent) {
      onProceed();
      return true;
    }

    const { activeTasks, unsavedSettings } = get();
    const runningList = Object.values(activeTasks);

    if (runningList.length > 0) {
      set({
        pendingNavigation: {
          reason: 'active_render',
          targetPath,
          proceed: onProceed,
        },
      });
      return false;
    }

    if (unsavedSettings.isDirty) {
      set({
        pendingNavigation: {
          reason: 'unsaved_settings',
          targetPath,
          proceed: onProceed,
        },
      });
      return false;
    }

    onProceed();
    return true;
  },

  cancelPendingNavigation: () => set({ pendingNavigation: null }),

  confirmLeaveAnyway: () => {
    const { pendingNavigation, unsavedSettings } = get();
    if (!pendingNavigation) return;

    if (pendingNavigation.reason === 'unsaved_settings') {
      unsavedSettings.onDiscard?.();
      set({ unsavedSettings: { isDirty: false }, pendingNavigation: null });
    } else {
      set({ activeTasks: {}, pendingNavigation: null });
    }

    pendingNavigation.proceed();
  },

  confirmSaveAndLeave: () => {
    const { pendingNavigation, unsavedSettings } = get();
    if (!pendingNavigation) return;

    unsavedSettings.onSave?.();
    set({ unsavedSettings: { isDirty: false }, pendingNavigation: null });
    pendingNavigation.proceed();
  },
}));

/**
 * Declarative hook for registering an in-flight credit-consuming AI task with the global navigation guard.
 */
export function useRegisterActiveRenderTask(
  taskId: string,
  isActive: boolean,
  labelId: string,
  labelEn: string
) {
  const registerActiveTask = useNavigationGuardStore((s) => s.registerActiveTask);
  const unregisterActiveTask = useNavigationGuardStore((s) => s.unregisterActiveTask);

  useEffect(() => {
    if (isActive) {
      registerActiveTask({ id: taskId, labelId, labelEn });
    } else {
      unregisterActiveTask(taskId);
    }
    return () => {
      unregisterActiveTask(taskId);
    };
  }, [taskId, isActive, labelId, labelEn, registerActiveTask, unregisterActiveTask]);
}
