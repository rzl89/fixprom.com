import { describe, it, expect } from 'vitest';
import {
  computeWeekLabels,
  normalizeTrendItem,
  isTrendRadarDueForWeeklyRefresh,
  smartMergeWeeklyTrends,
  VALID_TREND_CATEGORY_IDS,
} from '@/lib/flowstoryboard/trend-radar-curator.mjs';
import { useTrendStore } from '@/stores/trend-store';

describe('Trend Radar Curator, Smart Merge & Weekly Schedule', () => {
  it('computes bilingual weekly period labels accurately', () => {
    const labels = computeWeekLabels(new Date('2026-12-04T12:00:00Z'));
    expect(labels.weekLabelId).toBe('Minggu ke-1 Desember 2026');
    expect(labels.weekLabelEn).toBe('Week 1, December 2026');
  });

  it('validates categoryRelevance against all 31 Fixprom categories and enforces HTTPS sourceUrl', () => {
    expect(VALID_TREND_CATEGORY_IDS.length).toBe(31);

    const sanitized = normalizeTrendItem({
      title: 'Test Trend',
      description: 'Test Desc',
      platform: 'tiktok',
      sourceUrl: 'javascript:alert(1)',
      categoryRelevance: ['invalid-cat-999', 'microdrama', 'product-story'],
      pinned: true,
    });

    expect(sanitized.sourceUrl).toBe('https://ads.tiktok.com/business/creativecenter/trends');
    expect(sanitized.categoryRelevance).toEqual(['microdrama', 'product-story']);
    expect(sanitized.pinned).toBe(true);
  });

  it('preserves pinned and evergreen trends while replacing unpinned weekly slots in smartMergeWeeklyTrends', () => {
    const existing = [
      normalizeTrendItem({
        id: 'pinned-admin-1',
        title: 'Promo Akhir Tahun Spesial Brand',
        description: 'Kartu khusus Admin',
        platform: 'tiktok',
        status: 'verified_trend',
        pinned: true,
        categoryRelevance: ['product-story'],
      }),
      normalizeTrendItem({
        id: 'old-weekly-1',
        title: 'Tren Minggu Lalu yang Sudah Lama',
        description: 'Akan diganti',
        platform: 'instagram_reels',
        status: 'verified_trend',
        pinned: false,
        categoryRelevance: ['pov-experience'],
      }),
      normalizeTrendItem({
        id: 'evergreen-1',
        title: 'Stickman Life Lessons',
        description: 'Format abadi',
        platform: 'multi_platform',
        status: 'evergreen',
        pinned: false,
        categoryRelevance: ['stickman'],
      }),
    ];

    const incomingAi = [
      {
        id: 'ai-new-1',
        title: 'Cinematic Split Hook 2026',
        description: 'Tren baru hasil riset minggu ini',
        platform: 'tiktok' as const,
        status: 'verified_trend' as const,
        categoryRelevance: ['microdrama', 'pov-experience'],
      },
      {
        // Duplicate title of pinned card — should be skipped cleanly
        id: 'ai-dup',
        title: 'Promo Akhir Tahun Spesial Brand',
        description: 'Duplikat',
        platform: 'tiktok' as const,
        status: 'verified_trend' as const,
        categoryRelevance: ['product-story'],
      },
    ];

    const merged = smartMergeWeeklyTrends(existing, incomingAi, '2026-12-04T16:00:00.000Z');
    const ids = merged.map((m) => m.id);

    expect(ids).toContain('pinned-admin-1');
    expect(ids).toContain('evergreen-1');
    expect(ids).toContain('ai-new-1');
    expect(ids).not.toContain('old-weekly-1');
    expect(ids).not.toContain('ai-dup');
  });

  it('evaluates weekly staleness and 1-hour anti-stampede cooldown accurately', () => {
    const nowMs = Date.parse('2026-12-11T10:00:00Z');

    // Disabled auto-refresh -> never due
    expect(
      isTrendRadarDueForWeeklyRefresh(
        { autoRefreshEnabled: false, lastAutoRefreshedAt: null },
        nowMs
      )
    ).toBe(false);

    // Never refreshed yet -> due
    expect(
      isTrendRadarDueForWeeklyRefresh(
        { autoRefreshEnabled: true, refreshIntervalDays: 7, lastAutoRefreshedAt: null },
        nowMs
      )
    ).toBe(true);

    // Refreshed 3 days ago -> not due
    expect(
      isTrendRadarDueForWeeklyRefresh(
        {
          autoRefreshEnabled: true,
          refreshIntervalDays: 7,
          lastAutoRefreshedAt: '2026-12-08T10:00:00Z',
        },
        nowMs
      )
    ).toBe(false);

    // Refreshed 8 days ago -> due
    expect(
      isTrendRadarDueForWeeklyRefresh(
        {
          autoRefreshEnabled: true,
          refreshIntervalDays: 7,
          lastAutoRefreshedAt: '2026-12-02T10:00:00Z',
        },
        nowMs
      )
    ).toBe(true);

    // Refreshed 8 days ago, BUT attempted 15 minutes ago -> locked by cooldown
    expect(
      isTrendRadarDueForWeeklyRefresh(
        {
          autoRefreshEnabled: true,
          refreshIntervalDays: 7,
          lastAutoRefreshedAt: '2026-12-02T10:00:00Z',
          lastRefreshAttemptAt: '2026-12-11T09:45:00Z',
        },
        nowMs
      )
    ).toBe(false);
  });

  it('applies remote TrendRadarConfig into useTrendStore reactively', () => {
    const applied = useTrendStore.getState().applyTrendRadarConfig({
      autoRefreshEnabled: true,
      refreshIntervalDays: 7,
      lastRefreshSource: 'admin_manual',
      weekLabelId: 'Minggu Spesial Desember 2026',
      weekLabelEn: 'Special Week December 2026',
      items: [
        normalizeTrendItem({
          id: 'live-sync-test',
          title: 'Realtime Admin Synced Trend',
          description: 'Langsung tampil di web Fixprom',
          platform: 'youtube_shorts',
          categoryRelevance: ['what-if'],
          pinned: true,
        }),
      ],
    });

    expect(applied.weekLabelId).toBe('Minggu Spesial Desember 2026');
    expect(useTrendStore.getState().trends[0].id).toBe('live-sync-test');
    expect(useTrendStore.getState().isLiveFeedAvailable).toBe(true);
  });
});
