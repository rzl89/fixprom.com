import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildFinalPromptUsageTutorial,
  formatFinalPromptUsageTutorialText,
} from '@/lib/flowstoryboard/video-generator-tutorials.mjs';
import { getCategoryById } from '@/context-engine';

const read = (relative: string) => fs.readFileSync(path.resolve(process.cwd(), relative), 'utf8');

describe('Simplified Idea Studio UI', () => {
  it('renders only the result panel after a storyboard succeeds and keeps an Edit settings action', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    const panel = read('src/components/studio/StoryboardResultPanel.tsx');
    expect(page).toContain("studioStep === 'select_category' && !showStoryboardResultPanel ? (");
    expect(page).toContain('showStoryboardResultPanel ? null : showLegacyParameterForm ? (');
    expect(page).toContain('onEditParameters={handleEditStoryboardParameters}');
    expect(page).toContain('setDismissedStoryboardProjectId(currentProject.id)');
    expect(panel).toContain("t('Ubah pengaturan', 'Edit settings')");
    expect(panel).toContain('onEditParameters');
  });

  it('keeps the default config minimal with a hidden advanced section and only recommended style choices', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    // The old full parameter form is disabled; the new default config shows only core input/actions.
    expect(page).toContain('const showLegacyParameterForm = false;');
    expect(page).toContain("t('Pengaturan lanjutan', 'Advanced settings')");
    expect(page).toContain('minimalStyleChoices');
    expect(page).toContain('styleRecommendation.alternatives');
    expect(page).toContain("t('Gaya visual rekomendasi', 'Recommended visual style')");
    expect(page).toContain("t('Butuh variasi ide?', 'Need idea variations?')");
    expect(page).toContain("t('Foto referensi (opsional)', 'Reference photos (optional)')");
    expect(page).toContain('setIsReferenceBundleEnabled(true)');
    expect(page).toContain('handleMinimalReferenceRemove');
  });

  it('lets microdrama choose theme and story type automatically instead of sending the first subcategory', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    expect(page).toContain('const isMicrodramaCategory = isPrimaryMicrodramaCategory(activeCategory.id);');
    expect(page).toMatch(/const validSubcatId = isMicrodramaCategory\s*\?\s*''\s*:/);
    expect(page).toContain('Microdrama theme/story type are chosen by AI; never send the first subcategory as a hidden choice.');
    const micro = getCategoryById('microdrama', 'id');
    expect(micro?.subcategories.length).toBe(10);
  });

  it('keeps the clean result panel free of the old long tutorial and helper paragraphs', () => {
    const panel = read('src/components/studio/StoryboardResultPanel.tsx');
    expect(panel).not.toContain('Tutorial Lengkap &amp; Tata Cara Pakai Prompt Final');
    expect(panel).not.toContain('Tempel langsung ke Gemini, ChatGPT, atau Google Flow.');
    expect(panel).not.toContain('Jembatan Match-Cut ke Episode');
    expect(panel).not.toContain('Satu Gambar Grid = Sumber Seluruh Adegan');
    expect(panel).toContain("t('Unduh Tutorial (.txt)', 'Download tutorial (.txt)')");
    expect(panel).toContain('formatFinalPromptUsageTutorialText');
    expect(panel).toContain('handleDownloadTutorial');
    expect(panel).toContain('const showLegacyResultControls = false;');
  });

  it('formats the usage tutorial as a neat, structured plain-text download with sequential sections', () => {
    const klingTutorial = buildFinalPromptUsageTutorial({
      targetModel: 'kling-3-0',
      totalSeconds: 60,
      panelCount: 8,
      includeVo: true,
      hasSegmentPack: true,
      segmentCount: 8,
      avgClipSeconds: 7.5,
      aspectRatio: '9:16',
    });
    const text = formatFinalPromptUsageTutorialText(klingTutorial, {
      projectTitle: 'Kunci Besi',
      panelCount: 8,
      totalSeconds: 60,
      aspectRatio: '9:16',
    });
    expect(text).toContain('FIXPROM — PANDUAN PENGGUNAAN STORYBOARD');
    expect(text).toContain('Judul       : Kunci Besi');
    expect(text).toContain('Panel       : 8');
    expect(text).toContain('Durasi      : 60 detik');
    expect(text).toContain('1. RINGKASAN FORMAT');
    expect(text).toContain('2. LANGKAH PENGGUNAAN');
    expect(text).toContain('3. YANG HARUS DIHINDARI');
    expect(text).not.toMatch(/\bundefined\b/);
    expect(text).toMatch(/\d+\. /); // numbered steps

    const googleTutorial = buildFinalPromptUsageTutorial({
      targetModel: 'google-veo-3-1',
      totalSeconds: 60,
      panelCount: 8,
      includeVo: true,
      hasSegmentPack: true,
      aspectRatio: '9:16',
    });
    const googleText = formatFinalPromptUsageTutorialText(googleTutorial);
    expect(googleText).toContain('3. REKOMENDASI TAMBAHAN');
    expect(googleText).toContain('4. YANG HARUS DIHINDARI');
    expect(googleText).toContain('Google');
  });
});
