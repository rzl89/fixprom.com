import { beforeEach, expect, it, vi } from 'vitest';
import type { Project } from '@/types';
import { useProjectStore, waitForStoryboardSave } from '@/stores/project-store';
import { canArchiveStoryboards, syncProjectToSupabase, fetchProjectsFromSupabase, readStoryboard } from '@/lib/supabase';

vi.mock('@/lib/supabase', async original => ({
  ...await original<typeof import('@/lib/supabase')>(),
  canArchiveStoryboards: vi.fn(),
  syncProjectToSupabase: vi.fn(),
  fetchProjectsFromSupabase: vi.fn(),
  readStoryboard: vi.fn(),
}));

const store = useProjectStore.getState;
const db = new Map<string, Project>();
const completed = (image: string): Partial<Project> => ({
  scenes: [{ sceneNumber: 1, summary: image }] as Project['scenes'],
  status: 'completed', storyboardRenderedImage: image,
  masterStoryboardImagePrompt: 'image', masterStoryboardVideoPrompt: 'video',
  productReferenceImages: ['ref'], storyboardPlanSummary: ['summary'],
});

beforeEach(async () => {
  store().resetProjectsOnSignOut();
  db.clear();
  vi.resetAllMocks();
  vi.mocked(canArchiveStoryboards).mockResolvedValue(true);
  vi.mocked(syncProjectToSupabase).mockImplementation(async (project, snapshot) => {
    db.set(project.id, snapshot ?? project);
    return { success: true };
  });
  vi.mocked(fetchProjectsFromSupabase).mockImplementation(async owner =>
    Array.from(db.values()).filter(p => p.userId === owner));
  vi.mocked(readStoryboard).mockImplementation(async (_, id) => db.get(id)!);
  await store().bindOwner('owner');
});

it('keeps consecutive generations plus full regeneration, even after sign-out and reload', async () => {
  for (let i = 0; i < 7; i++) {
    store().createProject('Same title', 'time-travel');
    store().updateCurrentProject(completed(String(i)));
  }
  const original = store().currentProject!;
  const id = store().completeRegeneration(original, completed('new'));
  expect(id).not.toBe(original.id);
  await Promise.all(store().projects.map(p => waitForStoryboardSave(p.id)));
  expect(db.size).toBe(8);
  store().resetProjectsOnSignOut();
  await store().bindOwner('owner');
  await store().refreshHistory();
  expect(store().projects).toHaveLength(8);
  expect(store().projects.every(p => !p.storyboardRenderedImage)).toBe(true);
  for (const key of [original.id, id]) {
    await store().openSavedProject(store().projects.find(p => p.id === key)!);
    expect(store().currentProject).toMatchObject(completed(key === id ? 'new' : '6'));
  }
});

it('orders a slow draft before completion', async () => {
  let finish!: () => void;
  vi.mocked(syncProjectToSupabase).mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({success:true});
  }));
  const p = store().createProject('A', 'time-travel');
  await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
  store().updateCurrentProject(completed('final'));
  expect(syncProjectToSupabase).toHaveBeenCalledTimes(1);
  finish();
  await waitForStoryboardSave(p.id);
  expect(db.get(p.id)?.status).toBe('completed');
});

it('retries a failed snapshot even after switching to another project', async () => {
  vi.mocked(syncProjectToSupabase).mockResolvedValueOnce({success:false});
  const p = store().createProject('A','time-travel');
  store().updateCurrentProject(completed('original'));
  expect(await waitForStoryboardSave(p.id)).toBe(false);
  store().archiveCurrentProjectToHistory();
  store().retrySave(p.id);
  await vi.waitFor(() => expect(db.get(p.id)?.storyboardRenderedImage).toBe('original'));
  expect(store().failedSaves).toEqual([]);
});

it('ignores a history response from the previous account', async () => {
  let release!: (items: Project[]) => void;
  vi.mocked(fetchProjectsFromSupabase).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  const loading = store().refreshHistory();
  await vi.waitFor(() => expect(release).toBeTypeOf('function'));
  await store().bindOwner('other');
  release([{ id:'secret', userId:'owner' } as Project]);
  await loading;
  expect(store().projects).toEqual([]);
});

it('leaves non-admin regeneration and lightweight storage intact', async () => {
  vi.mocked(canArchiveStoryboards).mockResolvedValue(false);
  await store().bindOwner('ordinary');
  const project = store().createProject('A', 'time-travel');
  expect(store().completeRegeneration(project, completed('test'))).toBe(project.id);
  await waitForStoryboardSave(project.id);
  expect(db.get(project.id)?.storyboardRenderedImage).toBeUndefined();
});
