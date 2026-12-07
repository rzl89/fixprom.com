import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  STUDIO_PREFS_KEY,
  sanitizeStudioDuration,
  sanitizeStudioPreferences,
  mergeAndSaveLocalStudioPreferences,
  readLocalStudioPreferences,
  hydrateStudioPreferencesFromCloudUser,
  formatCreditActionLabel,
} from '@/lib/studio-preferences';

function installMemoryLocalStorage() {
  const map = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  if (typeof globalThis.window === 'undefined') {
    Object.defineProperty(globalThis, 'window', {
      value: {
        dispatchEvent: () => true,
      },
      configurable: true,
      writable: true,
    });
  }
  return mockStorage;
}

describe('Settings & Account — Studio Preferences, Cloud Sync & Sidebar Integration', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('1. sanitizes obsolete durations (90s, 1-3min) to 60s and defaults visual style to auto_category', () => {
    expect(sanitizeStudioDuration('90s')).toBe('60s');
    expect(sanitizeStudioDuration('1-3min')).toBe('60s');
    expect(sanitizeStudioDuration('30s')).toBe('30s');
    expect(sanitizeStudioDuration(undefined)).toBe('15s');

    const cleaned = sanitizeStudioPreferences({
      defaultDuration: '1-3min',
      defaultIdeaCount: 99,
    });
    expect(cleaned.defaultVisualStyle).toBe('auto_category');
    expect(cleaned.defaultDuration).toBe('60s');
    expect(cleaned.defaultIdeaCount).toBe(3);
    expect(cleaned.defaultCameraMode).toBe('auto');
    expect(cleaned.defaultDialogueMode).toBe('auto');
  });

  it('2. merges studio preference updates without overwriting sibling fields (fixes localStorage overwrite bug)', () => {
    mergeAndSaveLocalStudioPreferences(
      {
        defaultCameraMode: 'vlog_host',
        defaultDialogueMode: 'character_dialogue',
        defaultIdeaCount: 5,
      },
      { dispatchEvent: false }
    );

    // Updating only model & duration from Settings must keep cameraMode, dialogueMode, and ideaCount intact
    mergeAndSaveLocalStudioPreferences(
      {
        defaultModelId: 'google-veo-3-1',
        defaultDuration: '30s',
      },
      { dispatchEvent: false }
    );

    const loaded = readLocalStudioPreferences();
    expect(loaded.defaultModelId).toBe('google-veo-3-1');
    expect(loaded.defaultDuration).toBe('30s');
    expect(loaded.defaultCameraMode).toBe('vlog_host');
    expect(loaded.defaultDialogueMode).toBe('character_dialogue');
    expect(loaded.defaultIdeaCount).toBe(5);
    expect(loaded.defaultVisualStyle).toBe('auto_category');
  });

  it('3. hydrates newer Cloud user_metadata.studio_prefs across devices and preserves newer local edits', () => {
    const cloudUser = {
      id: 'user_cloud_1',
      user_metadata: {
        studio_prefs: {
          defaultModelId: 'kling-3-0',
          defaultVisualStyle: 'korean_webtoon',
          defaultCameraMode: 'first_person_pov',
          defaultPlatform: 'youtube_shorts',
          defaultDuration: '30s',
          defaultDialogLanguage: 'english',
          defaultDialogueMode: 'narration',
          defaultIdeaCount: 2,
          updatedAt: '2026-12-07T10:00:00.000Z',
        },
      },
    } as any;

    // Empty device -> hydrates full cloud preferences
    const hydrated = hydrateStudioPreferencesFromCloudUser(cloudUser);
    expect(hydrated?.defaultModelId).toBe('kling-3-0');
    expect(hydrated?.defaultVisualStyle).toBe('korean_webtoon');
    expect(hydrated?.defaultCameraMode).toBe('first_person_pov');
    expect(hydrated?.defaultIdeaCount).toBe(2);

    // Newer local edit -> not overwritten by older cloud timestamp
    localStorage.setItem(
      STUDIO_PREFS_KEY,
      JSON.stringify({
        ...hydrated,
        defaultModelId: 'runway-gen4-5',
        updatedAt: '2026-12-07T12:00:00.000Z',
      })
    );
    const preserved = hydrateStudioPreferencesFromCloudUser(cloudUser);
    expect(preserved?.defaultModelId).toBe('runway-gen4-5');
  });

  it('4. formats credit history action labels cleanly in Bahasa Indonesia and English', () => {
    expect(formatCreditActionLabel('generate_storyboard', null, 'id')).toContain('3 Kredit');
    expect(formatCreditActionLabel('generate_storyboard_bundle', null, 'id')).toContain('15 Kredit');
    expect(formatCreditActionLabel('generate_storyboard_bundle', null, 'en')).toContain('15 Credits');
    expect(formatCreditActionLabel('custom_code', 'Top-Up Booster Pro 300 Kredit', 'id')).toBe(
      'Top-Up Booster Pro 300 Kredit'
    );
  });

  it('5. wires Sidebar "Pengaturan & Akun" + clickable profile card and 3-tab Settings page without obsolete durations', () => {
    const sidebarSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/layout/sidebar.tsx'),
      'utf-8'
    );
    const settingsSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/settings-page.tsx'),
      'utf-8'
    );

    expect(sidebarSrc).toContain("t('Pengaturan & Akun', 'Settings & Account')");
    expect(sidebarSrc).toContain("title={t('Buka Pengaturan & Akun', 'Open Settings & Account')}");

    expect(settingsSrc).toContain("id: 'profile'");
    expect(settingsSrc).toContain("id: 'studio'");
    expect(settingsSrc).toContain("id: 'credits'");
    expect(settingsSrc).toContain("value: 'auto_category'");
    expect(settingsSrc).toContain("from('credit_transactions')");
    expect(settingsSrc).not.toContain("value: '90s'");
    expect(settingsSrc).not.toContain("value: '1-3min'");
  });
});
