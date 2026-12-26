import { readFileSync, existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { buildLiveTrendDirectiveForCategory } from '../lib/flowstoryboard/category-prompt-registry.mjs';

it('removes the radar page, sidebar entry, admin editor and scheduled refresh', () => {
  for (const file of ['src/pages/trend-radar-page.tsx', 'src/components/admin/TrendRadarAdminEditor.tsx']) {
    expect(existsSync(file)).toBe(false);
  }
  for (const file of ['src/App.tsx', 'src/components/layout/sidebar.tsx', 'src/pages/admin-panel-page.tsx', 'scripts/prerender-seo-pages.mjs', 'vercel.json']) {
    expect(readFileSync(file, 'utf8')).not.toMatch(/TrendRadarPage|TrendRadarAdminEditor|['"]\/?trends['"]|cron_refresh_trends/);
  }
});

it('never presents archived weekly signals as current', () => {
  const config = { lastAutoRefreshedAt: '2020-01-01T00:00:00Z', items: [{ title: 'Archived', categoryRelevance: ['product-story'] }] };
  expect(buildLiveTrendDirectiveForCategory(config, 'product-story').matchedTrends).toEqual([]);
});
