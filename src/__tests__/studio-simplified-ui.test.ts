import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StudioProcessingOverlay } from '@/components/studio/StudioProcessingOverlay';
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
    expect(read('src/components/studio/VisualGallery.tsx')).toContain("t('Gaya visual rekomendasi', 'Recommended visual style')");
    expect(page).not.toMatch(/Butuh variasi ide|Jumlah ide|handleGenerateIdeas|Cari \{ideaCount\}/i);
    expect(page).toContain('handleDevelopManualIdea');
    expect(read('src/components/studio/DramaPicker.tsx')).not.toContain('Cari 3 ide AI');
    expect(page).toContain("t('Foto referensi (opsional)', 'Reference photos (optional)')");
    expect(page).toContain('setIsReferenceBundleEnabled(true)');
    expect(page).toContain('handleMinimalReferenceRemove');
  });

  it('lets microdrama choose theme and story type automatically instead of sending the first subcategory', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    expect(page).toContain('const isMicrodramaCategory = isPrimaryMicrodramaCategory(activeCategory.id);');
    expect(page).toContain('const validSubcatId = !automatic');
    expect(page).not.toContain('subcategories[0]');
    expect(read('src/lib/ai-generator.ts')).not.toMatch(/subcategories(?:\?\.)?\[0\]/);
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

  it('replaces the static spinner with a real-stage animated infographic overlay', () => {
    const page = read('src/pages/idea-studio-page.tsx');
    const overlay = read('src/components/studio/StudioProcessingOverlay.tsx');
    expect(page).toContain('StudioProcessingOverlay,');
    expect(page).toContain("from '@/components/studio/StudioProcessingOverlay';");
    expect(page).toContain('processingOverlayVisible && (');
    expect(page).toContain("setStoryboardProgressStage('writing')");
    expect(page).toContain("setStoryboardProgressStage('rendering')");
    expect(page).toContain("setStoryboardProgressStage('finalizing')");
    expect(page).toContain("flashProcessingDone('storyboard')");
    expect(page).not.toContain("flashProcessingDone('ideas')");
    expect(page).toContain("flashProcessingDone('time_travel')");
    expect(page).toContain('storyboardRenderExpected');
    expect(page).toContain('renderExpected={storyboardRenderExpected}');
    expect(page).toContain('completed={processingOverlayCompleted}');
    // The old static spinner copy is gone from the live overlay path.
    expect(page).not.toContain('Menyusun Storyboard &amp; Merender Gambar...');
    expect(overlay).toContain('formatElapsed');
    expect(overlay).toContain('motion-safe:animate-spin');
    expect(overlay).toContain("aria-pressed={isSelected}");
    expect(overlay).toContain("t('Klik untuk melihat detail tahap', 'Click to view stage detail')");
    expect(overlay).toContain("role=\"dialog\"");
    expect(overlay).toContain('Progres mengikuti tahap yang sedang berjalan.');
  });

  it('renders the animated processing overlay for every real stage without errors', () => {
    const activeStoryboard = renderToStaticMarkup(
      React.createElement(StudioProcessingOverlay, {
        kind: 'storyboard',
        completed: false,
        storyboardStage: 'writing',
        renderExpected: true,
        ideaCount: 2,
      })
    );
    expect(activeStoryboard).toContain('role="dialog"');
    expect(activeStoryboard).toContain('00:00');
    expect(activeStoryboard).toContain('Brief');
    expect(activeStoryboard).toContain('Prompt JSON');
    expect(activeStoryboard).toContain('Render Gambar');
    expect(activeStoryboard).toContain('Konsep &amp; Adegan');
    expect(activeStoryboard).not.toContain('Character Bible');
    expect(activeStoryboard).not.toContain('World Bible');

    const rendering = renderToStaticMarkup(
      React.createElement(StudioProcessingOverlay, {
        kind: 'storyboard',
        completed: false,
        storyboardStage: 'rendering',
        renderExpected: true,
      })
    );
    expect(rendering).toContain('Merender gambar...');
    expect(rendering).toContain('sedang berjalan');

    const noRender = renderToStaticMarkup(
      React.createElement(StudioProcessingOverlay, {
        kind: 'storyboard',
        completed: false,
        storyboardStage: 'finalizing',
        renderExpected: false,
      })
    );
    expect(noRender).not.toContain('Render Gambar');
    expect(noRender).toContain('Menyimpan hasil...');

    const done = renderToStaticMarkup(
      React.createElement(StudioProcessingOverlay, {
        kind: 'storyboard',
        completed: true,
        storyboardStage: 'finalizing',
        renderExpected: true,
      })
    );
    expect(done).toContain('Selesai!');
    expect(done).toContain('Membuka panel hasil');
    expect(done).not.toContain('sedang berjalan');

    const ideas = renderToStaticMarkup(
      React.createElement(StudioProcessingOverlay, {
        kind: 'ideas',
        completed: false,
        ideaCount: 3,
      })
    );
    expect(ideas).toContain('AI menulis 3 ide');
    expect(ideas).toContain('Brief');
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
