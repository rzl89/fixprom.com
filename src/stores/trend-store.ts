import { create } from 'zustand';
import type { TrendObservation, TrendRadarConfig, Platform } from '@/types';
import {
  normalizeTrendRadarConfig,
  isTrendRadarDueForWeeklyRefresh,
} from '@/lib/flowstoryboard/trend-radar-curator.mjs';

interface TrendState {
  config: TrendRadarConfig;
  trends: TrendObservation[];
  selectedPlatform: Platform | 'all';
  selectedStatus: string | 'all';
  searchQuery: string;
  isLiveFeedAvailable: boolean;

  setPlatform: (p: Platform | 'all') => void;
  setStatus: (s: string | 'all') => void;
  setSearchQuery: (q: string) => void;
  getFilteredTrends: () => TrendObservation[];
  applyTrendRadarConfig: (raw: Partial<TrendRadarConfig> | null | undefined) => TrendRadarConfig;
  triggerBackgroundAutoRefreshIfDue: () => Promise<void>;
}

const TREND_CACHE_STORAGE_KEY = 'fixprom_trend_radar_cache_v1';
let hasTriggeredSessionAutoRefresh = false;

/**
 * Verified Trend Observations Dataset (Baseline Seed — December 2026)
 * Fully bilingual (ID & EN) segmented by platform (TikTok, YouTube Shorts, Instagram Reels, Multi-Platform).
 * Live updates are stored in Supabase `system_settings` (`trend_radar_config`) and refreshed weekly.
 */
export const VERIFIED_TREND_OBSERVATIONS: TrendObservation[] = [
  // --- TIKTOK TRENDS ---
  {
    id: 'trend-tt-01',
    title: 'Micro-POV Storytelling (First-Person Immersion)',
    titleEn: 'Micro-POV Storytelling (First-Person Immersion)',
    description:
      'Video bersudut pandang orang pertama (POV) dengan teks pembuka cepat "POV: Kamu gak sengaja...", berfokus pada dilema emosional relatable, situasi canggung di tempat kerja, atau skenario keluarga dengan reaksi wajah dramatis.',
    descriptionEn:
      'First-person point-of-view (POV) short video starting immediately with bold overlay text "POV: You accidentally...", focusing on relatable emotional dilemmas, workplace awkwardness, or family dynamics with expressive facial reactions.',
    platform: 'tiktok',
    region: 'Indonesia & Asia Tenggara',
    regionEn: 'Indonesia & Southeast Asia',
    observedAt: '2026-12-04T08:00:00Z',
    sourceUrl: 'https://ads.tiktok.com/business/creativecenter/trends',
    format: 'Short-form POV 9:16, 12-25 detik',
    formatEn: 'Short-form POV 9:16, 12-25 seconds',
    evidence:
      'TikTok Creative Center mencatat hook 3 detik pertama dengan kata kunci emosional personal menghasilkan retensi tayang lebih tinggi dibanding format vlog deskriptif konvensional.',
    evidenceEn:
      'TikTok Creative Center reports that 3-second hooks featuring personal emotional keywords generate significantly stronger retention compared to passive vlog commentary.',
    status: 'verified_trend',
    categoryRelevance: ['pov-experience', 'relatable-animated', 'comedy-meme', 'social-relationship'],
  },
  {
    id: 'trend-tt-02',
    title: 'Absurd Reality vs Expectation (Split-Screen / Before-After)',
    titleEn: 'Absurd Reality vs Expectation (Split-Screen Contrast)',
    description:
      'Perbandingan visual kontras antara ekspektasi yang megah (cinematic AI) melawan realita kocak berbiaya nol rupiah, menggunakan punchline cepat di detik ke-8.',
    descriptionEn:
      'Sharp visual contrast between grandiose cinematic expectations and humorous low-budget reality, delivering punchlines within the first 8 seconds.',
    platform: 'tiktok',
    region: 'Indonesia & Global',
    regionEn: 'Indonesia & Global',
    observedAt: '2026-12-03T14:00:00Z',
    sourceUrl: 'https://ads.tiktok.com/business/creativecenter',
    format: 'Vertical 9:16, 15-20 detik',
    formatEn: 'Vertical 9:16, 15-20 seconds',
    evidence:
      'Format kontras visual tajam memicu tingkat komentar (comment rate) jauh lebih aktif karena audiens berdebat atau menertawakan relatable pain-point.',
    evidenceEn:
      'Sharp visual contrast formats trigger elevated comment rates as viewers actively debate or share relatable daily pain points.',
    status: 'verified_trend',
    categoryRelevance: ['comedy-meme', 'stickman', 'challenges-journey'],
  },
  {
    id: 'trend-tt-03',
    title: 'Misteri Lokal & Urban Legend Narrated AI',
    titleEn: 'Local Folklore & Urban Legend Narrated AI',
    description:
      'Kisah misteri urban legend Indonesia dengan visual gelap hiper-realistis buatan AI diiringi narasi voice-over lokal serak tenang dan ketegangan atmosferik di detik ke-18.',
    descriptionEn:
      'Atmospheric folklore and urban legends rendered with hyper-realistic dark cinematic AI visuals, accompanied by calm suspenseful narration and subtle visual tension at second 18.',
    platform: 'tiktok',
    region: 'Indonesia',
    regionEn: 'Indonesia',
    observedAt: '2026-12-04T09:00:00Z',
    sourceUrl: 'https://ads.tiktok.com/business/creativecenter',
    format: 'Vertical 9:16, 30-50 detik',
    formatEn: 'Vertical 9:16, 30-50 seconds',
    evidence:
      'Kategori folklore dan misteri lokal di TikTok Indonesia secara konsisten menempati peringkat teratas durasi tonton rata-rata (average watch time tinggi).',
    evidenceEn:
      'Folklore and mystery stories consistently rank in TikTok Indonesia top tiers for average watch time and completion rate.',
    status: 'verified_trend',
    categoryRelevance: ['mystery-horror', 'cinematic-trailer', 'what-if'],
  },

  // --- YOUTUBE SHORTS TRENDS ---
  {
    id: 'trend-yt-01',
    title: 'Looping Visual Restoration & Craftsmanship ASMR',
    titleEn: 'Looping Visual Restoration & Craftsmanship ASMR',
    description:
      'Konten restorasi objek usang, pembersihan presisi, atau miniatur kerajinan tangan dengan ritme visual memuaskan dan seamless loop di detik terakhir yang menyambung sempurna ke detik pertama.',
    descriptionEn:
      'Precision restoration of aged artifacts, satisfying cleaning, or artisan crafts engineered with an exact seamless loop connecting the final second back to the opening frame.',
    platform: 'youtube_shorts',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-03T10:30:00Z',
    sourceUrl: 'https://www.youtube.com/trends',
    format: 'Vertical Loop 9:16, 25-45 detik',
    formatEn: 'Vertical Loop 9:16, 25-45 seconds',
    evidence:
      'YouTube Culture & Trends mencatat Shorts dengan rasio tayang berulang (re-watch rate) tinggi mendominasi distribusi algoritmik Shorts Feed.',
    evidenceEn:
      'YouTube Culture & Trends highlights that Shorts with strong seamless-loop re-watch rates receive elevated algorithmic distribution.',
    status: 'verified_trend',
    categoryRelevance: ['satisfying-restoration', 'ai-transformation', 'food-imagination'],
  },
  {
    id: 'trend-yt-02',
    title: 'Fast Curiosity Paradox ("Tahukah Kamu?" 30-Second Mythbusting)',
    titleEn: 'Fast Curiosity Paradox ("Did You Know?" 30-Second Mythbusting)',
    description:
      'Pemaparan fakta ilmiah atau sejarah kontraintuitif yang membongkar mitos populer, didukung grafik visual cepat, zoom dinamis, dan narasi cepat tanpa basa-basi.',
    descriptionEn:
      'Counterintuitive scientific or historical insights debunking common myths within 30 seconds, reinforced with fast camera zooms and punchy kinetic pacing.',
    platform: 'youtube_shorts',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-02T12:00:00Z',
    sourceUrl: 'https://www.youtube.com/trends',
    format: 'Shorts 9:16, 30-55 detik',
    formatEn: 'Shorts 9:16, 30-55 seconds',
    evidence:
      'Format edukasi berbasis rasa ingin tahu mempertahankan grafik retensi stabil di detik 0-5 berkat hook visual pembongkar mitos instan.',
    evidenceEn:
      'Curiosity-driven educational formats maintain flat viewer retention curves through seconds 0-5 using immediate mythbusting hooks.',
    status: 'verified_trend',
    categoryRelevance: ['educational-facts', 'what-if', 'documentary-history'],
  },
  {
    id: 'trend-yt-03',
    title: 'What-If Historical & Scientific Alternate Reality',
    titleEn: 'What-If Historical & Scientific Alternate Reality',
    description:
      'Simulasi visual "Bagaimana jika asteroid tidak menabrak bumi?" atau "Bagaimana jika kerajaan Nusantara kuno bertahan hingga era modern?", menggabungkan estetika sinematik AI dengan hipotesis logis.',
    descriptionEn:
      'Speculative visual scenarios such as "What if dinosaurs never went extinct?" or "What if ancient empires survived into the modern era?", combining cinematic AI scenes with factual hypotheses.',
    platform: 'youtube_shorts',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-03T16:00:00Z',
    sourceUrl: 'https://www.youtube.com/trends',
    format: 'Shorts 9:16, 40-60 detik',
    formatEn: 'Shorts 9:16, 40-60 seconds',
    evidence:
      'Shorts spekulasi sejarah dan sains mencapai completion rate tinggi di kalangan audiens usia 18-34 tahun di YouTube.',
    evidenceEn:
      'Speculative historical and science shorts achieve strong completion rates among viewers aged 18-34 on YouTube Shorts.',
    status: 'trend_inspired',
    categoryRelevance: ['what-if', 'time-travel', 'cinematic-trailer'],
  },

  // --- INSTAGRAM REELS TRENDS ---
  {
    id: 'trend-ig-01',
    title: 'Cinematic Microdrama Episodic Hook & Dilemma',
    titleEn: 'Cinematic Microdrama Episodic Hook & Dilemma',
    description:
      'Mini-cerita dramatis dengan sinematografi film indie (grading hangat/moody), berfokus pada dinamika relasi, etika sosial, atau karir, diakhiri pertanyaan terbuka yang memicu diskusi komentar.',
    descriptionEn:
      'Episodic micro-drama crafted with indie film cinematography, addressing social boundaries or moral dilemmas, closing on an unresolved question that drives comments and DM shares.',
    platform: 'instagram_reels',
    region: 'Indonesia Urban',
    regionEn: 'Urban Indonesia & Global',
    observedAt: '2026-12-04T07:30:00Z',
    sourceUrl: 'https://about.instagram.com/blog/announcements',
    format: 'Reels 9:16, 30-60 detik',
    formatEn: 'Reels 9:16, 30-60 seconds',
    evidence:
      'Meta for Creators menekankan algoritma Reels memberikan bobot tinggi pada share ke DM dan saves untuk konten drama naratif beremosi kuat.',
    evidenceEn:
      'Meta for Creators confirms the Reels algorithm prioritizes Direct Message (DM) shares and saves on emotionally resonant narrative content.',
    status: 'verified_trend',
    categoryRelevance: ['microdrama', 'social-relationship', 'emotional-story'],
  },
  {
    id: 'trend-ig-02',
    title: 'Aesthetic Quiet Luxury & Product Showcase ASMR',
    titleEn: 'Aesthetic Quiet Luxury & Product Showcase ASMR',
    description:
      'Visual minimalis dengan komposisi simetris, pencahayaan golden hour alami, serta audio taktil tenang (tuang kopi, tekstur kemasan, kain) tanpa voice-over riuh.',
    descriptionEn:
      'Minimalist visual aesthetics with golden-hour natural lighting and rhythmic tactile sounds (pour-over coffee, packaging unboxing, fabric texture) without intrusive voiceovers.',
    platform: 'instagram_reels',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-03T11:00:00Z',
    sourceUrl: 'https://about.instagram.com/creators',
    format: 'Reels 9:16, 15-30 detik',
    formatEn: 'Reels 9:16, 15-30 seconds',
    evidence:
      'Konten estetis beritme tenang mencatat rasio bookmark/save tinggi pada kategori lifestyle, produk komersial, dan fashion di Instagram Reels.',
    evidenceEn:
      'Aesthetic calm-paced reels record elevated bookmark and save rates across lifestyle, commercial product, and fashion niches.',
    status: 'verified_trend',
    categoryRelevance: ['product-story', 'affiliate-marketing', 'satisfying-restoration', 'pov-experience'],
  },
  {
    id: 'trend-ig-03',
    title: 'Before vs After Cinematic AI Transformation',
    titleEn: 'Before vs After Cinematic AI Transformation',
    description:
      'Transisi mulus dari sketsa kasar / ruangan kosong menjadi karya sinematik 4K hiper-detail dalam satu sapuan transisi kamera terkunci.',
    descriptionEn:
      'Seamless locked-frame transition transforming rough sketches or empty rooms into vivid 4K cinematic scenes in a single match-cut.',
    platform: 'instagram_reels',
    region: 'Indonesia & Global',
    regionEn: 'Indonesia & Global',
    observedAt: '2026-12-02T08:30:00Z',
    sourceUrl: 'https://about.instagram.com/creators',
    format: 'Reels 9:16, 15-25 detik',
    formatEn: 'Reels 9:16, 15-25 seconds',
    evidence:
      'Format reveal transformasi visual memicu penonton mengulang video untuk mengamati detail perubahan frame-by-frame.',
    evidenceEn:
      'Visual transformation reveals trigger repeat-watch behaviors as viewers replay to scrutinize frame-by-frame transition details.',
    status: 'trend_inspired',
    categoryRelevance: ['ai-transformation', 'creative-visual', 'time-travel'],
  },

  // --- MULTI-PLATFORM EVERGREEN TRENDS ---
  {
    id: 'trend-ev-01',
    title: 'Stickman Life Lessons & Absurd Comedy',
    titleEn: 'Stickman Life Lessons & Absurd Comedy',
    description:
      'Animasi figur garis sederhana dengan dialog tajam atau situasi canggung sehari-hari yang menyentil realita sosial tanpa membutuhkan aset produksi rumit.',
    descriptionEn:
      'Minimalist stick figure animations delivering sharp satire, witty banter, and relatable social observations with minimal production overhead.',
    platform: 'multi_platform',
    region: 'Indonesia & Global',
    regionEn: 'Indonesia & Global',
    observedAt: '2026-12-04T08:00:00Z',
    sourceUrl: 'https://ads.tiktok.com/business/creativecenter',
    format: 'Vertical 9:16, 20-40 detik',
    formatEn: 'Vertical 9:16, 20-40 seconds',
    evidence:
      'Karakter animasi minimalis mempertahankan rasio share tertinggi di WhatsApp & DM Instagram karena pesan mudah dicerna dalam 5 detik pertama.',
    evidenceEn:
      'Minimalist animations consistently lead in direct share rates across WhatsApp & Instagram DMs due to instant message clarity within 5 seconds.',
    status: 'evergreen',
    categoryRelevance: ['stickman', 'comedy-meme', 'challenges-journey'],
  },
  {
    id: 'trend-ev-02',
    title: 'Food Imagination & Impossible Culinary Fusion',
    titleEn: 'Food Imagination & Impossible Culinary Fusion',
    description:
      'Visualisasi kreasi makanan fiktif yang menggoda selera dengan tekstur hiper-realistis (lelehan keju, uap panas, kilau kuah kental) diiringi audio desis penggorengan yang renyah.',
    descriptionEn:
      'Mouthwatering imaginative culinary creations rendered with hyper-realistic textures (melted cheese, rising steam, rich glaze) and crisp sizzling ASMR.',
    platform: 'multi_platform',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-04T08:00:00Z',
    sourceUrl: 'https://www.youtube.com/trends',
    format: 'Vertical 9:16, 15-30 detik',
    formatEn: 'Vertical 9:16, 15-30 seconds',
    evidence:
      'Konten kuliner visual tinggi secara konsisten menempati peringkat retensi teratas di TikTok, Reels, dan Shorts tanpa terpengaruh pergantian musim.',
    evidenceEn:
      'High-sensory culinary visuals consistently rank in top retention percentiles across TikTok, Reels, and Shorts irrespective of seasonal shifts.',
    status: 'evergreen',
    categoryRelevance: ['food-imagination', 'satisfying-restoration', 'pov-experience'],
  },
];

export const DEFAULT_TREND_RADAR_CONFIG: TrendRadarConfig = normalizeTrendRadarConfig(
  {
    autoRefreshEnabled: true,
    refreshIntervalDays: 7,
    lastRefreshSource: 'default',
    items: VERIFIED_TREND_OBSERVATIONS,
  },
  VERIFIED_TREND_OBSERVATIONS
);

function loadCachedTrendRadarConfig(): TrendRadarConfig {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_TREND_RADAR_CONFIG;
    const raw = localStorage.getItem(TREND_CACHE_STORAGE_KEY);
    if (!raw) return DEFAULT_TREND_RADAR_CONFIG;
    const parsed = JSON.parse(raw);
    return normalizeTrendRadarConfig(parsed, VERIFIED_TREND_OBSERVATIONS);
  } catch {
    return DEFAULT_TREND_RADAR_CONFIG;
  }
}

function saveCachedTrendRadarConfig(config: TrendRadarConfig): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TREND_CACHE_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // ignore storage quota errors
  }
}

const initialTrendConfig = loadCachedTrendRadarConfig();

export const useTrendStore = create<TrendState>((set, get) => ({
  config: initialTrendConfig,
  trends: initialTrendConfig.items,
  selectedPlatform: 'all',
  selectedStatus: 'all',
  searchQuery: '',
  isLiveFeedAvailable: initialTrendConfig.lastRefreshSource !== 'default',

  setPlatform: (p) => set({ selectedPlatform: p }),
  setStatus: (s) => set({ selectedStatus: s }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  applyTrendRadarConfig: (raw) => {
    const normalized = normalizeTrendRadarConfig(raw || {}, VERIFIED_TREND_OBSERVATIONS);
    saveCachedTrendRadarConfig(normalized);
    set({
      config: normalized,
      trends: normalized.items,
      isLiveFeedAvailable: normalized.lastRefreshSource !== 'default' || Boolean(normalized.lastAutoRefreshedAt || normalized.lastManualSavedAt),
    });
    return normalized;
  },

  triggerBackgroundAutoRefreshIfDue: async () => {
    if (hasTriggeredSessionAutoRefresh) return;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    const currentConfig = get().config;
    if (!isTrendRadarDueForWeeklyRefresh(currentConfig)) return;

    hasTriggeredSessionAutoRefresh = true;
    try {
      const res = await fetch('/api/admin-users?action=cron_refresh_trends', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = (await res.json()) as { ok?: boolean; skipped?: boolean; config?: TrendRadarConfig };
      if (json?.ok && !json.skipped && json.config) {
        get().applyTrendRadarConfig(json.config);
      }
    } catch {
      // Silent non-blocking fallback when offline or in local Vite dev without serverless API
    }
  },

  getFilteredTrends: () => {
    const { trends, selectedPlatform, selectedStatus, searchQuery } = get();
    return trends.filter((t) => {
      const matchPlatform = selectedPlatform === 'all' || t.platform === selectedPlatform;
      const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchPlatform && matchStatus;

      const matchSearch =
        t.title.toLowerCase().includes(q) ||
        (t.titleEn && t.titleEn.toLowerCase().includes(q)) ||
        t.description.toLowerCase().includes(q) ||
        (t.descriptionEn && t.descriptionEn.toLowerCase().includes(q)) ||
        t.categoryRelevance.some((cat) => cat.toLowerCase().includes(q));

      return matchPlatform && matchStatus && matchSearch;
    });
  },
}));
