import { beforeEach, describe, expect, it } from 'vitest';
import {
  FREE_MAX_PROJECTS,
  PRO_MAX_PROJECTS,
  STUDIO_MAX_PROJECTS,
  resolveProjectSaveLimit,
  pruneAndSanitizeProjectHistory,
  stripProjectImagesForHistory,
  useProjectStore,
} from '@/stores/project-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { CONTEXT_PRESETS } from '@/context-engine';
import type { Project } from '@/types';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Per-Category Project History Isolation & Zero-Image Storage Guardrails', () => {
  beforeEach(() => {
    useProjectStore.setState({ projects: [], currentProject: null });
    const prevSub = useSubscriptionStore.getState().subscription;
    useSubscriptionStore.setState({
      subscription: { ...prevSub, tier: 'pro', status: 'active' },
    });
  });

  it('isolates each newly generated storyboard into a distinct project ID, prevents cross-category image bleed, and strips Base64 images from history while keeping summaries & JSON', () => {
    const store = useProjectStore.getState();

    // 1. User creates & renders Storyboard #1 WITH image in Time Travel
    const p1 = store.createProject('Vlog Pasar Majapahit', 'time-travel', 'indonesia_natural');
    useProjectStore.getState().updateCurrentProject({
      status: 'completed',
      storyboardRenderedImage: SAMPLE_PNG,
      storyboardRenderedAt: new Date().toISOString(),
      modelReferenceImage: SAMPLE_PNG,
      productReferenceImages: [SAMPLE_PNG],
      storyboardPlanSummary: [
        'Gaya Visual: Cinematic Realistic (9:16)',
        'Alur 8 Panel VLOG Majapahit',
      ],
      characters: [
        {
          id: 'c1',
          projectId: p1.id,
          name: 'Nadia',
          role: 'Vlogger',
          appearance: 'Wanita 24 tahun',
          clothing: 'Tenun Majapahit',
          personality: 'Ramah',
          photoReference: SAMPLE_PNG,
          consistencyAnchors: ['Tenun Majapahit'],
        },
      ],
      selectedIdea: {
        id: 'id1',
        title: 'Vlog Pasar Majapahit',
        hook: 'Pagi di Trowulan!',
        premise: 'Eksplorasi pasar kuno',
        synopsis: '8 panel perjalanan',
        storyBeats: ['1', '2'],
        conflict: 'Koin kuno',
        ending: 'Kembali',
        estimatedDuration: '15s',
        visualStyle: 'cinematic_realistic',
        suggestedLocation: 'Trowulan',
        localizationNotes: 'ID',
        creativeRationale: 'Viral',
        categoryId: 'time-travel',
        modelReferenceImage: SAMPLE_PNG,
        productReferenceImages: [SAMPLE_PNG],
        saved: false,
        createdAt: new Date().toISOString(),
      },
      masterStoryboardImagePrompt: { task: '8-panel grid' } as any,
      masterStoryboardVideoPrompt: { task: '15-second video' } as any,
    });

    // Active project #1 holds its rendered image during active Prompt Desk session
    expect(useProjectStore.getState().currentProject?.storyboardRenderedImage).toBe(SAMPLE_PNG);

    // 2. User now generates Storyboard #2 WITHOUT image in Stickman category
    const p2 = useProjectStore.getState().createProject('Stickman Rebutan Kursi', 'stickman', 'indonesia_natural');
    useProjectStore.getState().updateCurrentProject({
      status: 'completed',
      storyboardRenderedImage: undefined,
      storyboardRenderedAt: undefined,
      storyboardPlanSummary: ['Gaya Visual: Stickman 2D', '8 Panel Slapstick'],
    });

    const afterState = useProjectStore.getState();

    // New active project in Prompt Desk has a distinct ID and ZERO leftover image from Time Travel
    expect(p2.id).not.toBe(p1.id);
    expect(afterState.currentProject?.id).toBe(p2.id);
    expect(afterState.currentProject?.categoryId).toBe('stickman');
    expect(afterState.currentProject?.storyboardRenderedImage).toBeUndefined();

    // Previous Time Travel project moved cleanly into History WITHOUT any Base64 image bloat,
    // while retaining its summary and CODE BLOCK 1 & 2 JSON!
    const archivedP1 = afterState.projects.find((p) => p.id === p1.id);
    expect(archivedP1).toBeDefined();
    expect(archivedP1?.categoryId).toBe('time-travel');
    expect(archivedP1?.storyboardRenderedImage).toBeUndefined();
    expect(archivedP1?.modelReferenceImage).toBeUndefined();
    expect(archivedP1?.productReferenceImages).toBeUndefined();
    expect(archivedP1?.characters[0]?.photoReference).toBeUndefined();
    expect(archivedP1?.selectedIdea?.modelReferenceImage).toBeUndefined();
    expect(archivedP1?.storyboardPlanSummary).toHaveLength(2);
    expect(archivedP1?.masterStoryboardImagePrompt).toBeDefined();
    expect(archivedP1?.masterStoryboardVideoPrompt).toBeDefined();
  });

  it('caps saved projects by plan tier (free: 1, pro: 5, studio: 15, admin: unlimited) and evicts oldest automatically', () => {
    expect(resolveProjectSaveLimit('free', false)).toBe(FREE_MAX_PROJECTS);
    expect(resolveProjectSaveLimit('free', false)).toBe(1);
    expect(resolveProjectSaveLimit('pro', false)).toBe(PRO_MAX_PROJECTS);
    expect(resolveProjectSaveLimit('pro', false)).toBe(5);
    expect(resolveProjectSaveLimit('studio', false)).toBe(STUDIO_MAX_PROJECTS);
    expect(resolveProjectSaveLimit('studio', false)).toBe(15);
    expect(resolveProjectSaveLimit('pro', true)).toBe(Infinity);
    expect(resolveProjectSaveLimit('free', true)).toBe(Infinity);

    const baseTime = Date.now();
    const makeProjects = (count: number): Project[] =>
      Array.from({ length: count }, (_, i) => ({
        id: `p_${i}`,
        userId: 'u1',
        name: `Project #${i}`,
        categoryId: 'time-travel',
        contextProfile: CONTEXT_PRESETS.indonesia_natural,
        characters: [],
        scenes: [],
        storyboardRenderedImage: SAMPLE_PNG,
        status: 'completed',
        createdAt: new Date(baseTime + i * 1000).toISOString(),
        updatedAt: new Date(baseTime + i * 1000).toISOString(),
      }));

    // Free: 3 projects -> keep newest 1
    const freeRes = pruneAndSanitizeProjectHistory(makeProjects(3), 'p_2', resolveProjectSaveLimit('free', false));
    expect(freeRes.kept).toHaveLength(1);
    expect(freeRes.evictedIds).toEqual(['p_1', 'p_0']);

    // Pro: 7 projects -> keep newest 5, evict oldest 2
    const proRes = pruneAndSanitizeProjectHistory(makeProjects(7), 'p_6', resolveProjectSaveLimit('pro', false));
    expect(proRes.kept).toHaveLength(5);
    expect(proRes.evictedIds).toEqual(['p_1', 'p_0']);
    expect(proRes.kept.find((p) => p.id === 'p_6')?.storyboardRenderedImage).toBe(SAMPLE_PNG);
    expect(proRes.kept.find((p) => p.id === 'p_5')?.storyboardRenderedImage).toBeUndefined();

    // Studio: 18 projects -> keep newest 15, evict oldest 3
    const studioRes = pruneAndSanitizeProjectHistory(makeProjects(18), 'p_17', resolveProjectSaveLimit('studio', false));
    expect(studioRes.kept).toHaveLength(15);
    expect(studioRes.evictedIds).toHaveLength(3);

    // Admin: unlimited
    const adminRes = pruneAndSanitizeProjectHistory(makeProjects(25), 'p_24', resolveProjectSaveLimit('pro', true));
    expect(adminRes.kept).toHaveLength(25);
    expect(adminRes.evictedIds).toHaveLength(0);

    // Direct helper check
    const stripped = stripProjectImagesForHistory(makeProjects(1)[0]);
    expect(stripped.storyboardRenderedImage).toBeUndefined();
  });
});
