// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES,
  STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT,
  buildUserPrimaryBriefDirective,
  classifyUserBriefDepth,
  getCategoryScientificResearchLens,
  isScientificResearchCategory,
} from '@/lib/flowstoryboard/user-brief-grounding.mjs';
import { buildTimeTravelLocationDirective } from '@/data/time-travel-locations.mjs';
import {
  buildStaticFirstIdeasSystemPrompt,
  buildStaticFirstStorySystemPrompt,
} from '../../api/generate.js';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';

const EXPECTED_14_SCIENTIFIC_CATEGORIES = [
  'what-if',
  'educational-facts',
  'time-travel',
  'satisfying-restoration',
  'howto-science',
  'howto-cooking',
  'howto-diy',
  'howto-survival',
  'howto-repair',
  'howto-home-hacks',
  'howto-gardening',
  'howto-outdoor',
  'howto-art',
  'howto-productivity',
];

describe('Priority #1 User Primary Brief & Domain-Scoped Scientific Research Grounding (A1–A4)', () => {
  it('classifies empty, short seed keywords, and detailed user descriptions accurately', () => {
    expect(classifyUserBriefDepth('   ').depth).toBe('none');
    expect(classifyUserBriefDepth('Restorasi jam tangan').depth).toBe('seed_keywords');
    expect(
      classifyUserBriefDepth(
        'Vlogger bertemu petani garam Majapahit sedang menguapkan air laut di pesisir Gresik abad ke-14'
      ).depth
    ).toBe('detailed_brief');
  });

  it('scopes scientific & latest research grounding STRICTLY to the 14 eligible categories and exempts the other 17 creative categories (A3)', () => {
    expect(CONTENT_CATEGORIES.length).toBe(31);
    expect(SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES.size).toBe(14);

    for (const id of EXPECTED_14_SCIENTIFIC_CATEGORIES) {
      expect(isScientificResearchCategory(id)).toBe(true);
      expect(getCategoryScientificResearchLens(id).length).toBeGreaterThan(35);

      const emptyDirective = buildUserPrimaryBriefDirective({
        userBrief: '',
        categoryId: id,
        stage: 'ideas',
      });
      expect(emptyDirective).toContain('SCIENTIFIC FACTS & LATEST RESEARCH GROUNDING');

      const withBrief = buildUserPrimaryBriefDirective({
        userBrief: 'Mengapa langit berwarna biru dan kemerahan saat senja',
        categoryId: id,
        stage: 'storyboard',
      });
      expect(withBrief).toContain('PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF');
      expect(withBrief).toContain('SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT');
    }

    const exemptCategories = CONTENT_CATEGORIES.map((c) => c.id).filter(
      (id) => !EXPECTED_14_SCIENTIFIC_CATEGORIES.includes(id)
    );
    expect(exemptCategories.length).toBe(17);

    for (const exemptId of exemptCategories) {
      expect(isScientificResearchCategory(exemptId)).toBe(false);
      expect(getCategoryScientificResearchLens(exemptId)).toBe('');

      // Empty brief on exempt categories emits ZERO academic/scientific constraints
      expect(
        buildUserPrimaryBriefDirective({ userBrief: '', categoryId: exemptId, stage: 'ideas' })
      ).toBe('');

      // Typed user brief on exempt categories locks Priority #1 story reference WITHOUT academic mandates
      const exemptWithBrief = buildUserPrimaryBriefDirective({
        userBrief: 'Bos kantor tiba-tiba menyamar menjadi kurir paket demi menguji kejujuran karyawan baru',
        categoryId: exemptId,
        stage: 'storyboard',
      });
      expect(exemptWithBrief).toContain('PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF');
      expect(exemptWithBrief).toContain('CREATIVE STORYTELLING FIDELITY');
      expect(exemptWithBrief).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT');
    }
  });

  it('enforces A2 100% multi-card premise fidelity when generating 2-5 ideas from a user description', () => {
    const directive = buildUserPrimaryBriefDirective({
      userBrief: 'Ekspedisi lubang biru terdalam di laut dan tekanan hidrostatik ekstrem pada penyelam',
      categoryId: 'what-if',
      stage: 'ideas',
      ideaCount: 3,
    });
    expect(directive).toContain('MULTI-IDEA PREMISE FIDELITY (3 ideas)');
    expect(directive).toContain('ALL 3 generated ideas MUST stay 100% faithful');
    expect(directive).toContain('0-3s opening Hook angle');
  });

  it('supports A1 hybrid preset blending when Time Travel locationId is selected, and 100% user epoch lock when locationId is empty', () => {
    // 1. Chosen Time Travel preset + user brief -> seamlessly blend both (Padukan Keduanya)
    const blended = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: 'majapahit_trowulan_1350',
      userBrief: 'Vlogger mencicipi olahan rempah dan menukar uang kepeng di pasar keramik kuno',
      stage: 'ideas',
    });
    expect(blended).toContain('Trowulan');
    expect(blended).toContain('PADUKAN DENGAN DESKRIPSI USER');
    expect(blended).toContain('uang kepeng');

    // 2. Auto/unselected Time Travel preset + user brief -> lock 100% onto user's custom epoch with scientific research
    const customEpoch = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: '',
      userBrief: 'Vlogger bertemu kelompok pemburu zaman es Plesistosen dekat mammuth berbulu',
      stage: 'storyboard',
    });
    expect(customEpoch).toContain('USER-BRIEF TIME-TRAVEL EPOCH & SCIENTIFIC/HISTORICAL RESEARCH LOCK');
    expect(customEpoch).toContain('mammuth berbulu');
    expect(customEpoch).toContain('paleontological');
  });

  it('embeds STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT inside Static-First Prefixes without breaking byte-identity', () => {
    const ideasA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      effectiveIdeasPrompt: 'Explore realistic physics and Earth systems.',
    });
    const ideasB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      effectiveIdeasPrompt: 'Explore realistic physics and Earth systems.',
      timeTravelIdeasLocationDirective: 'Dynamic tail change A',
    });
    expect(ideasA.staticPrefix).toContain(STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT);
    expect(ideasA.staticPrefix).toBe(ideasB.staticPrefix);

    const storyA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveStoryboardPrompt: 'Science visual storyboard.',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const storyB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveStoryboardPrompt: 'Science visual storyboard.',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 8),
    });
    expect(storyA.staticPrefix).toContain(STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT);
    expect(storyA.staticPrefix).toBe(storyB.staticPrefix);
  });
});
