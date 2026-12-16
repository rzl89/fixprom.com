import type {
  ContentIdea,
  IdeaGenerationConfig,
  DevelopStoryOptions,
  CharacterBible,
  WorldBible,
  Scene,
  DurationRange,
  VisualStyle,
  StoryboardImagePromptJSON,
  StoryboardVideoPromptJSON,
  StoryboardValidationReport,
  PublishingPack,
  Project,
  Platform,
  DialogLanguage,
  DialogueMode,
  DialoguePsychologyMode,
  CameraPerspectiveMode,
  TimeTravelLocationItem,
} from '@/types';
import { splitStoryClauses, stripThemeLabel } from '@/lib/story-brief';

// ── Idea Enhancer Types ──────────────────────────────────────────────────────
export interface EnhanceIdeaParams {
  rawIdea: string;
  categoryId: string;
  subcategoryId?: string;
  subcatName?: string;
  subcatDescription?: string;
  platform: Platform;
  visualStyle: VisualStyle;
  dialogLanguage: DialogLanguage;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  duration?: DurationRange;
  cameraMode?: CameraPerspectiveMode;
  tropeArchetype?: string;
  cliffhangerStyle?: string;
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  previousEnhancements?: Array<{ directionId?: string; hookLine?: string; text: string }>;
  usedDirectionIds?: string[];
  uiLanguage?: 'id' | 'en';
}

export interface EnhanceIdeaResult {
  enhancedText: string;
  hookLine: string;
  viralScore: number;
  hookScore?: number;
  retentionScore?: number;
  visualFitScore?: number;
  rationale: string;
  keyChanges: string[];
  directionId?: string;
  directionLabel?: string;
}
import {
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
  shouldIncludeVoiceoverInVideo,
  sanitizeVoiceoverLine,
  applyVoiceoverModeToVideoJson,
} from '@/lib/prompt-compiler';
import {
  parseDurationSeconds,
  formatDurationPreset,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '@/lib/flowstoryboard/video-duration.mjs';
import {
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
  synchronizeReferenceLocksOnPackage,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import { buildStoryDNA } from '@/lib/flowstoryboard/story-novelty-engine.mjs';
import {
  isEpisodicCategorySupported,
  normalizeEpisodicConfig,
  normalizeSeriesBible,
} from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { useTrendStore } from '@/stores/trend-store';
import { getCategoryById } from '@/context-engine';
import { getVisualStyleById, getStyleNegativePrompt } from '@/lib/visual-styles-catalog';
import {
  buildPublishingPackFallback,
  PILOT_VIRAL_CATEGORY_IDS,
} from '@/lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  extractLeadingVoiceTag,
  getCategoryNegativePrompt,
  normalizeCameraMode,
  normalizeSceneVoiceTag,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { saveIdeasToSupabase, fetchRecentIdeasFromSupabase, supabase } from '@/lib/supabase';
import {
  getDiverseAngles,
  getIdeaEnhancementDirection,
  filterDiverseBatch,
  CREATIVE_DIMENSIONS,
} from '@/lib/diversity-engine';

/**
 * ============================================================================
 * AI GENERATOR SERVICE WITH SECURE BACKEND GATEWAY
 * ============================================================================
 *
 * Calls the secure Vercel backend proxy (/api/generate) which accesses OPENAI_API_KEY.
 * Falls back gracefully to the deterministic Algorithmic Context Engine if the
 * backend API is unreachable or offline.
 */

export async function generateContentIdeas(
  config: IdeaGenerationConfig
): Promise<ContentIdea[]> {
  // Always resolve Indonesian category labels for idea generation so generated ideas are 100% Bahasa Indonesia
  const category = getCategoryById(config.categoryId, 'id') || getCategoryById(config.categoryId);
  if (!category) {
    throw new Error(`Category not found: ${config.categoryId}`);
  }

  const subcat =
    category.subcategories.find((s) => s.id === config.subcategoryId) ||
    category.subcategories[0];

  const targetCount = config.ideaCount || 5;

  // 1. Retrieve historical idea memory to avoid repeating past ideas
  let recentIdeas: Array<{ title: string; hook: string; premise: string; synopsis?: string; conflict?: string; ending?: string; suggestedLocation?: string; topic?: string; creativeDirection?: string; normalizedText?: string; storyDNA?: Record<string, unknown>; categoryId?: string }> = [];
  try {
    recentIdeas = await fetchRecentIdeasFromSupabase(config.categoryId, config.categoryId === 'microdrama' ? 50 : 15);
  } catch (e) {
    console.warn('Could not retrieve recent idea history:', e);
  }

  // 2. Select distinct creative dimensions for this batch
  const assignedAngles = getDiverseAngles(targetCount);

  // 3. Try calling the secure backend AI proxy
  try {
    const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
    const { data: { session } } = typeof window !== 'undefined'
      ? await supabase.auth.getSession()
      : { data: { session: null } };
    const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      authHeaders.Authorization = `Bearer ${session.access_token}`;
    }
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        action: 'generate_ideas',
        customApiKey: admin?.openAiApiKey || undefined,
        payload: {
          model: admin?.defaultModel || 'gpt-6.1-terra',
          temperature: admin?.temperature || 0.9,
          categoryId: config.categoryId || category.id,
          subcategoryId: config.subcategoryId || subcat?.id,
          categoryName: category.name,
          categoryDescription: category.description,
          subcatName: subcat?.name,
          subcatDescription: subcat?.description || '',
          platform: config.platform,
          duration: config.duration,
          visualStyle: config.visualStyle,
          contextName: config.contextProfile.name,
          targetMarket: config.contextProfile.targetMarket,
          targetAudience: config.targetAudience,
          dialogLanguage: config.dialogLanguage || 'indonesian',
          dialogueMode: config.dialogueMode || 'auto',
          dialoguePsychology: config.dialoguePsychology || 'auto',
          cameraMode: normalizeCameraMode(config.cameraMode || 'auto'),
          trendApproach: config.trendApproach || 'trend_first',
          storyboardType: config.storyboardType || 'clip',
          productBrandName: config.productBrandName || '',
          additionalTheme: config.additionalTheme,
          topic: config.additionalTheme,
          episodeComplexityBrief: [config.additionalTheme, subcat?.name, subcat?.description, category.name, category.description].filter(Boolean).join(' '),
          count: targetCount,
          ideaMemory: { recentIdeas },
          assignedAngles: assignedAngles.map((a) => `${a.name} (${a.angleDescription})`),
          creativeEntropy: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          uiLanguage: 'id',
          targetModel: config.targetModel || 'universal-neutral',
          creativeFramework: config.creativeFramework || category.creativeFramework,
          hookStyle: config.hookStyle || category.hookStyle,
          visualGuidance: category.visualGuidance,
          globalGuidance: config.globalGuidance || category.globalGuidance,
          customDirective: category.customDirective,
          productImage: config.productImage || undefined,
          modelImage: config.modelImage || undefined,
          coStarImage: config.coStarImage || undefined,
          referenceLockMode: normalizeReferenceLockMode(config.referenceLockMode, config.categoryId),
          ...(config.panelMode ? { panelMode: config.panelMode } : {}),
          ...(typeof config.targetSceneCount === 'number' ? { targetSceneCount: config.targetSceneCount } : {}),
          ...(config.tropeArchetype ? { tropeArchetype: config.tropeArchetype } : {}),
          ...(config.cliffhangerStyle ? { cliffhangerStyle: config.cliffhangerStyle } : {}),
          ...(config.episodicConfig ? { episodicConfig: config.episodicConfig } : {}),
          ...(config.categoryId === 'time-travel' && config.timeTravelLocationId
            ? {
                timeTravelLocationId: config.timeTravelLocationId,
                ...(config.customTimeTravelLocation
                  ? { customTimeTravelLocation: config.customTimeTravelLocation }
                  : {}),
              }
            : {}),
          ...(() => {
            const explicitSlots = new Set(
              [config.productImage, config.modelImage, config.coStarImage].filter(Boolean)
            );
            const extraRefs = (config.productReferenceImages || []).filter(
              (img) => Boolean(img) && !explicitSlots.has(img)
            );
            return extraRefs.length > 0 ? { productReferenceImages: extraRefs } : {};
          })(),
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const errMsg =
        errBody?.message ||
        errBody?.error ||
        (res.status === 504
          ? 'Server AI melebihi batas waktu respons karena OpenAI sedang antre/lambat merespons. Silakan coba lagi.'
          : `Server AI mengembalikan status ${res.status}.`);
      throw new Error(errMsg);
    }

    const data = await res.json();
    const rawList = Array.isArray(data.ideas) ? data.ideas : data.ideas ? [data.ideas] : [];
    if (!data.success || rawList.length === 0) {
      throw new Error(
        data?.message || 'Server AI tidak mengembalikan ide konten. Silakan coba lagi.'
      );
    }

    if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
      useSubscriptionStore.getState().syncCreditsBalance(data.newBalance, 'generate_ideas', data.creditsCost ?? 1);
    }

    if (data.success && rawList.length > 0) {
        const localTrendMatch = useTrendStore
          .getState()
          .trends.find((t) => Array.isArray(t.categoryRelevance) && t.categoryRelevance.includes(category.id));
        const resolvedTrendEvidence =
          typeof data.matchedTrendSummary === 'string' && data.matchedTrendSummary.trim()
            ? `Sinyal Tren Aktif: ${data.matchedTrendSummary.trim()}`
            : localTrendMatch
            ? `Sinyal Tren Aktif: ${localTrendMatch.title}`
            : 'Format hook tervalidasi dari pola retensi & shareability tinggi 2026.';

        const isSilentProductStory =
          config.dialogLanguage === 'none' || config.dialogueMode === 'none';
        const productStoryFallbackSynopsis = isSilentProductStory
          ? 'Konsep visual menampilkan produk secara utuh, detail yang bisa diperiksa, konteks penggunaan yang relevan, lalu ditutup dengan ajakan mengecek informasi produk.'
          : 'Sebelum memilih, pastikan detail produk ini sesuai kebutuhanmu. Mulai dari tampilan dan bagian yang bisa kamu nilai langsung. Cocokkan pilihan dengan cara kamu akan menggunakannya. Untuk bahan, ukuran, atau spesifikasi yang belum terlihat, cek informasi pada deskripsi produk. Kalau sudah sesuai, lihat pilihan yang tersedia melalui tautan produk.';
        const productStoryFallbackBeats = isSilentProductStory
          ? [
              'Panel 1 [Hook]: Visual: buka dengan tampilan hero produk yang paling jelas.',
              'Panel 2 [Kebutuhan]: Visual: tampilkan konteks penggunaan yang relevan.',
              'Panel 3 [Reveal]: Visual: perlihatkan produk secara utuh dari sudut berbeda.',
              'Panel 4 [Detail]: Visual: sorot satu detail produk yang benar-benar terlihat.',
              'Panel 5 [Demo]: Visual: tunjukkan cara penggunaan yang masuk akal untuk produk ini.',
              'Panel 6 [Pertimbangan]: Visual: tampilkan detail lain yang membantu pembeli membandingkan.',
              'Panel 7 [Konteks]: Visual: tempatkan produk dalam konteks penggunaan sehari-hari.',
              'Panel 8 [Tampilan Utuh]: Visual: berikan pandangan lengkap tanpa perubahan identitas.',
              'Panel 9 [CTA]: Visual: tutup dengan hero produk dan informasi pilihan.',
            ]
          : [
              'Panel 1 [Hook]: Visual: buka dengan hero produk yang paling jelas — VO: "Sebelum memilih, pastikan detailnya sesuai kebutuhanmu."',
              'Panel 2 [Kebutuhan]: Visual: tampilkan konteks penggunaan yang relevan — VO: "Mulai dari hal yang benar-benar kamu butuhkan."',
              'Panel 3 [Reveal]: Visual: perlihatkan produk secara utuh — VO: "Lihat bentuk dan tampilannya dari dekat."',
              'Panel 4 [Detail]: Visual: sorot detail yang benar-benar terlihat — VO: "Perhatikan bagian yang bisa kamu nilai langsung."',
              'Panel 5 [Demo]: Visual: tunjukkan cara penggunaan yang masuk akal — VO: "Sesuaikan cara pakainya dengan petunjuk produk."',
              'Panel 6 [Pertimbangan]: Visual: tampilkan detail lain untuk dibandingkan — VO: "Cek juga spesifikasi yang belum terlihat."',
              'Panel 7 [Konteks]: Visual: tampilkan konteks penggunaan sehari-hari — VO: "Pilih sesuai aktivitas dan kebutuhanmu."',
              'Panel 8 [Tampilan Utuh]: Visual: berikan pandangan lengkap produk — VO: "Bandingkan detailnya sebelum menentukan pilihan."',
              'Panel 9 [CTA]: Visual: tutup dengan hero produk — VO: "Cek deskripsi dan pilihan melalui tautan produk."',
            ];

        const candidateIdeas: ContentIdea[] = rawList.map((raw: any, idx: number): ContentIdea => ({
          id: `idea_ai_${Date.now()}_${idx + 1}_${Math.random().toString(36).substring(2, 6)}`,
          title: raw.title || `${category.name} #${idx + 1}`,
          hook: raw.hook || '[Detik 0-3] Hook pembuka dramatis',
          premise: raw.premise || category.description,
          synopsis: raw.synopsis || (category.id === 'product-story' ? productStoryFallbackSynopsis : raw.premise || ''),
          storyBeats: Array.isArray(raw.storyBeats) && raw.storyBeats.length > 0
            ? raw.storyBeats
            : category.id === 'affiliate-marketing'
              ? [
                  '[0-2d · Hook Produk]: "Lihat deh tampilan aslinya, cakep dan rapi banget pas dipakai."',
                  '[2-4d · Warna & Siluet]: "Warnanya elegan banget dan potongannya langsung bikin siluet kelihatan jenjang."',
                  '[4-6d · Detail Bahan]: "Bahannya lembut, adem di kulit, dan sama sekali nggak menerawang."',
                  '[6-8d · Motif & Jahitan]: "Detail motif sama jahitannya rapi banget sampai ke bagian terkecil."',
                  '[8-10d · Fitur Praktis]: "Dipakainya juga praktis dan nyaman buat gerak bebas seharian."',
                  '[10-12d · Bukti Jatuh Bahan]: "Pas dipakai jalan gini, jatuhnya ringan dan nggak gampang kusut."',
                  '[12-13d · Cocok Untuk Acara]: "Dipakai ke acara resmi ataupun santai sama-sama kelihatan berkelas."',
                  '[13-14d · Nilai Plus]: "Kualitas aslinya beneran sepadan banget sama harganya, gak bikin kecewa."',
                  '[14-15d · Ajakan Checkout]: "Mumpung stoknya masih aman, langsung cek keranjang kuning sekarang ya."',
                ]
              : category.id === 'product-story'
                ? productStoryFallbackBeats
                : [
                  'Panel 1 [Hook 0-3d]: Pembukaan langsung di tengah aksi/interaksi utama.',
                  'Panel 2 [Eksplorasi Lokasi]: Detail visual suasana & latar tempat.',
                  'Panel 3 [Interaksi Awal]: Karakter utama berinteraksi dengan lingkungan/warga.',
                  'Panel 4 [Detail Unik]: Fokus jarak dekat pada momen menarik.',
                  'Panel 5 [Twist Detik 8-12]: Kejutan yang membalikkan ekspektasi penonton.',
                  'Panel 6 [Eskalasi]: Ketegangan atau kelucuan meningkat.',
                  'Panel 7 [Klimaks]: Puncak visual dan reaksi paling kuat.',
                  'Panel 8 [Penutup / Loop]: Punchline penutup yang memicu komentar & share.',
                ],
          cameraMode:
            config.cameraMode && config.cameraMode !== 'auto'
              ? normalizeCameraMode(config.cameraMode)
              : normalizeCameraMode(raw.cameraMode || 'auto'),
          dialogueMode: config.dialogueMode || 'auto',
          dialoguePsychology: config.dialoguePsychology || 'auto',
          conflict: raw.conflict || 'Konflik utama dalam narasi.',
          ending: raw.ending || 'Penyelesaian berkesan.',
          estimatedDuration: config.duration || '30-60s',
          visualStyle: config.visualStyle || 'cinematic_realistic',
          platform: config.platform,
          productBrandName: config.productBrandName,
          targetModel: config.targetModel,
          targetAudience: config.targetAudience,
          storyboardType: config.storyboardType,
          suggestedLocation: raw.suggestedLocation || 'Latar natural seimbang',
          localizationNotes: raw.localizationNotes || 'Nuansa Indonesia natural tanpa stereotip',
          creativeRationale: raw.creativeRationale || `Menerapkan framework ${category.name}`,
          creativeFramework: raw.creativeFramework || config.creativeFramework || category.creativeFramework,
          hookStyle: raw.hookStyle || config.hookStyle || category.hookStyle,
          globalGuidance:
            raw.globalGuidance ||
            config.globalGuidance ||
            category.globalGuidance,
          trendEvidence: config.trendApproach === 'trend_first'
            ? resolvedTrendEvidence
            : undefined,
          categoryId: category.id,
          storyDNA: raw.storyDNA || buildStoryDNA(raw, { storyFormat: config.episodicConfig?.storyFormat, totalEpisodes: raw.seriesBible?.totalEpisodes || config.episodicConfig?.totalEpisodes }),
          ...((config.additionalTheme?.trim() || raw?.userBrief)
            ? { userBrief: (config.additionalTheme?.trim() || String(raw.userBrief)).trim() }
            : {}),
          ...(category.id === 'time-travel' && config.timeTravelLocationId
            ? {
                timeTravelLocationId: config.timeTravelLocationId,
                ...(config.customTimeTravelLocation
                  ? { customTimeTravelLocation: config.customTimeTravelLocation }
                  : {}),
              }
            : {}),
          subcategoryId: subcat?.id,
          productReferenceImages: config.productReferenceImages,
          modelReferenceImage: config.modelImage,
          coStarReferenceImage: config.coStarImage,
          productReferenceImage: config.productImage,
          referenceLockMode: normalizeReferenceLockMode(config.referenceLockMode, category.id),
          ...(typeof raw.recommendedPanelCount === 'number'
            ? { recommendedPanelCount: raw.recommendedPanelCount }
            : typeof config.targetSceneCount === 'number'
            ? { recommendedPanelCount: config.targetSceneCount }
            : {}),
          ...(config.tropeArchetype || config.episodicConfig?.tropeArchetype
            ? { tropeArchetype: config.tropeArchetype || config.episodicConfig?.tropeArchetype }
            : {}),
          ...(config.cliffhangerStyle || config.episodicConfig?.cliffhangerStyle
            ? { cliffhangerStyle: config.cliffhangerStyle || config.episodicConfig?.cliffhangerStyle }
            : {}),
          ...(isEpisodicCategorySupported(category.id) &&
          ((config.episodicConfig?.totalEpisodes ?? 1) > 1 || raw.seriesBible)
            ? {
                episodicConfig: config.episodicConfig,
                seriesBible: normalizeSeriesBible(raw.seriesBible, {
                  categoryId: category.id,
                  title: raw.title || `${category.name} #${idx + 1}`,
                  hook: raw.hook,
                  premise: raw.premise,
                  conflict: raw.conflict,
                  ending: raw.ending,
                  suggestedLocation: raw.suggestedLocation,
                  totalEpisodes: config.episodicConfig?.totalEpisodes ?? 1,
                  tropeArchetype: config.episodicConfig?.tropeArchetype ?? 'auto',
                }),
              }
            : {}),
          viralMetrics: raw.viralMetrics && typeof raw.viralMetrics === 'object'
            ? {
                viralScore: Math.max(0, Math.min(100, Math.round(Number(raw.viralMetrics.viralScore) || 82))),
                hookScore: Math.max(0, Math.min(100, Math.round(Number(raw.viralMetrics.hookScore) || 84))),
                retentionScore: Math.max(0, Math.min(100, Math.round(Number(raw.viralMetrics.retentionScore) || 80))),
                visualFitScore: Math.max(0, Math.min(100, Math.round(Number(raw.viralMetrics.visualFitScore) || 83))),
              }
            : undefined,
          saved: false,
          createdAt: new Date().toISOString(),
        }));

        // Filter duplicates within this batch (preserve premise-faithful user-brief variants up to 0.90 Jaccard)
        const diverseAccepted = filterDiverseBatch(
          candidateIdeas,
          targetCount,
          config.additionalTheme?.trim() ? 0.9 : 0.65
        );

        // If filtering removed duplicates and left fewer than targetCount, pad with distinct angle variations
        if (diverseAccepted.length < targetCount) {
          const padNeed = targetCount - diverseAccepted.length;
          for (let p = 1; p <= padNeed; p++) {
            const angle = assignedAngles[(diverseAccepted.length + p - 1) % assignedAngles.length];
            const subcatItem = category.subcategories[(diverseAccepted.length + p) % category.subcategories.length] || subcat;
            const topicPrefix = config.additionalTheme ? `${config.additionalTheme}: ` : '';
            diverseAccepted.push({
              id: `idea_div_${Date.now()}_${p}_${Math.random().toString(36).substring(2, 6)}`,
              title: `${topicPrefix}${angle.name} — ${subcatItem.name}`,
              hook: `[Detik 0-3] ${angle.hookPattern}`,
              premise: `Eksplorasi ${angle.angleDescription} dalam konteks ${subcatItem.name}.`,
              synopsis: `Di latar dinamis, karakter menghadapi ${angle.conflictType.toLowerCase()} Alur bergerak cepat menuju twist yang tidak tertebak.`,
              storyBeats: [
                'Panel 1 [Hook 0-3d]: Kejadian tak terduga langsung menghentikan scroll penonton.',
                'Panel 2 [Konteks Lokasi]: Latar dan karakter utama terlihat jelas.',
                'Panel 3 [Interaksi Awal]: Karakter mulai merespons situasi di lokasi.',
                'Panel 4 [Detail Visual]: Sudut dekat menyorot reaksi atau objek kunci.',
                'Panel 5 [Twist Detik 8-12]: Kejutan di tengah video yang menahan retensi.',
                'Panel 6 [Eskalasi]: Situasi berkembang makin seru atau menegangkan.',
                'Panel 7 [Puncak/Klimaks]: Momen paling intens atau visual paling memukau.',
                'Panel 8 [Payoff/Loop]: Penyelesaian cerdas yang memancing diskusi komentar.',
              ],
              cameraMode: normalizeCameraMode(config.cameraMode || 'auto'),
              conflict: angle.conflictType,
              ending: 'Penyelesaian berkesan dengan payoff emosional autentik.',
              estimatedDuration: config.duration || '30-60s',
              visualStyle: config.visualStyle || 'cinematic_realistic',
              suggestedLocation: 'Latar natural seimbang sesuai kebutuhan adegan',
              localizationNotes: 'Dialog santai percakapan harian. Hindari karikatur atau simbol lokal berlebihan.',
              creativeRationale: `Menerapkan framework ${category.name} dengan pendekatan ${angle.name}.`,
              creativeFramework: config.creativeFramework || category.creativeFramework,
              hookStyle: config.hookStyle || category.hookStyle,
              globalGuidance:
                config.globalGuidance ||
                category.globalGuidance,
              categoryId: category.id,
              ...(config.additionalTheme?.trim()
                ? { userBrief: config.additionalTheme.trim() }
                : {}),
              ...(category.id === 'time-travel' && config.timeTravelLocationId
                ? {
                    timeTravelLocationId: config.timeTravelLocationId,
                    ...(config.customTimeTravelLocation
                      ? { customTimeTravelLocation: config.customTimeTravelLocation }
                      : {}),
                  }
                : {}),
              subcategoryId: subcatItem.id,
              saved: false,
              createdAt: new Date().toISOString(),
            });
          }
        }

        // Persist to Supabase ideas table and local history
        void saveIdeasToSupabase(diverseAccepted, config.projectId);

        return diverseAccepted;
    }
  } catch (err) {
    // Preserve offline fallback only in headless Node/test environments (no window)
    if (typeof window === 'undefined') {
      console.info('Node/test environment detected, utilizing Diverse Algorithmic Engine.', err);
    } else if (err instanceof Error && err.message && !/failed to fetch|networkerror|load failed/i.test(err.message)) {
      throw err;
    } else {
      throw new Error(
        'Gagal terhubung ke server AI (/api/generate). Periksa koneksi internet Anda atau coba beberapa saat lagi.'
      );
    }
  }

  // 4. Diverse Algorithmic Fallback (Dynamic combinatorial generation)
  await new Promise((resolve) => setTimeout(resolve, 500));

  const fallbackIdeas: ContentIdea[] = [];
  const duration: DurationRange = config.duration || '30-60s';
  const visualStyle: VisualStyle = config.visualStyle || 'cinematic_realistic';

  const settingsPool = [
    'Koridor kafe kontemporer dengan pencahayaan hangat',
    'Ruang kerja kreatif studio indie yang dinamis',
    'Stasiun komuter dan peron yang bergerak ritmis',
    'Teras rumah minimalis dengan suasana asri tenang',
    'Lab komputer kampus di waktu senja',
    'Pesisir tenang dengan hembusan angin alami',
  ];

  for (let i = 0; i < targetCount; i++) {
    const angle = assignedAngles[i % assignedAngles.length] || CREATIVE_DIMENSIONS[i % CREATIVE_DIMENSIONS.length];
    const subcatItem =
      config.subcategoryId && subcat
        ? subcat
        : category.subcategories[i % category.subcategories.length] || subcat;
    const setting = settingsPool[i % settingsPool.length];
    const topicHeading = config.additionalTheme ? `[${config.additionalTheme}] ` : '';

    const isAffiliateCat = category.id === 'affiliate-marketing';
    const cleanFocusTopic =
      config.additionalTheme?.trim() ||
      (subcatItem ? `${subcatItem.name} (${subcatItem.description})` : category.name);
    const newIdea: ContentIdea = {
      id: `idea_fallback_${Date.now()}_${i + 1}_${Math.random().toString(36).substring(2, 6)}`,
      title: isAffiliateCat
        ? `${topicHeading}Naskah Voiceover Promosi Produk #${i + 1}`
        : `${topicHeading}${category.name}: Sudut ${angle.name} #${i + 1}`,
      hook: isAffiliateCat
        ? `Serius, baru nemu ${cleanFocusTopic} yang detail aslinya serapi dan senyaman ini pas dipakai.`
        : `[Detik 0-3] "${angle.hookPattern}"`,
      premise: isAffiliateCat
        ? `Penjelasan detail keunggulan bahan, tampilan asli, kenyamanan pakai, dan alasan wajib punya ${cleanFocusTopic}.`
        : `Pendekatan ${angle.angleDescription.toLowerCase()} menguji ${angle.conflictType.toLowerCase()}`,
      synopsis: isAffiliateCat
        ? `Serius, lihat dulu deh detail asli ${cleanFocusTopic} ini dari dekat. Warnanya elegan, bahannya terasa halus dan adem saat dipakai seharian tanpa terasa gerah. Bagian detail dan jahitannya dikerjakan rapi banget, jadi kelihatan mewah waktu dipakai ke acara spesial maupun aktivitas harian. Potongannya juga jatuh manis dan bikin tampilan makin percaya diri. Kalau lagi cari produk yang kualitasnya beneran rapi dan awet dipakai lama, langsung cek keranjang kuning sebelum kehabisan ya.`
        : `Di ${setting.toLowerCase()}, tokoh utama terlibat dalam situasi tak terduga. ${category.creativeFramework.split('.')[0]}. Keadaan berkembang cepat menuju resolusi tak terduga yang memuaskan penonton.`,
      storyBeats: isAffiliateCat
        ? [
            `[0-2d · Hook Produk]: "Serius, baru nemu ${cleanFocusTopic} yang detailnya serapi ini."`,
            '[2-4d · Warna & Kesan Pertama]: "Warnanya elegan dan tampilan aslinya beneran kelihatan mewah."',
            '[4-6d · Detail Bahan]: "Bahannya lembut, adem di kulit, dan nyaman banget dipakai lama."',
            '[6-8d · Kerapian Detail]: "Lihat deh bagian motif sama jahitannya, semuanya dikerjakan rapi banget."',
            '[8-10d · Potongan & Fitur]: "Potongannya pas di badan dan fungsional dipakai gerak seharian."',
            '[10-12d · Bukti Pemakaian]: "Begitu dipakai langsung terasa ringan, jatuh rapi, dan bikin makin pede."',
            '[12-13d · Fleksibilitas Acara]: "Cocok banget dipakai untuk kondangan, kerja, atau acara keluarga."',
            '[13-14d · Jawaban Ragu]: "Aslinya beneran worth it dan gak mengecewakan dibanding fotonya."',
            '[14-15d · Ajakan Checkout]: "Yuk langsung cek keranjang kuning sekarang sebelum stoknya habis."',
          ]
        : [
            `Panel 1 [Hook 0-3d]: ${angle.hookPattern}`,
            `Panel 2 [Eksplorasi Latar]: Suasana ${setting.toLowerCase()} diperlihatkan hidup.`,
            'Panel 3 [Mulai Interaksi]: Karakter utama berinteraksi langsung dengan situasi atau orang sekitar.',
            'Panel 4 [Reaksi Dekat]: Ekspresi spontan dan detail unik lokasi.',
            'Panel 5 [Twist Detik 8-12]: Kejadian tak terduga membalikkan ekspektasi awal.',
            'Panel 6 [Eskalasi]: Taruhan emosional atau kelucuan meningkat.',
            'Panel 7 [Puncak/Klimaks]: Momen konfrontasi atau visual paling memukau.',
            'Panel 8 [Penutup/Loop]: Payoff berkesan yang memicu share & komentar.',
          ],
      cameraMode: normalizeCameraMode(config.cameraMode || 'auto'),
      conflict: angle.conflictType,
      ending: 'Penyelesaian emosional autentik yang memicu diskusi di kolom komentar.',
      estimatedDuration: duration,
      visualStyle,
      suggestedLocation: setting,
      localizationNotes:
        config.contextProfile?.targetMarket === 'Indonesia'
          ? 'Dialog santai percakapan harian. Hindari karikatur atau simbol lokal berlebihan.'
          : 'Gaya universal tanpa stereotip geografis.',
      creativeRationale: `Menerapkan framework ${category.name} dengan dimensi kreatif ${angle.name}.`,
      trendEvidence: config.trendApproach === 'trend_first'
        ? 'Format hook tervalidasi dari pola retensi tinggi short-form.'
        : undefined,
      ...(config.additionalTheme?.trim() ? { userBrief: config.additionalTheme.trim() } : {}),
      categoryId: category.id,
      subcategoryId: subcatItem.id,
      subcatName: subcatItem.name,
      subcatDescription: subcatItem.description,
      ...(config.tropeArchetype || config.episodicConfig?.tropeArchetype
        ? { tropeArchetype: config.tropeArchetype || config.episodicConfig?.tropeArchetype }
        : {}),
      ...(config.cliffhangerStyle || config.episodicConfig?.cliffhangerStyle
        ? { cliffhangerStyle: config.cliffhangerStyle || config.episodicConfig?.cliffhangerStyle }
        : {}),
      ...(isEpisodicCategorySupported(category.id) && (config.episodicConfig?.totalEpisodes ?? 1) > 1
        ? {
            episodicConfig: config.episodicConfig,
            seriesBible: normalizeSeriesBible(null, {
              categoryId: category.id,
              title: `${topicHeading}${category.name}: Sudut ${angle.name} #${i + 1}`,
              hook: `[Detik 0-3] "${angle.hookPattern}"`,
              premise: `Pendekatan ${angle.angleDescription.toLowerCase()} menguji ${angle.conflictType.toLowerCase()}`,
              conflict: angle.conflictType,
              ending: 'Penyelesaian emosional autentik yang memicu diskusi di kolom komentar.',
              suggestedLocation: setting,
              totalEpisodes: config.episodicConfig?.totalEpisodes ?? 1,
              tropeArchetype: config.episodicConfig?.tropeArchetype ?? 'auto',
            }),
          }
        : {}),
      saved: false,
      createdAt: new Date().toISOString(),
    };

    fallbackIdeas.push(newIdea);
  }

  // Persist to Supabase ideas table and local history
  void saveIdeasToSupabase(fallbackIdeas, config.projectId);

  return fallbackIdeas;
}

/**
 * Strips duplicate Base64 image strings from an `idea` object and deduplicates `productReferenceImages`
 * before transmitting over HTTP to `/api/generate`, cutting request body size by ~67-75% and preventing
 * Vercel 413 payload limits while keeping explicit `modelImage`, `coStarImage`, and `productImage` slots intact.
 */
export function buildDeduplicatedStoryRequestImages(params: {
  idea: ContentIdea;
  productImage?: string;
  modelImage?: string;
  coStarImage?: string;
}): {
  slimIdea: ContentIdea;
  extraProductReferenceImages?: string[];
} {
  const { idea, productImage, modelImage, coStarImage } = params;
  const slimIdea: ContentIdea = { ...idea };
  delete slimIdea.modelReferenceImage;
  delete slimIdea.coStarReferenceImage;
  delete slimIdea.productReferenceImage;
  delete slimIdea.productReferenceImages;

  const explicitSlots = new Set([productImage, modelImage, coStarImage].filter(Boolean));
  const extraRefs = Array.from(
    new Set(
      (idea?.productReferenceImages || []).filter(
        (img): img is string => Boolean(img) && !explicitSlots.has(img)
      )
    )
  );

  return {
    slimIdea,
    ...(extraRefs.length > 0 ? { extraProductReferenceImages: extraRefs } : {}),
  };
}

/**
 * Generates Story Treatment, Character Bible, World Bible, and exact scene count storyboard.
 */
export async function developStoryFromIdea(
  idea: ContentIdea,
  targetSceneCount?: number,
  targetModel: string = 'universal-neutral',
  dialogLanguage: string = 'indonesian',
  options?: DevelopStoryOptions
): Promise<{
  characters: CharacterBible[];
  worldBible: WorldBible;
  scenes: Scene[];
  imagePromptJson: StoryboardImagePromptJSON;
  videoPromptJson: StoryboardVideoPromptJSON;
  planSummary: string[];
  validationReport: StoryboardValidationReport;
  publishingPack?: PublishingPack;
  includedImageRender?: boolean;
  bundleRenderToken?: string;
}> {
  const projectId = `proj_${Date.now()}`;
  const isAdOrAffiliate =
    options?.storyboardType === 'ad' ||
    idea.storyboardType === 'ad' ||
    idea.categoryId === 'affiliate-marketing' ||
    idea.categoryId === 'product-story';
  const resolvedStyleId = options?.visualStyle || idea.visualStyle || 'cinematic_realistic';
  const resolvedStyleSpec = getVisualStyleById(resolvedStyleId);
  const resolvedStyleNeg = getStyleNegativePrompt(resolvedStyleSpec.id);
  const resolvedCategoryNeg = getCategoryNegativePrompt(idea.categoryId);
  const isKidsAnimationCategory = idea.categoryId === 'kids-animation';
  const isMicrodramaCategory = idea.categoryId === 'microdrama';
  const defaultSceneCount = isAdOrAffiliate ? 9 : 8;
  const effectiveCount =
    typeof options?.targetSceneCount === 'number' && options.targetSceneCount >= 1
      ? options.targetSceneCount
      : targetSceneCount && targetSceneCount >= 1
      ? targetSceneCount
      : defaultSceneCount;
  const effectiveDuration = options?.duration || idea.estimatedDuration || (isAdOrAffiliate ? '15s' : '15s');
  const effectiveDurationSeconds = parseDurationSeconds(effectiveDuration, isAdOrAffiliate ? 10 : 15);
  const effectiveModelImage = options?.modelImage || idea?.modelReferenceImage || undefined;
  const effectiveCoStarImage = options?.coStarImage || idea?.coStarReferenceImage || undefined;
  const effectiveProductImage = options?.productImage || idea?.productReferenceImage || undefined;
  const effectiveEpisodicConfig = options?.episodicConfig || idea?.episodicConfig || undefined;
  const effectiveLockMode = normalizeReferenceLockMode(
    options?.referenceLockMode || idea?.referenceLockMode,
    idea?.categoryId
  );
  const effectiveRefImages = [
    effectiveProductImage,
    effectiveModelImage,
    effectiveCoStarImage,
    ...(idea?.productReferenceImages || []),
  ].filter(Boolean) as string[];
  const ideaWithEffectiveDuration: ContentIdea = {
    ...idea,
    estimatedDuration: formatDurationPreset(effectiveDurationSeconds) as DurationRange,
    modelReferenceImage: effectiveModelImage,
    coStarReferenceImage: effectiveCoStarImage,
    productReferenceImage: effectiveProductImage,
    referenceLockMode: effectiveLockMode,
  };
  const includeVoiceoverInVideo = shouldIncludeVoiceoverInVideo({
    categoryId: idea.categoryId,
    contextProfile: { dialogLanguage: dialogLanguage as any } as any,
    includeVoiceoverInVideo: options?.includeVoiceoverInVideo,
  });

  // 1. Try calling the secure backend proxy
  try {
    const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
    const currentLang = typeof window !== 'undefined' ? useLanguageStore.getState().language : 'id';
    const { data: { session: storySession } } = typeof window !== 'undefined'
      ? await supabase.auth.getSession()
      : { data: { session: null } };
    const storyAuthHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (storySession?.access_token) {
      storyAuthHeaders.Authorization = `Bearer ${storySession.access_token}`;
    }
    const { slimIdea, extraProductReferenceImages } = buildDeduplicatedStoryRequestImages({
      idea,
      productImage: effectiveProductImage,
      modelImage: effectiveModelImage,
      coStarImage: effectiveCoStarImage,
    });
    const resolvedCustomTopic = (options?.customTopic || idea?.userBrief || '').trim();
    const storyCatObj = getCategoryById(idea.categoryId, 'id') || getCategoryById(idea.categoryId);
    const resolvedSubcatId = options?.subcategoryId || idea?.subcategoryId || '';
    const resolvedSubcatObj =
      storyCatObj?.subcategories?.find((s) => s.id === resolvedSubcatId) ||
      storyCatObj?.subcategories?.[0];
    const resolvedSubcatName = options?.subcatName || idea?.subcatName || resolvedSubcatObj?.name || '';
    const resolvedSubcatDesc =
      options?.subcatDescription || idea?.subcatDescription || resolvedSubcatObj?.description || '';
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: storyAuthHeaders,
      body: JSON.stringify({
        action: 'develop_story',
        customApiKey: admin?.openAiApiKey || undefined,
        payload: {
          model: admin?.defaultModel || 'gpt-6.1-terra',
          temperature: admin?.temperature || 0.7,
          idea: slimIdea,
          targetSceneCount: effectiveCount,
          targetModel: options?.targetModel || targetModel || idea.targetModel || 'universal-neutral',
          dialogLanguage,
          uiLanguage: currentLang,
          platform: options?.platform || idea.platform,
          aspectRatio: options?.aspectRatio,
          visualStyle: options?.visualStyle || idea.visualStyle,
          duration: options?.duration || idea.estimatedDuration,
          storyboardType: options?.storyboardType || idea.storyboardType,
          productBrandName: options?.productBrandName || idea.productBrandName,
          targetAudience: options?.targetAudience || idea.targetAudience,
          customTopic: resolvedCustomTopic || undefined,
          subcategoryId: resolvedSubcatId || undefined,
          subcatName: resolvedSubcatName || undefined,
          subcatDescription: resolvedSubcatDesc || undefined,
          productImage: effectiveProductImage,
          modelImage: effectiveModelImage,
          coStarImage: effectiveCoStarImage,
          referenceLockMode: effectiveLockMode,
          ...(effectiveEpisodicConfig ? { episodicConfig: effectiveEpisodicConfig } : {}),
          ...(options?.tropeArchetype || idea?.tropeArchetype || effectiveEpisodicConfig?.tropeArchetype
            ? {
                tropeArchetype:
                  options?.tropeArchetype || idea?.tropeArchetype || effectiveEpisodicConfig?.tropeArchetype,
              }
            : {}),
          ...(options?.cliffhangerStyle || idea?.cliffhangerStyle || effectiveEpisodicConfig?.cliffhangerStyle
            ? {
                cliffhangerStyle:
                  options?.cliffhangerStyle || idea?.cliffhangerStyle || effectiveEpisodicConfig?.cliffhangerStyle,
              }
            : {}),
          ...(idea?.categoryId === 'time-travel' && (options?.timeTravelLocationId || idea?.timeTravelLocationId)
            ? {
                timeTravelLocationId: options?.timeTravelLocationId || idea?.timeTravelLocationId,
                ...(options?.customTimeTravelLocation || idea?.customTimeTravelLocation
                  ? {
                      customTimeTravelLocation:
                        options?.customTimeTravelLocation || idea?.customTimeTravelLocation,
                    }
                  : {}),
              }
            : {}),
          ...(extraProductReferenceImages ? { productReferenceImages: extraProductReferenceImages } : {}),
          creativeFramework: options?.creativeFramework || idea?.creativeFramework,
          hookStyle: options?.hookStyle || idea?.hookStyle,
          globalGuidance: options?.globalGuidance || idea?.globalGuidance,
          visualGuidance:
            getCategoryById(idea?.categoryId || '')?.visualGuidance,
          customDirective:
            getCategoryById(idea?.categoryId || '')?.customDirective,
          includeVoiceoverInVideo,
          dialogueMode: options?.dialogueMode || idea?.dialogueMode || 'auto',
          dialoguePsychology: options?.dialoguePsychology || idea?.dialoguePsychology || 'auto',
          cameraMode: normalizeCameraMode(options?.cameraMode || idea?.cameraMode || 'auto'),
          ...(options?.panelMode ? { panelMode: options.panelMode } : {}),
          ...(typeof options?.singleSceneOnly === 'boolean' ? { singleSceneOnly: options.singleSceneOnly } : {}),
          ...(typeof options?.bundleImageRender === 'boolean' ? { bundleImageRender: options.bundleImageRender } : {}),
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(
        errBody?.message || errBody?.error || `Server storyboard error (HTTP ${res.status}).`
      );
    }

    if (res.ok) {
      const data = await res.json();
      if (!data.success || !data.package) {
        throw new Error(data?.message || data?.error || 'Server tidak mengembalikan paket storyboard.');
      }
      if (data.success && data.package) {
        if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
          useSubscriptionStore.getState().syncCreditsBalance(data.newBalance, 'develop_story', data.creditsCost ?? 3);
        }
        const pkg = data.package;
        // Support both pkg.characters (array) and legacy pkg.character (single object)
        const rawChars = Array.isArray(pkg.characters) && pkg.characters.length > 0
          ? pkg.characters
          : pkg.character
            ? [pkg.character]
            : [];
        const char = rawChars[0] || {};
        const wb = pkg.worldBible || {};
        const rawScenes = Array.isArray(pkg.scenes) ? pkg.scenes : [];

        const mapChar = (c: any, idx: number): CharacterBible => ({
          id: `char_${Date.now()}_${idx + 1}`,
          projectId,
          name: c.name || (idx === 0 ? 'Protagonis Utama' : `Karakter ${idx + 1}`),
          ...(Number.isFinite(Number(c.age)) && Number(c.age) > 0
            ? { age: Math.round(Number(c.age)) }
            : {}),
          role: c.role || (idx === 0 ? 'Protagonis Utama' : 'Protagonis Pendukung'),
          appearance: c.appearance || 'Karakter utama dengan penampilan khas.',
          clothing: c.clothing || 'Kostum kanonis karakter.',
          personality: c.personality || 'Ekspresif dan berkarakter kuat.',
          voiceStyle: c.voiceStyle || 'Bicara alami dan ekspresif.',
          ...(idx === 0 && effectiveModelImage
            ? { photoReference: effectiveModelImage }
            : idx === 1 && effectiveCoStarImage
            ? { photoReference: effectiveCoStarImage }
            : {}),
          consistencyAnchors: Array.isArray(c.consistencyAnchors)
            ? c.consistencyAnchors
            : [`Karakter ${idx + 1} kanonis`, 'Kostum konsisten antar panel'],
          ...(typeof c.englishAnchor === 'string' && c.englishAnchor.trim()
            ? { englishAnchor: c.englishAnchor.trim() }
            : idx === 0 && typeof pkg.imagePromptJson?.global_consistency?.anchor_description === 'string'
            ? { englishAnchor: pkg.imagePromptJson.global_consistency.anchor_description }
            : {}),
        });

        const parsedCharacters: CharacterBible[] = rawChars.length > 0
          ? rawChars.map(mapChar)
          : [mapChar({}, 0)];
        const character = parsedCharacters[0];

        const worldBible: WorldBible = {
          id: `wb_${Date.now()}`,
          projectId,
          name: wb.name || `${idea.title} Universe`,
          environmentType: wb.environmentType || 'mixed',
          description: wb.description || idea.synopsis,
          ...(typeof wb.englishEnvironment === 'string' && wb.englishEnvironment.trim()
            ? { englishEnvironment: wb.englishEnvironment.trim() }
            : {}),
          timeOfDay: wb.timeOfDay || 'Sore hari (Golden hour)',
          weather: wb.weather || 'Cerah sejuk',
          props: Array.isArray(wb.props) ? wb.props : ['Kamera ponsel', 'Buku saku'],
          rules: Array.isArray(wb.rules)
            ? wb.rules
            : ['Pencahayaan natural sinematik', 'Kostum konsisten antar scene'],
          moodAndTone: wb.moodAndTone || 'Cinematic, suspenseful, authentic',
          colorPalette: Array.isArray(wb.colorPalette)
            ? wb.colorPalette
            : ['#0A0A0E', '#F59E0B', '#27272A', '#E4E4E7'],
        };

        // Microdrama dialogue is one utterance with 1–4 short sentences per panel (9–22 words).
        // The old 10-word sanitize cap silently truncated it, so TTS read a different script
        // than the generated storyboard. Keep the full speaker-prefixed line for microdrama.
        const mapSceneDialogueForClient = (rawScene: any): string | undefined => {
          const rawDialogue = String(rawScene?.dialogue || '').trim();
          if (isMicrodramaCategory) {
            if (!rawDialogue) return '';
            return (
              sanitizeVoiceoverLine(rawDialogue, 100000, { preserveSpeakerPrefix: true }) ||
              rawDialogue
            );
          }
          return includeVoiceoverInVideo
            ? sanitizeVoiceoverLine(rawScene?.dialogue, 10) || rawScene?.dialogue
            : undefined;
        };
        const mapSceneNarrationForClient = (rawScene: any): string | undefined => {
          if (isMicrodramaCategory) return '';
          return includeVoiceoverInVideo
            ? sanitizeVoiceoverLine(rawScene?.narration, 12) || rawScene?.narration
            : undefined;
        };

        const scenes: Scene[] = rawScenes.map((s: any, idx: number): Scene => ({
          id: `scene_${Date.now()}_${idx + 1}`,
          projectId,
          sceneNumber: idx + 1,
          beatTitle: s.beatTitle || `Scene ${idx + 1}: Story Beat`,
          purpose: s.purpose || 'Memajukan alur narasi dengan visual menarik',
          summary: s.summary || s.characterActions || 'Adegan utama berlangsung.',
          location: {
            environmentType: s.location?.environmentType || 'urban',
            description: s.location?.description || 'Interior kontemporer dengan pencahayaan alami',
            timeOfDay: s.location?.timeOfDay || 'Golden hour',
            weather: s.location?.weather || 'Cerah',
          },
          characterActions: s.characterActions || `${character.name} mengamati situasi di sekelilingnya.`,
          props: Array.isArray(s.props) ? s.props : ['Perangkat digital'],
          dialogue: mapSceneDialogueForClient(s),
          narration: mapSceneNarrationForClient(s),
          camera: {
            shot: s.camera?.shot || 'Medium Close-Up',
            angle: s.camera?.angle || 'Eye-level',
            movement: s.camera?.movement || 'Slow push in',
            framing: s.camera?.framing || 'Rule of thirds',
          },
          lighting: s.lighting || 'Warm key light, subtle rim light',
          continuityAnchors: Array.isArray(s.continuityAnchors)
            ? s.continuityAnchors
            : character.consistencyAnchors,
          imagePrompt:
            s.imagePrompt ||
            `Cinematic photorealistic still frame of ${character.name}, ${character.appearance}, wearing ${character.clothing}. High production quality 8k shot.`,
          videoPrompt:
            s.videoPrompt ||
            `Cinematic tracking shot. Camera glides smoothly around subject. Photorealistic motion blur, high frame rate smoothness.`,
          negativePrompt: s.negativePrompt
            ? resolvedCategoryNeg && !s.negativePrompt.toLowerCase().includes(resolvedCategoryNeg.split(',')[0].trim().toLowerCase())
              ? `${s.negativePrompt}, ${resolvedCategoryNeg}`
              : s.negativePrompt
            : `${resolvedStyleNeg}, blurry, distorted facial features, extra limbs, watermark${resolvedCategoryNeg ? `, ${resolvedCategoryNeg}` : ''}`,
          locked: false,
          action: s.action || s.characterActions,
          ...(typeof s.englishAction === 'string' && s.englishAction.trim()
            ? { englishAction: s.englishAction.trim() }
            : typeof pkg.imagePromptJson?.panels?.[idx]?.action === 'string'
            ? { englishAction: pkg.imagePromptJson.panels[idx].action }
            : {}),
          reaction: s.reaction,
          timeHint: s.timeHint || s.time_hint,
          keyObject: s.keyObject || s.key_object,
          emotion: s.emotion,
          ...(includeVoiceoverInVideo
            ? (() => {
                const rawVoForTag = isMicrodramaCategory
                  ? s.dialogue || ''
                  : s.voiceoverLine || s.voiceover || s.dialogue || s.narration || '';
                const cleanSceneVo = isMicrodramaCategory
                  ? ''
                  : sanitizeVoiceoverLine(rawVoForTag, 10);
                const hasSpokenSpeech = isMicrodramaCategory
                  ? Boolean(String(s.dialogue || '').trim())
                  : Boolean(cleanSceneVo);
                const resolvedVoiceTag = normalizeSceneVoiceTag(
                  s.voiceTag || s.voice_tag || extractLeadingVoiceTag(rawVoForTag).voiceTag,
                  { hasSpeech: hasSpokenSpeech }
                );
                return {
                  ...(resolvedVoiceTag ? { voiceTag: resolvedVoiceTag } : {}),
                  // Microdrama has no narrator/voiceover field: all speech stays in `dialogue`.
                  voiceoverLine: isMicrodramaCategory
                    ? ''
                    : sanitizeVoiceoverLine(s.voiceoverLine || s.voiceover, 10),
                };
              })()
            : { voiceoverLine: '' }),
          ...(isMicrodramaCategory
            ? {
                dialogueSpeaker:
                  s.dialogueSpeaker || s.dialogue_speaker || '',
                dialogueIntent:
                  s.dialogueIntent || s.dialogue_intent || '',
                dialogueRespondsTo:
                  s.dialogueRespondsTo || s.dialogue_responds_to || '',
                visibleCharacters: Array.isArray(s.visibleCharacters)
                  ? s.visibleCharacters
                  : [],
                silentBeatReason: s.silentBeatReason || '',
              }
            : {}),
        }));

        // Mock project representation to compute or validate FlowStoryboard package
        const mockProject: Project = {
          id: projectId,
          userId: 'owner',
          name: idea.title,
          categoryId: idea.categoryId,
          includeVoiceoverInVideo,
          contextProfile: {
            id: 'profile',
            name: 'Indonesia Natural',
            targetMarket: 'Indonesia',
            environment: 'urban',
            visualStyle: idea.visualStyle,
            dialogLanguage: dialogLanguage as any,
            captionLanguage: 'id',
            promptLanguage: 'en',
            localization: {
              region: 'Indonesia',
              culturalNotes: [],
              namingConvention: 'indonesian_common',
              currency: 'IDR',
              typicalLandscapes: [],
            },
            preset: 'indonesia_natural',
          },
          selectedIdea: ideaWithEffectiveDuration,
          characters: parsedCharacters,
          worldBible,
          scenes,
          modelReferenceImage: effectiveModelImage,
          coStarReferenceImage: effectiveCoStarImage,
          productReferenceImage: effectiveProductImage,
          referenceLockMode: effectiveLockMode,
          productReferenceImages: effectiveRefImages.length > 0 ? effectiveRefImages : undefined,
          status: 'draft',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const imagePromptJson: StoryboardImagePromptJSON =
          pkg.imagePromptJson && Array.isArray(pkg.imagePromptJson.panels)
            ? pkg.imagePromptJson
            : generateStoryboardImageJson(mockProject);

        const rawVideoPromptJson: StoryboardVideoPromptJSON =
          pkg.videoPromptJson && Array.isArray(pkg.videoPromptJson.timeline)
            ? pkg.videoPromptJson
            : generateStoryboardVideoJson(mockProject, imagePromptJson, { includeVoiceover: includeVoiceoverInVideo });

        const voSyncedVideoJson: StoryboardVideoPromptJSON = applyVoiceoverModeToVideoJson(
          rawVideoPromptJson,
          mockProject,
          includeVoiceoverInVideo
        );

        const panelCountForSync =
          imagePromptJson.grid_layout?.total_panels ||
          scenes.length ||
          (isAdOrAffiliate ? 9 : 8);
        const videoPromptJson: StoryboardVideoPromptJSON = synchronizeVideoJsonDuration(
          voSyncedVideoJson,
          effectiveDurationSeconds,
          panelCountForSync
        );

        const validationReport: StoryboardValidationReport = validateStoryboardPackage(
          imagePromptJson,
          videoPromptJson
        );

        const rawPlanSummary: string[] = Array.isArray(pkg.planSummary)
          ? pkg.planSummary
          : [
              `Visual Style: ${idea.visualStyle.replace(/_/g, ' ')} | Aspect Ratio: ${imagePromptJson.aspect_ratio || '9:16'}`,
              `Narrative Arc: ${panelCountForSync}-Panel cinematic contact sheet with high-retention hook`,
              `Typography: Minimal premium typography (max 3 placements)`,
              `Audio & VO: ${effectiveDurationSeconds}.0s total runtime, ~50% VO coverage`,
            ];
        const planSummary = synchronizePlanSummaryDuration(rawPlanSummary, effectiveDurationSeconds);

        const publishingPack: PublishingPack | undefined = PILOT_VIRAL_CATEGORY_IDS.has(idea.categoryId)
          ? pkg.publishingPack && pkg.publishingPack.viralTitle
            ? {
                viralTitle: String(pkg.publishingPack.viralTitle),
                hookOverlay3s: String(pkg.publishingPack.hookOverlay3s || ''),
                caption: String(pkg.publishingPack.caption || ''),
                hashtags: Array.isArray(pkg.publishingPack.hashtags)
                  ? pkg.publishingPack.hashtags.map(String)
                  : [],
                loopCue: String(pkg.publishingPack.loopCue || ''),
              }
            : buildPublishingPackFallback(idea, scenes, dialogLanguage)
          : undefined;

        if (scenes.length > 0) {
          return {
            characters: parsedCharacters,
            worldBible,
            scenes,
            imagePromptJson,
            videoPromptJson,
            planSummary,
            validationReport,
            publishingPack,
            includedImageRender: Boolean(data.includedImageRender),
            ...(typeof data.bundleRenderToken === 'string' && data.bundleRenderToken
              ? { bundleRenderToken: data.bundleRenderToken }
              : {}),
          };
        }
        throw new Error('Paket storyboard dari server kosong (tidak ada scene).');
      }
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err || '');
    if (isMicrodramaCategory) {
      // Never fabricate a microdrama storyboard from summaries. The old local fallback turned
      // the premise/title into fake "dialogue", so the TTS script could not match the final
      // storyboard image. Surface the real server error and let the creator retry instead.
      console.info('Backend story develop proxy failed for microdrama; refusing synthetic fallback.', err);
      throw new Error(
        `Gagal menyusun storyboard Microdrama dari server. Storyboard sintetis tidak dibuat. ${detail || 'Silakan coba lagi.'}`.trim()
      );
    }
    console.info('Backend story develop proxy offline, utilizing Algorithmic Context Engine.', err);
  }

  if (isMicrodramaCategory) {
    throw new Error('Gagal menyusun storyboard Microdrama dari server. Storyboard sintetis tidak dibuat. Silakan coba lagi.');
  }

  // 2. Deterministic Algorithmic Fallback — derive characters from idea data, not hardcoded names

  // --- Idea-derived character extraction for fallback ---
  const multiCharSeparators = /\b(dan|and|&|bersama|with|vs|versus)\b/i;
  const hasMultiCharTitle = multiCharSeparators.test(idea.title || '');
  const ideaCombinedText = `${idea.hook || ''} ${idea.premise || ''} ${idea.synopsis || ''}`;
  // Label UI ("Tema Pilihan: ...") bukan bagian cerita: buang sebelum menebak nama.
  const storySourceText = stripThemeLabel(
    [idea.title, idea.hook, idea.premise, idea.synopsis].filter(Boolean).join(' ')
  );
  const mentionsCanonicalAnimals = /(gajah|elephant|bebek|duck)/i.test(`${idea.title || ''} ${ideaCombinedText}`);

  // Build appearance snippet from hook or synopsis
  const ideaHookSnippet = (idea.hook || idea.synopsis || idea.title || '').slice(0, 140);

  // Canonical anchors derived from synopsis sentences
  const synopsisSentences = (idea.synopsis || '').split(/[.!?]+/).filter(Boolean).map((s: string) => s.trim());
  const ideaAnchors: string[] = synopsisSentences.slice(0, 3).length > 0
    ? synopsisSentences.slice(0, 3)
    : [`${idea.title} — karakter kanonis`, 'Visual konsisten antar panel', 'Kostum dan warna tetap sama'];

  // Extract character names: 1) from title if multi-char separator, 2) capitalized nouns mid-text in hook/premise/synopsis
  let charNamesFromIdea: string[] = [];
  if (hasMultiCharTitle) {
    const parts = stripThemeLabel(idea.title || '').split(/\b(dan|and|&|bersama|vs|versus)\b/i);
    charNamesFromIdea = parts.filter((_: string, i: number) => i % 2 === 0).map((p: string) => p.trim()).filter(Boolean);
  }
  if (charNamesFromIdea.length < 2) {
    const stopWords = new Set(['Detik', 'Panel', 'Saat', 'Ketika', 'Namun', 'Tetapi', 'Karena', 'Untuk', 'Dengan', 'Yang', 'Dari', 'Pada', 'Dalam', 'Jika', 'Apakah', 'Bagaimana', 'Mereka', 'Kami', 'Kita', 'Saya', 'Aku', 'Dia', 'Ini', 'Itu', 'Taman', 'Sudut', 'Gunakan', 'Bahasa', 'Indonesia', 'English', 'Scene', 'Hook', 'Premis', 'Sinopsis', 'Usahanya', 'Permintaan', 'Susunan', 'Cerita', 'Tema', 'Pilihan', 'Keadilan', 'Sosial', 'Karma', 'Instan', 'Orang', 'Dunia', 'Hidup', 'Cinta', 'Keluarga', 'Kerja', 'Uang', 'Malam', 'Pagi', 'Hari']);
    const candidateMatches = storySourceText.match(/\b[A-Z][a-z]{2,}\b/g) || [];
    const counts = new Map<string, number>();
    for (const word of candidateMatches) {
      if (!stopWords.has(word)) {
        counts.set(word, (counts.get(word) || 0) + 1);
      }
    }
    const frequentNames = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([w]) => w);
    for (const name of frequentNames) {
      if (!charNamesFromIdea.includes(name)) charNamesFromIdea.push(name);
      if (charNamesFromIdea.length >= 2) break;
    }
  }

  if (charNamesFromIdea.length < 2) {
    const roleNames: Array<[RegExp, string]> = [
      [/\bpelayan|waitress\b/i, 'Pelayan'],
      [/\bbos|boss|atasan\b/i, 'Bos'],
      [/\binvestor\b/i, 'Investor'],
      [/\bceo|direktur\b/i, 'CEO'],
      [/\bmanajer|manager\b/i, 'Manajer'],
      [/\bkaryawan\b/i, 'Karyawan'],
      [/\bguru\b/i, 'Guru'],
      [/\bpolisi\b/i, 'Polisi'],
      [/\bibu\b/i, 'Ibu'],
      [/\bayah\b/i, 'Ayah'],
      [/\bkakak\b/i, 'Kakak'],
      [/\badik\b/i, 'Adik'],
      [/\bnenek\b/i, 'Nenek'],
      [/\bdokter\b/i, 'Dokter'],
      [/\bpetani\b/i, 'Petani'],
      [/\bojol|ojek\b/i, 'Ojol'],
      [/\bkurir\b/i, 'Kurir'],
    ];
    for (const [pattern, label] of roleNames) {
      if (charNamesFromIdea.includes(label)) continue;
      if (pattern.test(storySourceText)) charNamesFromIdea.push(label);
      if (charNamesFromIdea.length >= 2) break;
    }
  }
  if (charNamesFromIdea.length === 0) charNamesFromIdea = ['Tokoh Utama'];
  if (charNamesFromIdea.length === 1) charNamesFromIdea.push('Lawan Bicara');

  const isStickmanCategory = idea.categoryId === 'stickman';
  const isKidsOrAnimal = isKidsAnimationCategory || idea.categoryId === 'animal-pet' || idea.categoryId === 'relatable-animated';

  const FALLBACK_WARDROBES = [
    'Kemeja linen krem, celana chino coklat muda, dan sepatu putih',
    'Blazer navy terstruktur, blouse putih, dan celana hitam',
    'Kaos oversize abu, jaket denim, dan sneakers hitam',
    'Hoodie hijau zaitun, cargo pants, dan sepatu kanvas',
  ];
  const FALLBACK_VOICES = [
    'Suara hangat dan tegas, tempo bicara natural seperti orang mengobrol.',
    'Suara lebih ringan dan reaktif, sering berhenti untuk berpikir.',
    'Suara tenang dengan jeda pendek sebelum menjawab.',
  ];
  const buildFallbackChar = (name: string, role: string, idx: number): CharacterBible => {
    const clothing = isKidsOrAnimal
      ? 'Natural animal/animated character matching the story description, zero random human clothes.'
      : isStickmanCategory
        ? 'Minimalist stick silhouette, no textures or human clothes.'
        : FALLBACK_WARDROBES[idx % FALLBACK_WARDROBES.length];
    return {
      id: `char_${Date.now()}_${idx + 1}`,
      projectId,
      name,
      age: isKidsOrAnimal ? 4 : isStickmanCategory ? 20 : idx === 0 ? 28 : 34,
      gender: isKidsOrAnimal ? 'Karakter Hewan/Animasi' : isStickmanCategory ? 'Minimalist Stickman Figure' : 'Karakter Utama',
      appearance: `${ideaHookSnippet || `Karakter "${name}" dari cerita "${idea.title}".`} Peran: ${role}.`,
      clothing,
      personality: `${(idea.premise || idea.synopsis || '').slice(0, 100) || 'Ekspresif dan berkarakter kuat.'} Sikap: ${idx === 0 ? 'dominan dan langsung' : 'reaktif dan penuh curiga'}.`,
      role,
      backstory: `Karakter dari cerita "${idea.title}": ${(idea.premise || idea.synopsis || '').slice(0, 120)}`,
      voiceStyle: isKidsOrAnimal
        ? 'Suara imut ekspresif khas animasi anak, ceria dan hangat.'
        : isStickmanCategory
          ? 'Dialog singkat tajam dipadu SFX kartun.'
          : FALLBACK_VOICES[idx % FALLBACK_VOICES.length],
      consistencyAnchors: [...ideaAnchors.slice(0, 2), `Wardrobe ${name}: ${clothing}`],
    };
  };

  // Only default to Baby Elephant + Baby Duck if kids-animation idea uses them AND no custom model photo is uploaded
  const rawFallbackCharacters: CharacterBible[] = isKidsAnimationCategory && !effectiveModelImage && (mentionsCanonicalAnimals || !ideaCombinedText.trim())
    ? [
        {
          id: `char_${Date.now()}_1`,
          projectId,
          name: 'Gajah Kecil (Baby Elephant)',
          age: 4,
          gender: 'Karakter Hewan',
          appearance:
            'Cute rounded baby elephant with soft blue-grey velvety skin, oversized expressive brown eyes with bright catchlights, big floppy ears with warm pink inner ears, short cute trunk, and small rounded feet.',
          clothing: 'Natural bare animal character (zero human clothes).',
          personality: 'Ceria, polos, suka membantu teman, dan penuh rasa ingin tahu.',
          role: 'Protagonis Utama 1',
          backstory: idea.synopsis ? idea.synopsis.slice(0, 120) : 'Anak gajah ceria yang selalu bertualang bersama Bebek Kecil.',
          voiceStyle: 'Suara imut hangat ramah anak, cekikikan lembut, dipadukan suara langkah kaki kecil dan cipratan air ASMR.',
          consistencyAnchors: [
            'Soft blue-grey baby elephant skin',
            'Big floppy ears with warm pink inner ears',
            'Short cute trunk and oversized sparkling brown eyes',
          ],
        },
        {
          id: `char_${Date.now()}_2`,
          projectId,
          name: 'Bebek Kecil (Baby Duck)',
          age: 3,
          gender: 'Karakter Hewan',
          appearance:
            'Adorable round chubby baby duck with fluffy golden-yellow feathers, large expressive eyes, small bright orange beak, and tiny webbed orange feet.',
          clothing: 'Natural fluffy yellow feathers (zero human clothes).',
          personality: 'Energik, lucu, ekspresif, dan senang bermain air.',
          role: 'Protagonis Utama 2',
          backstory: idea.premise ? idea.premise.slice(0, 100) : 'Sahabat setia Gajah Kecil yang penuh kejutan lucu.',
          voiceStyle: 'Suara riang imut dengan kwek-kwek ceria dan efek ASMR bulu halus serta cipratan air.',
          consistencyAnchors: [
            'Fluffy soft yellow duckling feathers',
            'Small orange beak and tiny orange webbed feet',
            'Oversized expressive eyes',
          ],
        },
      ]
    : charNamesFromIdea.length >= 2
      ? [
          buildFallbackChar(charNamesFromIdea[0], 'Protagonis Utama 1', 0),
          buildFallbackChar(charNamesFromIdea[1], 'Protagonis Utama 2', 1),
        ]
      : isStickmanCategory
        ? [
            {
              id: `char_${Date.now()}_1`,
              projectId,
              name: charNamesFromIdea[0] || idea.title || 'Stik (Hero Stickman)',
              age: 20,
              gender: 'Minimalist Stickman Figure',
              appearance: ideaHookSnippet ||
                'Minimalist high-contrast white/black stickman figure with crisp uniform stroke weight, expressive round head, big comedic reaction eyes/brows when surprised, and dynamic stretch-and-squash limbs.',
              clothing: 'Minimalist stick silhouette (zero human clothes or photo textures).',
              personality: (idea.synopsis || '').slice(0, 100) || 'Ekspresif, impulsif, penuh energi komedi slapstick.',
              role: 'Protagonis Utama',
              backstory: idea.premise ? idea.premise.slice(0, 100) : 'Figur stickman ikonik yang selalu terjebak dalam situasi kacau penuh plot twist.',
              voiceStyle:
                'Dialog singkat tajam dipadu SFX kartun whoosh, boing, elastic snap, dan dramatic bass drop.',
              consistencyAnchors: ideaAnchors,
            },
          ]
        : [buildFallbackChar(charNamesFromIdea[0] || idea.title || 'Protagonis', 'Protagonis Utama', 0)];
  const characters: CharacterBible[] = rawFallbackCharacters.map((ch, idx) =>
    idx === 0 && effectiveModelImage ? { ...ch, photoReference: effectiveModelImage } : ch
  );

  const worldBible: WorldBible = {
    id: `wb_${Date.now()}`,
    projectId,
    name: `${idea.title} Universe`,
    environmentType: isKidsOrAnimal ? 'natural' : isStickmanCategory ? 'urban' : 'mixed',
    description: idea.synopsis || `Dunia visual sinematik yang mendukung premis: ${idea.premise || idea.title}`,
    timeOfDay: idea.suggestedLocation?.includes('malam') || idea.suggestedLocation?.includes('night') ? 'Malam hari' : 'Sore hari menjelang senja (Golden hour)',
    weather: 'Cerah dengan hembusan angin sejuk',
    props: idea.suggestedLocation ? [idea.suggestedLocation.slice(0, 60)] : ['Properti cerita sesuai ide'],
    rules: [
      'Pencahayaan naturalistik dengan kontras bayangan tajam.',
      'Karakter selalu mengenakan kostum kanonis yang sama antar-adegan.',
      'Gerakan kamera stabil dengan depth-of-field sinematik.',
    ],
    moodAndTone: idea.ending ? `Cinematic, emosional — ${idea.ending.slice(0, 60)}` : 'Cinematic, grounded, emotionally authentic',
    colorPalette: ['#0A0A0E', '#F59E0B', '#27272A', '#E4E4E7'],
  };

  // Eight generic narrative beats; the brief supplies the concrete content per scene.
  const beats = [
    { title: 'Opening Hook (0-2s)', purpose: 'Menghentikan scroll penonton dalam 2 detik pertama', emotion: 'curious' },
    { title: 'Character & Situation', purpose: 'Memperkenalkan tokoh dan kondisi awal', emotion: 'grounded' },
    { title: 'Inciting Incident', purpose: 'Peristiwa pemicu konflik atau tantangan', emotion: 'alert' },
    { title: 'Rising Action', purpose: 'Eskalasi konflik atau usaha mengatasi tantangan', emotion: 'tense' },
    { title: 'Complication', purpose: 'Hambatan atau komplikasi emosional', emotion: 'pressured' },
    { title: 'Turning Point', purpose: 'Titik balik atau momen kunci', emotion: 'hopeful' },
    { title: 'Climax', purpose: 'Puncak ketegangan atau momen paling berkesan', emotion: 'shocked' },
    { title: 'Resolution & Payoff', purpose: 'Resolusi akhir yang memuaskan sesuai ide', emotion: 'relieved' },
  ];

  const storyClauses = splitStoryClauses(
    [idea.premise, idea.synopsis, idea.hook, idea.title].filter(Boolean).join('. ')
  );
  const fallbackClauses =
    storyClauses.length > 0 ? storyClauses : [stripThemeLabel(idea.title || 'Cerita utama')];

  // Location description from idea
  const ideaLocation = idea.suggestedLocation ||
    (isKidsOrAnimal ? 'Lush colorful sunny meadow with gentle wildflowers' : 'Contemporary setting matching the story premise');

  const spokenPrefixes = ['', 'Jadi, ', 'Tunggu, ', 'Terus, ', 'Serius, '];
  const beatOpeners = ['Eh,', 'Tunggu,', 'Serius?', 'Jadi,', 'Aduh,', 'Masa?', 'Astaga,', 'Ya udah,'];
  const seenLines = new Set<string>();
  const seenBodies = new Set<string>();
  const TRAILING_DANGLING_WORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'karena', 'tapi', 'namun',
    'jadi', 'itu', 'ini', 'adalah', 'akan', 'sedang', 'lagi', 'sih', 'deh', 'ya', 'kan',
    'tema',
  ]);

  // Klausa panjang dipecah di titik reveal agar tiap scene memakai bagian yang utuh.
  const expandStoryClause = (clause: string): string[] => {
    const match = clause.match(/^(.{8,}?)\s+(ternyata|tapi|namun|karena|lalu|kemudian)\s+(.{8,})$/i);
    if (!match) return [clause];
    return [match[1].trim(), `${match[2]} ${match[3]}`.trim()];
  };
  const sceneClauses = fallbackClauses.flatMap(expandStoryClause);

  const toSpokenLine = (clause: string, index: number): string => {
    const cleaned = String(clause || '')
      .replace(/^beat\s+\d+[^:]*:\s*/i, '')
      .replace(/\([^)]*\)?/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const quoted = cleaned.match(/["“”'']([^"“”'']{4,140})["“”'']/);
    if (quoted) return quoted[1].trim();
    const prefix = index === 0 ? '' : spokenPrefixes[index % spokenPrefixes.length];
    const prefixWords = prefix.split(/\s+/).filter(Boolean).length;
    const rawWords = cleaned.split(/\s+/).filter(Boolean);
    const budget = Math.max(3, 10 - prefixWords);
    let words = rawWords.slice(0, budget);
    if (seenBodies.has(words.join(' ').toLowerCase()) && rawWords.length > budget) {
      words = rawWords.slice(-budget);
    }
    while (
      words.length > 3 &&
      TRAILING_DANGLING_WORDS.has(words[words.length - 1].toLowerCase().replace(/[^\p{L}]/gu, ''))
    ) {
      words.pop();
    }
    const body = words.join(' ').replace(/[.,;:!?]+$/, '');
    const spokenBody = prefix ? body.charAt(0).toLowerCase() + body.slice(1) : body;
    const asks =
      /^(kenapa|kok|apa|siapa|gimana|mengapa|apakah)\b/i.test(spokenBody) ||
      (index > 0 && index % 2 === 0);
    seenBodies.add(words.join(' ').toLowerCase());
    return `${prefix}${spokenBody}${asks ? '?' : '.'}`;
  };

  const scenes: Scene[] = [];
  let previousLine = '';
  let previousAction = '';

  for (let s = 1; s <= effectiveCount; s++) {
    const beat = beats[(s - 1) % beats.length];
    const clause = sceneClauses[(s - 1) % sceneClauses.length];
    const speaker = characters[(s - 1) % characters.length];
    const listener = characters.length > 1 ? characters[s % characters.length] : undefined;
    let spokenLine = includeVoiceoverInVideo ? toSpokenLine(clause, s - 1) : undefined;
    if (spokenLine) {
      if (seenLines.has(spokenLine)) {
        const opener = beatOpeners[(s - 1) % beatOpeners.length];
        const trimmed = spokenLine.split(/\s+/).slice(0, 9).join(' ');
        spokenLine = `${opener} ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
      }
      seenLines.add(spokenLine);
    }
    const castForScene = listener ? `${speaker.name} dan ${listener.name}` : speaker.name;
    const camera = {
      shot: s === 1 ? 'Medium Close-Up' : s === 7 ? 'Hero Close-Up' : 'Tracking Shot',
      angle: isKidsOrAnimal ? 'Low-angle adorable character perspective' : 'Eye-level cinematic angle',
      movement: s === 1 ? 'Gentle push-in' : 'Smooth tracking shot',
      framing: 'Rule of thirds, strong subject separation from background',
    };
    const respondsTo = previousLine
      ? `"${previousLine}"`
      : previousAction
        ? `Adegan sebelumnya: ${previousAction}`
        : 'Pembuka cerita';

    scenes.push({
      id: `scene_${Date.now()}_${s}`,
      projectId,
      sceneNumber: s,
      beatTitle: `Scene ${s}: ${beat.title}`,
      purpose: beat.purpose,
      summary: `${speaker.name}: ${clause}`,
      location: {
        environmentType: isKidsOrAnimal ? 'natural' : isStickmanCategory ? 'urban' : 'mixed',
        description: ideaLocation,
        timeOfDay: s <= 2 ? 'Warm golden morning' : s >= 7 ? 'Warm sunset' : 'Bright afternoon',
        weather: 'Clear warm atmosphere',
      },
      characterActions: `${clause} (${speaker.name}${listener ? ` berinteraksi dengan ${listener.name}` : ''}).`,
      props: idea.suggestedLocation ? [idea.suggestedLocation.slice(0, 60)] : ['Properti cerita'],
      action: clause,
      reaction: listener ? `${listener.name} menanggapi ${speaker.name}.` : undefined,
      emotion: beat.emotion,
      dialogue: spokenLine,
      dialogueSpeaker: spokenLine ? speaker.name : undefined,
      dialogueIntent: spokenLine ? beat.purpose : undefined,
      dialogueRespondsTo: spokenLine ? respondsTo : undefined,
      visibleCharacters: [speaker.name, ...(listener ? [listener.name] : [])],
      silentBeatReason: spokenLine ? undefined : 'Mode bisu: fokus pada ekspresi visual, gerak, dan SFX.',
      voiceoverLine: spokenLine,
      camera,
      lighting: 'Warm key light at 45 degrees, soft rim light along character silhouette',
      continuityAnchors: [
        ...characters[0].consistencyAnchors.slice(0, 2),
        `Wardrobe ${speaker.name}: ${speaker.clothing}`,
      ],
      imagePrompt: `${resolvedStyleSpec.promptKeywords}. ${castForScene}. ${clause}. ${beat.title}. ${ideaLocation}. Rich tactile lighting, accurate anatomy.`,
      videoPrompt: `${resolvedStyleSpec.promptKeywords}. ${camera.movement}. ${castForScene}. ${clause}. ${beat.purpose}. Accurate physics, natural expressive motion.`,
      negativePrompt: `${resolvedStyleNeg}, blurry, distorted facial features, extra limbs, watermark, bad anatomy${resolvedCategoryNeg ? `, ${resolvedCategoryNeg}` : ''}`,
      locked: false,
    });

    if (spokenLine) previousLine = spokenLine;
    previousAction = clause;
  }

  const fallbackProject: Project = {
    id: projectId,
    userId: 'owner',
    name: idea.title,
    categoryId: idea.categoryId,
    platform: options?.platform || idea.platform,
    includeVoiceoverInVideo,
    contextProfile: {
      id: 'profile',
      name: 'Indonesia Natural',
      targetMarket: 'Indonesia',
      environment: 'urban',
      visualStyle: idea.visualStyle,
      dialogLanguage: dialogLanguage as any,
      captionLanguage: 'id',
      promptLanguage: 'en',
      localization: {
        region: 'Indonesia',
        culturalNotes: [],
        namingConvention: 'indonesian_common',
        currency: 'IDR',
        typicalLandscapes: [],
      },
      preset: 'indonesia_natural',
    },
    selectedIdea: ideaWithEffectiveDuration,
    characters,
    worldBible,
    scenes,
    modelReferenceImage: effectiveModelImage,
    productReferenceImage: effectiveProductImage,
    referenceLockMode: effectiveLockMode,
    productReferenceImages: effectiveRefImages.length > 0 ? effectiveRefImages : idea?.productReferenceImages,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const rawImagePromptJson = generateStoryboardImageJson(fallbackProject);
  const rawVideoPromptJson = synchronizeVideoJsonDuration(
    generateStoryboardVideoJson(fallbackProject, rawImagePromptJson),
    effectiveDurationSeconds,
    rawImagePromptJson.grid_layout?.total_panels === 8 ? 8 : 9
  );
  const syncedFallbackPkg = synchronizeReferenceLocksOnPackage(
    {
      characters,
      imagePromptJson: rawImagePromptJson,
      videoPromptJson: rawVideoPromptJson,
    },
    {
      hasModelImg: Boolean(effectiveModelImage),
      hasProductImg: Boolean(effectiveProductImage),
      categoryId: idea.categoryId,
      referenceLockMode: effectiveLockMode,
    }
  );
  const imagePromptJson = syncedFallbackPkg.imagePromptJson;
  const videoPromptJson = syncedFallbackPkg.videoPromptJson;
  const validationReport = validateStoryboardPackage(imagePromptJson, videoPromptJson);

  return {
    characters,
    worldBible,
    scenes,
    imagePromptJson,
    videoPromptJson,
    planSummary: [
      `Visual Style: ${idea.visualStyle.replace(/_/g, ' ')} | Aspect Ratio: ${imagePromptJson.aspect_ratio || '9:16'}`,
      `Narrative Arc: ${imagePromptJson.grid_layout?.total_panels || 8}-Panel cinematic contact sheet with high-retention hook`,
      `Typography: Minimal premium typography (max 3 placements)`,
      `Audio & VO: ${effectiveDurationSeconds}.0s total runtime, synchronized per-panel timeline`,
      'Catatan: disusun dengan fallback lokal (layanan AI tidak tersedia); VO diturunkan dari aksi scene yang sama, periksa sebelum produksi.',
    ],
    validationReport,
    publishingPack: buildPublishingPackFallback(idea, scenes, dialogLanguage),
  };
}

// ============================================================================
// ENHANCE USER IDEA — calls /api/generate?action=enhance_idea
// Returns a viral-optimized version of the user's raw typed idea.
// ============================================================================

export async function enhanceUserIdea(params: EnhanceIdeaParams): Promise<EnhanceIdeaResult> {
  const {
    rawIdea,
    categoryId,
    subcategoryId,
    subcatName,
    subcatDescription,
    platform,
    visualStyle,
    dialogLanguage,
    dialogueMode = 'auto',
    dialoguePsychology = 'auto',
    duration = '15-30s',
    cameraMode = 'auto',
    tropeArchetype = 'auto',
    cliffhangerStyle = 'auto',
    timeTravelLocationId = '',
    customTimeTravelLocation,
    previousEnhancements = [],
    usedDirectionIds = [],
  } = params;

  // Local fallback: return the raw idea unchanged if fetch fails
  const fallback: EnhanceIdeaResult = {
    enhancedText: rawIdea,
    hookLine: '',
    viralScore: 50,
    hookScore: 50,
    retentionScore: 50,
    visualFitScore: 50,
    rationale: '',
    keyChanges: [],
  };

  try {
    const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
    let recentIdeas: Array<{
      title: string; hook: string; premise: string; synopsis?: string;
      conflict?: string; ending?: string; categoryId?: string;
    }> = [];
    try {
      recentIdeas = await fetchRecentIdeasFromSupabase(
        categoryId,
        categoryId === 'microdrama' ? 40 : 20
      );
    } catch (historyError) {
      console.warn('[enhanceUserIdea] Could not load same-account idea history:', historyError);
    }
    const combinedUsedIds = Array.from(
      new Set([
        ...usedDirectionIds,
        ...previousEnhancements.map((p) => p?.directionId).filter((v): v is string => Boolean(v)),
      ])
    );
    const enhancementDirection = getIdeaEnhancementDirection(categoryId, Math.random, combinedUsedIds);
    const clipHistoryField = (value: unknown, maxLength: number): string =>
      String(value || '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
    const recentIdeaMemory = recentIdeas.slice(0, 12).map((idea) => ({
      categoryId: clipHistoryField(idea.categoryId || categoryId, 80),
      title: clipHistoryField(idea.title, 180),
      hook: clipHistoryField(idea.hook, 240),
      premise: clipHistoryField(idea.premise, 420),
      synopsis: clipHistoryField(idea.synopsis, 420),
      conflict: clipHistoryField(idea.conflict, 280),
      ending: clipHistoryField(idea.ending, 240),
    })).filter((idea) => idea.title || idea.hook || idea.premise);
    const { data: { session } } = typeof window !== 'undefined'
      ? await supabase.auth.getSession()
      : { data: { session: null } };
    const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      authHeaders.Authorization = `Bearer ${session.access_token}`;
    }

    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        action: 'enhance_idea',
        customApiKey: admin?.openAiApiKey || undefined,
        payload: {
          model: admin?.defaultModel || 'gpt-6.1-terra',
          rawIdea,
          categoryId,
          subcategoryId,
          subcatName,
          subcatDescription,
          platform,
          visualStyle,
          dialogLanguage,
          dialogueMode,
          dialoguePsychology,
          duration,
          cameraMode: normalizeCameraMode(cameraMode),
          tropeArchetype,
          cliffhangerStyle,
          timeTravelLocationId,
          customTimeTravelLocation,
          creativeDirection: enhancementDirection,
          previousEnhancements: previousEnhancements.slice(-6),
          variationIndex: previousEnhancements.length,
          ideaMemory: { recentIdeas: recentIdeaMemory },
          uiLanguage: 'id',
        },
      }),
    });

    if (!res.ok) {
      console.warn('[enhanceUserIdea] API error', res.status);
      return fallback;
    }

    const data = (await res.json()) as EnhanceIdeaResult & { success?: boolean; newBalance?: number; creditsCost?: number };
    if (!data.enhancedText) return fallback;

    if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
      useSubscriptionStore.getState().syncCreditsBalance(data.newBalance, 'enhance_idea', data.creditsCost ?? 1);
    }

    return {
      enhancedText: data.enhancedText,
      hookLine: data.hookLine ?? '',
      viralScore: typeof data.viralScore === 'number' ? data.viralScore : 50,
      hookScore: typeof data.hookScore === 'number' ? data.hookScore : undefined,
      retentionScore: typeof data.retentionScore === 'number' ? data.retentionScore : undefined,
      visualFitScore: typeof data.visualFitScore === 'number' ? data.visualFitScore : undefined,
      rationale: data.rationale ?? '',
      keyChanges: Array.isArray(data.keyChanges) ? data.keyChanges : [],
      directionId: data.directionId || enhancementDirection.id,
      directionLabel: data.directionLabel || enhancementDirection.label,
    };
  } catch (err) {
    console.warn('[enhanceUserIdea] fetch failed, using fallback', err);
    return fallback;
  }
}

export async function generateTimeTravelLocations(params: {
  group: TimeTravelLocationItem['group'];
  existingTitles?: string[];
  count?: number;
  userBrief?: string;
  cameraMode?: CameraPerspectiveMode;
}): Promise<TimeTravelLocationItem[]> {
  const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
  const {
    data: { session },
  } = typeof window !== 'undefined' ? await supabase.auth.getSession() : { data: { session: null } };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'generate_time_travel_locations',
      customApiKey: admin?.openAiApiKey || undefined,
      payload: {
        group: params.group,
        existingTitles: Array.isArray(params.existingTitles) ? params.existingTitles : [],
        count: params.count || 6,
        userBrief: params.userBrief || '',
        cameraMode: params.cameraMode || 'auto',
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !Array.isArray(data?.locations) || data.locations.length === 0) {
    throw new Error(
      data?.message || data?.error || `Gagal menyusun lokasi Time Travel baru (HTTP ${res.status}).`
    );
  }

  if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
    useSubscriptionStore
      .getState()
      .syncCreditsBalance(data.newBalance, 'generate_time_travel_locations', data.creditsCost ?? 1);
  }

  return data.locations as TimeTravelLocationItem[];
}

export interface RenderStoryboardImageResult {
  imageDataUrl: string;
  promptUsed: string;
  modelUsed: string;
  quality: 'medium';
  panelCount: number;
  aspectRatio: string;
  size: string;
  usedModelReference: boolean;
  usedCoStarReference?: boolean;
  usedProductReference: boolean;
  bundledFromStoryboard?: boolean;
  creditsCost: number;
  newBalance?: number;
}

export async function renderStoryboardImageForProject(params: {
  imagePromptJson: StoryboardImagePromptJSON;
  scenes: Scene[];
  categoryId?: string;
  aspectRatio?: string;
  quality?: 'medium';
  modelImage?: string;
  coStarImage?: string;
  productImage?: string;
  referenceLockMode?: string;
  productBrandName?: string;
  cameraMode?: string;
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  bundleRenderToken?: string;
}): Promise<RenderStoryboardImageResult> {
  const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
  const {
    data: { session },
  } = typeof window !== 'undefined' ? await supabase.auth.getSession() : { data: { session: null } };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'render_storyboard_image',
      customApiKey: admin?.openAiApiKey || undefined,
      payload: {
        imagePromptJson: params.imagePromptJson,
        scenes: params.scenes.map((s) => ({
          sceneNumber: s.sceneNumber,
          beatTitle: s.beatTitle,
          englishAction: s.englishAction || s.action || s.characterActions,
          reaction: s.reaction,
          emotion: s.emotion,
          dialogue: s.dialogue,
          voiceoverLine: s.voiceoverLine,
          camera: s.camera,
        })),
        categoryId: params.categoryId || '',
        aspectRatio: params.aspectRatio || params.imagePromptJson?.aspect_ratio || '9:16',
        quality: 'medium',
        modelImage: params.modelImage || '',
        coStarImage: params.coStarImage || '',
        productImage: params.productImage || '',
        referenceLockMode: params.referenceLockMode || '',
        productBrandName: params.productBrandName || '',
        cameraMode: params.cameraMode || 'auto',
        ...(params.bundleRenderToken ? { bundleRenderToken: params.bundleRenderToken } : {}),
        ...(params.categoryId === 'time-travel' && params.timeTravelLocationId
          ? {
              timeTravelLocationId: params.timeTravelLocationId,
              ...(params.customTimeTravelLocation
                ? { customTimeTravelLocation: params.customTimeTravelLocation }
                : {}),
            }
          : {}),
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.imageDataUrl) {
    throw new Error(
      data?.message || data?.error || `Gagal merender gambar storyboard (HTTP ${res.status}).`
    );
  }

  const charged = Number(data.creditsCost) || 0;
  if (typeof window !== 'undefined' && typeof data.newBalance === 'number' && charged > 0) {
    useSubscriptionStore
      .getState()
      .syncCreditsBalance(data.newBalance, 'storyboard_render_medium', charged);
  }

  return {
    imageDataUrl: data.imageDataUrl,
    promptUsed: data.promptUsed || '',
    modelUsed: data.modelUsed || 'gpt-6.1-terra',
    quality: 'medium',
    panelCount: Number(data.panelCount) || 8,
    aspectRatio: data.aspectRatio || '9:16',
    size: data.size || '1024x1536',
    usedModelReference: Boolean(data.usedModelReference),
    usedCoStarReference: Boolean(data.usedCoStarReference),
    usedProductReference: Boolean(data.usedProductReference),
    bundledFromStoryboard: Boolean(data.bundledFromStoryboard),
    creditsCost: charged,
    newBalance: typeof data.newBalance === 'number' ? data.newBalance : undefined,
  };
}

/**
 * Optional 1-click Pre-Render of an uploaded user model (`IMAGE_A`) using Fixprom's installed
 * AI Image Tools (`nano_banana_generate`) matched specifically to `categoryId`.
 */
export async function preRenderModelExpressionWithAiTool(params: {
  modelImageDataUrl: string;
  categoryId: string;
  referenceLockMode?: string;
  extraContextBrief?: string;
}): Promise<{
  imageDataUrl: string;
  toolId: string;
  toolTitle: string;
  creditsCost: number;
}> {
  const actingSpec = getCategoryModelActingSpec(params.categoryId, {
    referenceLockMode: params.referenceLockMode as any,
  });
  const toolList = NANO_BANANA_TOOLS as Array<{
    id: string;
    title: string;
    inputSlots?: Array<{ id: string }>;
  }>;
  const matchedTool =
    toolList.find((t) => t.id === actingSpec.recommendedAiToolId) ||
    toolList.find((t) => t.id === 'multi-expression-portrait-grid') ||
    toolList[0];
  const primarySlotId = matchedTool?.inputSlots?.[0]?.id || 'person';

  const admin = typeof window !== 'undefined' ? useAdminStore.getState().settings : null;
  const {
    data: { session },
  } = typeof window !== 'undefined' ? await supabase.auth.getSession() : { data: { session: null } };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const userBrief = [actingSpec.recommendedAiToolBrief, params.extraContextBrief]
    .filter(Boolean)
    .join(' ');

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'nano_banana_generate',
      customApiKey: admin?.openAiApiKey || undefined,
      payload: {
        toolId: matchedTool.id,
        userBrief,
        referenceImages: [{ slotId: primarySlotId, dataUrl: params.modelImageDataUrl }],
        quality: 'medium',
        aspectRatio: '4:5',
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.imageDataUrl) {
    throw new Error(
      data?.message || data?.error || `Gagal menjalankan AI Image Tool (HTTP ${res.status}).`
    );
  }

  if (typeof window !== 'undefined' && typeof data.newBalance === 'number') {
    useSubscriptionStore
      .getState()
      .syncCreditsBalance(data.newBalance, 'nano_banana_medium', data.creditsCost ?? 15);
  }

  return {
    imageDataUrl: data.imageDataUrl,
    toolId: matchedTool.id,
    toolTitle: matchedTool.title,
    creditsCost: Number(data.creditsCost) || 15,
  };
}
