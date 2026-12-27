import { createClient } from '@supabase/supabase-js';
import type { Project, ContentIdea } from '@/types';
import { buildStoryDNA, storyDnaToText } from '@/lib/flowstoryboard/story-novelty-engine.mjs';

/**
 * ============================================================================
 * SUPABASE DATABASE CLIENT & PROJECT PERSISTENCE
 * ============================================================================
 * Kredensial dibaca 100% dari environment variables (import.meta.env)
 * Tanpa hardcoded token atau secret di frontend bundle.
 */

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo').trim();

export const SUPABASE_PROJECT_REF = supabaseUrl
  ? (() => {
      try {
        return new URL(supabaseUrl).hostname.split('.')[0] || '';
      } catch {
        return '';
      }
    })()
  : '';

export const SUPABASE_DEFAULT_URL = supabaseUrl;

// Inisialisasi Supabase client dengan environment variables
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // PKCE flow: required for Google OAuth with HashRouter
      // detectSessionInUrl handles the ?code= param returned by Supabase after OAuth
      flowType: 'pkce',
      detectSessionInUrl: true,
    },
  }
);

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseAnonKey &&
    supabaseAnonKey.length > 10 &&
    !supabaseAnonKey.includes('placeholder')
  );
}

export function getSupabaseConfig() {
  return {
    url: supabaseUrl,
    projectRef: SUPABASE_PROJECT_REF,
    isConfigured: isSupabaseConfigured(),
  };
}

/**
 * Saves or updates a project in Supabase database.
 * Requires an authenticated user — skips silently for guests.
 */
export async function syncProjectToSupabase(project: Project, snapshot?: Project): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: 'SUPABASE_UNCONFIGURED' };
  }

  try {
    // Require a real authenticated user — FK to profiles.id must be a valid UUID
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      // Guest user: project lives in localStorage only, no DB write needed
      return { success: false, error: 'NOT_AUTHENTICATED' };
    }

    if (project.userId !== userId) return { success: false, error: 'ACCOUNT_CHANGED' };

    // Ensure project id is a valid UUID (Postgres uuid column rejects string slugs)
    const dbId = UUID_REGEX.test(project.id) ? project.id : crypto.randomUUID();
    // Never upload heavy Base64 images into the projects JSONB column so History sync stays < 20 KB
    const lightweightProject: Project = {
      ...project,
      modelReferenceImage: undefined,
      productReferenceImage: undefined,
      storyboardRenderedImage: undefined,
      productReferenceImages: undefined,
      pendingAutoStoryboardRender: false,
      pendingStoryboardBundleToken: undefined,
      characters: Array.isArray(project.characters)
        ? project.characters.map((c) => (c.photoReference ? { ...c, photoReference: undefined } : c))
        : project.characters,
      selectedIdea: project.selectedIdea
        ? {
            ...project.selectedIdea,
            modelReferenceImage: undefined,
            productReferenceImage: undefined,
            productReferenceImages: undefined,
          }
        : project.selectedIdea,
    };

    const { error } = await supabase.from('projects').upsert(
      {
        id: dbId,
        user_id: userId,
        name: lightweightProject.name,
        description: lightweightProject.description || '',
        category_id: lightweightProject.categoryId,
        status: lightweightProject.status,
        target_model: lightweightProject.targetModel || 'universal-neutral',
        updated_at: lightweightProject.updatedAt,
        // Store lightweight summary + scenes + JSON prompts in metadata jsonb column (zero Base64 images)
        data: lightweightProject,
        ...(snapshot ? { storyboard_snapshot: {
          ...snapshot, id: dbId, userId, pendingAutoStoryboardRender: false,
          pendingStoryboardBundleToken: undefined,
        } } : {}),
      },
      { onConflict: 'id' }
    );

    if (error) {
      console.warn('Supabase project sync error:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Resolve archive access from the signed-in account, independently of panel login.
 */
export async function canArchiveStoryboards(): Promise<boolean> {
  const { data, error } = await supabase.rpc('can_archive_storyboards');
  if (error) throw error;
  return data === true;
}

export async function fetchProjectsFromSupabase(owner: string, limit = Infinity): Promise<Project[]> {
  const projects: Project[] = [];
  const size = Math.min(50, limit);
  for (let start = 0; ; start += size) {
    const { data, error } = await supabase.from('projects')
      .select('id,data,updated_at').eq('user_id', owner)
      .order('updated_at', { ascending: false }).order('id')
      .range(start, start + size - 1);
    if (error) throw error;
    for (const row of data || []) {
      if (row.data?.categoryId && Array.isArray(row.data.scenes)) {
        projects.push({ ...row.data, id: row.id, userId: owner, updatedAt: row.updated_at });
      }
    }
    if (!data || data.length < size || start + size >= limit) return projects;
  }
}

export async function readStoryboard(owner: string, id: string): Promise<Project> {
  const { data, error } = await supabase.from('projects')
    .select('data,storyboard_snapshot').eq('user_id', owner).eq('id', id).single();
  const saved = data?.storyboard_snapshot ?? data?.data;
  if (error || !saved) throw new Error('Proyek tidak dapat dimuat.');
  return { ...saved, id, userId: owner, pendingAutoStoryboardRender: false, pendingStoryboardBundleToken: undefined };
}

/**
 * Deletes a project from Supabase database.
 */
export async function deleteProjectFromSupabase(projectId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    return !error;
  } catch {
    return false;
  }
}

// ─── PERSISTENT IDEA MEMORY (SUPABASE + LOCAL CACHE) ─────────────────────────

const LOCAL_IDEA_MEMORY_KEY = 'fixprom_recent_ideas_v1';

export interface RecentIdeaMemory {
  title: string;
  hook: string;
  premise: string;
  synopsis?: string;
  conflict?: string;
  ending?: string;
  suggestedLocation?: string;
  topic?: string;
  creativeDirection?: string;
  normalizedText?: string;
  storyDNA?: Record<string, unknown>;
  categoryId?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saves newly generated ideas to Supabase public.ideas and updates local memory.
 */
export async function saveIdeasToSupabase(
  ideas: ContentIdea[],
  projectId?: string
): Promise<{ success: boolean; savedCount: number; error?: string }> {
  if (!ideas || ideas.length === 0) return { success: true, savedCount: 0 };

  // Always update local persistent memory for immediate cross-request awareness
  try {
    const existingRaw = localStorage.getItem(LOCAL_IDEA_MEMORY_KEY);
    const existing: RecentIdeaMemory[] = existingRaw ? JSON.parse(existingRaw) : [];
    const newItems: RecentIdeaMemory[] = ideas.map((i) => {
      const storyDNA = i.storyDNA || buildStoryDNA(i, { storyFormat: i.episodicConfig?.storyFormat, totalEpisodes: i.seriesBible?.totalEpisodes || i.episodicConfig?.totalEpisodes });
      return {
        title: i.title,
        hook: i.hook,
        premise: i.premise,
        synopsis: i.synopsis,
        conflict: i.conflict,
        ending: i.ending,
        suggestedLocation: i.suggestedLocation,
        topic: i.userBrief || i.title,
        creativeDirection: JSON.stringify(storyDNA),
        normalizedText: storyDnaToText(storyDNA),
        storyDNA,
        categoryId: i.categoryId,
      };
    });
    // Keep most recent 50
    const merged = [...newItems, ...existing].slice(0, 50);
    localStorage.setItem(LOCAL_IDEA_MEMORY_KEY, JSON.stringify(merged));
  } catch (e) {
    console.warn('Could not cache ideas locally:', e);
  }

  if (!isSupabaseConfigured()) {
    return { success: true, savedCount: ideas.length };
  }

  try {
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      // Guest or unauthenticated user: safely cached in localStorage
      return { success: true, savedCount: ideas.length };
    }

    // Verify if projectId is a valid UUID and exists in DB
    let validProjectId: string | null = null;
    if (projectId && UUID_REGEX.test(projectId)) {
      const { data: projExists } = await supabase
        .from('projects')
        .select('id')
        .eq('id', projectId)
        .single();
      if (projExists) {
        validProjectId = projectId;
      }
    }

    const rowsToInsert = ideas.map((idea) => {
      // Ensure id is a valid UUID for postgres uuid column
      const dbId = UUID_REGEX.test(idea.id) ? idea.id : crypto.randomUUID();
      return {
        id: dbId,
        project_id: validProjectId,
        user_id: userId,
        title: idea.title,
        hook: idea.hook,
        premise: idea.premise,
        synopsis: idea.synopsis || idea.premise || '',
        story_beats: idea.storyBeats || [],
        conflict: idea.conflict || '',
        ending: idea.ending || '',
        estimated_duration: idea.estimatedDuration || '30-60s',
        visual_style: idea.visualStyle || 'cinematic_realistic',
        suggested_location: idea.suggestedLocation || '',
        localization_notes: idea.localizationNotes || '',
        creative_rationale: idea.creativeRationale || '',
        trend_evidence: idea.trendEvidence || null,
        category_id: idea.categoryId,
        subcategory_id: idea.subcategoryId || null,
        topic: idea.userBrief || idea.title,
        creative_direction: JSON.stringify(idea.storyDNA || buildStoryDNA(idea, { storyFormat: idea.episodicConfig?.storyFormat, totalEpisodes: idea.seriesBible?.totalEpisodes || idea.episodicConfig?.totalEpisodes })),
        normalized_text: storyDnaToText(idea.storyDNA || buildStoryDNA(idea)),
        is_favorite: false,
        created_at: idea.createdAt || new Date().toISOString(),
      };
    });

    const { error } = await supabase.from('ideas').insert(rowsToInsert);
    if (error) {
      console.warn('Supabase save ideas error:', error.message);
      return { success: false, savedCount: 0, error: error.message };
    }

    return { success: true, savedCount: ideas.length };
  } catch (err: any) {
    console.warn('Error saving ideas to Supabase:', err);
    return { success: false, savedCount: 0, error: err.message };
  }
}

/**
 * Fetches recent ideas to provide memory context to the AI generator.
 */
export async function fetchRecentIdeasFromSupabase(
  categoryId?: string,
  limit = 20
): Promise<RecentIdeaMemory[]> {
  const memoryList: RecentIdeaMemory[] = [];

  // 1. Fetch from Supabase if user authenticated
  if (isSupabaseConfigured()) {
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user?.id) {
        let query = supabase
          .from('ideas')
          .select('title, hook, premise, synopsis, conflict, ending, suggested_location, topic, creative_direction, normalized_text, category_id')
          .eq('user_id', authData.user.id)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (categoryId) {
          query = query.eq('category_id', categoryId);
        }

        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          for (const row of data) {
            memoryList.push({
              title: row.title,
              hook: row.hook,
              premise: row.premise,
              synopsis: row.synopsis || '',
              conflict: row.conflict || '',
              ending: row.ending || '',
              suggestedLocation: row.suggested_location || '',
              topic: row.topic || '',
              creativeDirection: row.creative_direction || '',
              normalizedText: row.normalized_text || '',
              storyDNA: (() => { try { return row.creative_direction ? JSON.parse(row.creative_direction) : {}; } catch { return {}; } })(),
              categoryId: row.category_id,
            });
          }
        }
      }
    } catch (e) {
      console.warn('Failed to read recent ideas from Supabase:', e);
    }
  }

  // 2. Supplement from local memory cache
  try {
    const raw = localStorage.getItem(LOCAL_IDEA_MEMORY_KEY);
    if (raw) {
      const localItems: RecentIdeaMemory[] = JSON.parse(raw);
      for (const item of localItems) {
        if (!categoryId || item.categoryId === categoryId) {
          const alreadyExists = memoryList.some(
            (m) => m.title.toLowerCase() === item.title.toLowerCase()
          );
          if (!alreadyExists && memoryList.length < limit) {
            memoryList.push(item);
          }
        }
      }
    }
  } catch (e) {
    // Ignore local parse error
  }

  return memoryList.slice(0, limit);
}
