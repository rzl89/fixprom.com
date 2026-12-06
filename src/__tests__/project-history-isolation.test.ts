import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_HISTORY_PER_CATEGORY,
  MAX_TOTAL_PROJECTS,
  pruneAndSanitizeProjectHistory,
  stripProjectImagesForHistory,
  useProjectStore,
} from '@/stores/project-store';
import { CONTEXT_PRESETS } from '@/context-engine';
import type { Project } from '@/types';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Per-Category Project History Isolation & Zero-Image Storage Guardrails', () => {
  beforeEach(() => {
    useProjectStore.setState({ projects: [], currentProject: null });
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

  it('caps history at max 5 projects per category and max 30 projects across all categories', () => {
    const baseTime = Date.now();
    const mockProjects: Project[] = [];

    // 7 projects in 'time-travel' -> should keep newest 5 and evict oldest 2
    for (let i = 0; i < 7; i++) {
      mockProjects.push({
        id: `tt_${i}`,
        userId: 'u1',
        name: `Time Travel #${i}`,
        categoryId: 'time-travel',
        contextProfile: CONTEXT_PRESETS.indonesia_natural,
        characters: [],
        scenes: [],
        storyboardRenderedImage: SAMPLE_PNG,
        status: 'completed',
        createdAt: new Date(baseTime + i * 1000).toISOString(),
        updatedAt: new Date(baseTime + i * 1000).toISOString(),
      });
    }

    const { kept: keptCat, evictedIds: evictedCat } = pruneAndSanitizeProjectHistory(
      mockProjects,
      'tt_6'
    );
    expect(keptCat).toHaveLength(MAX_HISTORY_PER_CATEGORY);
    expect(evictedCat).toHaveLength(2);
    expect(evictedCat).toContain('tt_0');
    expect(evictedCat).toContain('tt_1');
    // Only active project 'tt_6' keeps its image; history items 'tt_5'..'tt_2' have images stripped
    expect(keptCat.find((p) => p.id === 'tt_6')?.storyboardRenderedImage).toBe(SAMPLE_PNG);
    expect(keptCat.find((p) => p.id === 'tt_5')?.storyboardRenderedImage).toBeUndefined();

    // 36 projects across 12 distinct categories (3 each) -> should cap total at MAX_TOTAL_PROJECTS (30)
    const manyCategories: Project[] = Array.from({ length: 36 }, (_, idx) => ({
      id: `multi_${idx}`,
      userId: 'u1',
      name: `Project #${idx}`,
      categoryId: `cat_${idx % 12}`,
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      characters: [],
      scenes: [],
      status: 'completed',
      createdAt: new Date(baseTime + idx * 1000).toISOString(),
      updatedAt: new Date(baseTime + idx * 1000).toISOString(),
    }));

    const { kept: keptTotal, evictedIds: evictedTotal } = pruneAndSanitizeProjectHistory(
      manyCategories,
      'multi_35'
    );
    expect(keptTotal).toHaveLength(MAX_TOTAL_PROJECTS);
    expect(evictedTotal).toHaveLength(6);

    // Direct helper check
    const stripped = stripProjectImagesForHistory(mockProjects[0]);
    expect(stripped.storyboardRenderedImage).toBeUndefined();
  });
});
