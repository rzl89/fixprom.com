import { describe, expect, it } from 'vitest';
import { buildUserPrimaryBriefDirective } from '@/lib/flowstoryboard/user-brief-grounding.mjs';
import {
  parseCategoryHighlightsValue,
  sortCategoriesWithHighlights,
  type CategoryHighlightItem,
} from '@/stores/admin-store';

describe('Unified User Parameters + User Brief Grounding Across Categories', () => {
  it('locks Microdrama ideas & storyboards onto selected subcategory even when userBrief is empty', () => {
    const directive = buildUserPrimaryBriefDirective({
      userBrief: '',
      categoryId: 'microdrama',
      subcategoryId: 'in-law-conflict',
      subcatName: 'Konflik Mertua-Menantu & Ujian Rumah Tangga',
      subcatDescription: 'Menantu dipandang sebelah mata lalu bukti kejujuran terungkap',
      tropeArchetype: 'auto',
      cliffhangerStyle: 'auto',
      cameraMode: 'cinematic_third_person',
      visualStyle: 'Cinematic Film Look',
      stage: 'ideas',
      ideaCount: 2,
    });

    expect(directive).toContain('MANDATORY USER-SELECTED SUBCATEGORY / THEME LOCK (KONFLIK MERTUA-MENANTU & UJIAN RUMAH TANGGA)');
    expect(directive).toContain('STRICT FIDELITY RULE: EVERY generated idea (all 2)');
    expect(directive).toContain('NEVER drift off-theme');
    expect(directive).toContain('Selected Camera Mode: cinematic_third_person');
    expect(directive).toContain('Selected Visual Style: Cinematic Film Look');
    expect(directive).toContain('STORYTELLING WOW-FACTOR');
  });

  it('fuses selected parameters + typed user description into one unified Priority #1 brief for ALL categories', () => {
    const categories = [
      {
        categoryId: 'microdrama',
        subcatName: 'Konflik Mertua-Menantu & Ujian Rumah Tangga',
        userBrief: 'Mertua menghina menantu miskin di acara ulang tahun cucu sebelum sertifikat rumah asli terbongkar',
        trope: 'hidden-heir-reveal',
        closing: 'cliffhanger-receipt',
      },
      {
        categoryId: 'time-travel',
        subcatName: 'Jejak Kolonial & Kerajaan Nusantara',
        userBrief: 'Turis membawa kamera digital ke pelabuhan Sunda Kelapa tahun 1527',
        trope: 'anachronism-trap',
        closing: 'portal-collapse',
      },
      {
        categoryId: 'what-if',
        subcatName: 'Realitas Fisika & Skala Ekstrem',
        userBrief: 'Bagaimana jika manusia hidup di dunia kuantum seperti di film Ant-Man',
        trope: 'domino-escalation',
        closing: 'twist-scale',
      },
      {
        categoryId: 'affiliate-marketing',
        subcatName: 'Review & Stress-Test Produk',
        userBrief: 'Review jujur blender portabel anak kos untuk menghancurkan es batu kasar',
        trope: 'proof-first-demo',
        closing: 'yellow-basket-urgency',
      },
    ];

    for (const item of categories) {
      const storyboardDirective = buildUserPrimaryBriefDirective({
        userBrief: item.userBrief,
        categoryId: item.categoryId,
        subcategoryId: `${item.categoryId}-sub`,
        subcatName: item.subcatName,
        tropeArchetype: item.trope,
        cliffhangerStyle: item.closing,
        cameraMode: 'first_person_pov',
        visualStyle: '15 — UGC Smartphone Handheld',
        stage: 'storyboard',
        ideaCount: 1,
      });

      expect(storyboardDirective).toContain('MANDATORY USER-SELECTED SUBCATEGORY / THEME LOCK');
      expect(storyboardDirective).toContain(item.subcatName);
      expect(storyboardDirective).toContain('PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF');
      expect(storyboardDirective).toContain(item.userBrief);
      if (item.categoryId === 'what-if') {
        expect(storyboardDirective).toContain('UNIFIED WHAT-IF QUESTION LOCK');
        expect(storyboardDirective).not.toContain('Selected Conflict Archetype:');
        expect(storyboardDirective).not.toContain('Selected Closing / Cliffhanger Style:');
        expect(storyboardDirective).not.toContain('Selected Camera Mode:');
        expect(storyboardDirective).toContain('WHAT-IF DIRECT CONSEQUENCE DEVELOPMENT');
      } else {
        expect(storyboardDirective).toContain('UNIFIED SYNTHESIS MANDATE');
        expect(storyboardDirective).toContain(`Selected Conflict Archetype: ${item.trope}`);
        expect(storyboardDirective).toContain(`Selected Closing / Cliffhanger Style: ${item.closing}`);
        expect(storyboardDirective).toContain('Selected Camera Mode: first_person_pov');
      }
    }
  });

  it('does not leak scientific textbook mode onto storytelling or what-if categories', () => {
    const whatIfDirective = buildUserPrimaryBriefDirective({
      userBrief: 'Manusia hidup di dunia kuantum penuh cahaya warna-warni',
      categoryId: 'what-if',
      subcatName: 'Dunia Alternatif',
      stage: 'storyboard',
    });

    expect(whatIfDirective).toContain('WHAT-IF DIRECT CONSEQUENCE DEVELOPMENT');
    expect(whatIfDirective).toContain('immediate and first-order consequences');
    expect(whatIfDirective).not.toContain('INFINITE PROBABILITY');
  });
});

describe('Admin Category Highlight Helpers', () => {
  it('sanitizes highlights map, drops disabled entries, and truncates long badge labels to 28 chars', () => {
    expect(parseCategoryHighlightsValue(null)).toEqual({});
    expect(parseCategoryHighlightsValue(['invalid'])).toEqual({});

    const parsed = parseCategoryHighlightsValue({
      microdrama: {
        enabled: true,
        badgeText: 'Lagi Viral Banget Minggu Ini Di TikTok FYP',
        pinToTop: true,
      },
      stickman: {
        enabled: true,
        badgeText: '   ',
        pinToTop: false,
      },
      horror: {
        enabled: false,
        badgeText: 'Hot',
        pinToTop: true,
      },
    });

    expect(Object.keys(parsed)).toEqual(['microdrama', 'stickman']);
    expect(parsed.microdrama.enabled).toBe(true);
    expect(parsed.microdrama.pinToTop).toBe(true);
    expect(parsed.microdrama.badgeText.length).toBeLessThanOrEqual(28);
    expect(parsed.stickman.badgeText).toBe('Lagi Viral');
    expect(parsed.stickman.pinToTop).toBe(false);
  });

  it('pins highlighted categories with pinToTop=true to the front while preserving order of others', () => {
    const sample = [
      { id: 'time-travel', name: 'Time Travel' },
      { id: 'stickman', name: 'Stickman' },
      { id: 'microdrama', name: 'Microdrama' },
      { id: 'affiliate-marketing', name: 'Affiliate' },
    ];

    const highlights: Record<string, CategoryHighlightItem> = {
      stickman: { enabled: true, badgeText: 'Trending', pinToTop: false },
      'affiliate-marketing': { enabled: true, badgeText: 'Booming', pinToTop: true },
      microdrama: { enabled: true, badgeText: 'Lagi Viral', pinToTop: true },
      'time-travel': { enabled: false, badgeText: 'Hot', pinToTop: true },
    };

    const sorted = sortCategoriesWithHighlights(sample, highlights);
    expect(sorted.map((c) => c.id)).toEqual([
      'microdrama',
      'affiliate-marketing',
      'time-travel',
      'stickman',
    ]);
  });
});
