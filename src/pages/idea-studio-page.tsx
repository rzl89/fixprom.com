import { PromoPopupHost } from '@/components/layout/promo-popup-host';
import {DeliveryRecovery} from '@/components/studio/DeliveryRecovery';
import {acknowledgeDelivery,activeDeliveries} from '@/lib/studio-delivery';
import { VisualGallery } from '@/components/studio/VisualGallery';
import { findDrama } from '@/lib/flowstoryboard/drama-catalog.mjs';
import { studioStyle } from '@/lib/studio-style';
import {useOpenRouterEnabled} from '@/lib/openrouter-selection';
import { TravelCameraPicker, travelCameras } from '@/components/studio/TravelCameraPicker';
import { parseDramaBeat } from '@/lib/flowstoryboard/drama-dialogue.mjs';
import { DramaPicker } from '@/components/studio/DramaPicker';
import { initialDrama, premise, genreOf } from '@/lib/drama-draft';
import { dramaBrief } from '@/lib/flowstoryboard/drama-catalog.mjs';
import { TimeTravelPicker } from '@/components/TimeTravelPicker';
import { studioCategoryDurations, STUDIO_STANDARD_DURATIONS } from '@/lib/flowstoryboard/studio-category-options.mjs';
import { travelEvents, travelLabel, travelDurations, isDrasticTimeTravelEvent, isMovedTimeTravelLocation, fantasyOnlyMessage } from '@/lib/flowstoryboard/time-travel-events.mjs';
import { researchTravel, researchBrief } from '@/lib/flowstoryboard/time-travel-research.mjs';
import { affiliateFacts } from '../lib/flowstoryboard/affiliate-brief.mjs';
import { productFields } from '../lib/flowstoryboard/product-production.mjs';
import { CreativeBrief, newDraft } from '@/components/studio/CreativeBrief';
import { animalHumanlikeSelection } from '@/lib/flowstoryboard/animal-humanlike.mjs';
import { CategoryTemplatePicker } from '@/components/studio/CategoryTemplatePicker';
import {
  buildTemplateVariationDirective,
  findCategoryTemplateById,
} from '@/lib/category-template-ideas';
import { compileBrief } from '@/lib/creative-brief.mjs';
import { categoryCount } from '@/lib/creator-flow';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { GuardedNavLink, useGuardedNavigate } from '@/components/layout/navigation-guard-modal';
import {
  CONTENT_CATEGORIES,
  getCategoryById,
  getLocalizedCategories,
  CONTEXT_PRESETS,
  getContentArchetype,
  getArchetypeLabels,
} from '@/context-engine';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import {
  DIALOGUE_PSYCHOLOGY_PRESETS,
  getDialoguePsychologyPreset,
  isDialoguePsychologyCategory,
} from '@/lib/flowstoryboard/dialogue-psychology.mjs';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  Modal,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useAiImageToolsVisibility } from '@/hooks/useAiImageToolsVisibility';
import { useProjectStore, waitForStoryboardSave } from '@/stores/project-store';
import {
  useSubscriptionStore,
  calculateActionCredits,
  isPaidTier,
  canAccessVisualTools,
  FREE_TRIAL_DEFAULT_CREDITS,
  defaultCreditsForTier,
} from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import {
  useAdminStore,
  getWebDeletedCategoryIds,
  sortCategoriesWithHighlights,
} from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAuthStore } from '@/stores/auth-store';
import {
  readLocalStudioPreferences,
  hydrateStudioPreferencesFromCloudUser,
  mergeAndSaveLocalStudioPreferences,
} from '@/lib/studio-preferences';
import {
  developStoryFromIdea,
  enhanceUserIdea,
  generateTimeTravelLocations,
  renderStoryboardImageForProject,
} from '@/lib/ai-generator';
import {
  StoryboardResultPanel,
  setSessionStoryboardLosslessPng,
  clearSessionStoryboardLosslessPngExcept,
} from '@/components/studio/StoryboardResultPanel';
import {
  StudioProcessingOverlay,
  type StudioProcessingKind,
  type StudioStoryboardStage,
} from '@/components/studio/StudioProcessingOverlay';
import { SILENT_BY_DEFAULT_CATEGORIES } from '@/lib/prompt-compiler';
import {
  deriveConflict,
  deriveEnding,
  deriveIdeaTitle,
  deriveStoryBeats,
  stripThemeLabel,
} from '@/lib/story-brief';
import {
  getCategoryMediaRule,
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import {
  resolveEffectivePanelSpec,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import {
  TIME_TRAVEL_LOCATION_GROUPS,
  TIME_TRAVEL_LOCATIONS,
  getTimeTravelLocationById,
} from '@/data/time-travel-locations.mjs';
import {
  EPISODE_COUNT_PRESETS,
  MICRODRAMA_CULTURAL_STYLE_PRESETS,
  buildEpisodeStoryboardSnapshot,
  isEpisodicCategorySupported,
  isPrimaryMicrodramaCategory,
  normalizeEpisodeCountPreset,
  normalizeMicrodramaCulturalStylePreset,
  normalizeSeriesBible,
} from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import { resolveStoryEpisodeCount } from '@/lib/flowstoryboard/story-novelty-engine.mjs';
import {
  MICRODRAMA_EPISODE_PRESETS,
  MICRODRAMA_STORY_TYPES,
  normalizeMicrodramaStoryType,
} from '@/lib/flowstoryboard/microdrama-studio-rules.mjs';
import { getIdeaResultPresentation, parseTimeTravelSpokenBeat, resolveCategoryDialogueLanguage } from '@/lib/flowstoryboard/category-experience-engine.mjs';
import {
  getCategoryNarrativeTaxonomy,
  getCategoryViralPreset,
  normalizeCategoryClosingId,
  normalizeCategoryTropeId,
} from '@/lib/flowstoryboard/category-viral-presets.mjs';
import {
  getCategoryToolRecommendations,
  type RecommendedStudioTool,
} from '@/lib/category-tool-recommendations';
import { compressImageToDataUrl, compressDataUrlForMaxDim } from '@/lib/image-compress';
import {
  evaluateCategorySwitchGuard,
  shouldShowStudioStoryboardResult,
  isExplicitProjectResultRoute,
  shouldAutoArchiveStoryboardOnTopicChange,
  resolveStoryboardCreditMode,
  resolveInitialStudioStep,
  getCategoryIdeaPlaceholder,
} from '@/lib/studio-ux-guards';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import type {
  ContentIdea,
  Platform,
  DurationRange,
  VisualStyle,
  ReferenceLockMode,
  AdaptivePanelMode,
  ContextProfilePreset,
  DialogLanguage,
  DialogueMode,
  DialoguePsychologyMode,
  CameraPerspectiveMode,
  EpisodeCountPreset,
  EpisodeCountMode,
  StoryFormat,
  EpisodicProductionConfig,
  MicrodramaCliffhangerStyle,
  MicrodramaCulturalStylePreset,
  MicrodramaSeriesBible,
  MicrodramaStoryType,
  MicrodramaTropeArchetype,
  TimeTravelLocationItem,
} from '@/types';
import {
  Sparkles,
  Search,
  ArrowLeft,
  ArrowRight,
  Layers,
  Wand2,
  Clock,
  CheckCircle2,
  Info,
  Lock,
  Check,
  Zap,
  ShieldCheck,
  Crown,
  Upload,
  X,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  UserCheck,
  MapPin,
  ZoomIn,
  RotateCcw,
  Copy,
  Flame,
} from 'lucide-react';

function parseStoryBeatForDisplay(rawBeat: string, isTimeTravel = false): {
  timeBadge: string;
  visualDesc: string;
  speakerLabel: string;
  spokenLine: string;
} {
  let text = String(rawBeat || '').trim().replace(/^Panel\s*\d+\s*[:.-]?\s*/i, '');
  let timeBadge = '';
  const timeMatch = text.match(/^\[([^\]]+)\]\s*:?\s*(.*)$/);
  if (timeMatch) {
    timeBadge = timeMatch[1].trim();
    text = timeMatch[2].trim();
  }

  if (isTimeTravel) {
    const namedBeat = parseTimeTravelSpokenBeat(text);
    if (namedBeat) return { timeBadge, ...namedBeat };
  }

  let visualDesc = text;
  let speakerLabel = '';
  let spokenLine = '';

  const directQuoteMatch = text.match(/^["“]([^"”]+)["”]\s*$/);
  if (directQuoteMatch) {
    return {
      timeBadge,
      visualDesc: '',
      speakerLabel: 'Narasi',
      spokenLine: directQuoteMatch[1].trim(),
    };
  }

  const speakerQuoteMatch = text.match(
    /^(.*?)(?:[;.,–—]\s*|\s+)(narator|narasi|vlogger|host|dialog|tokoh|suara|ucapan|vo)\s*(?:[:.\-–—]\s*|\s+)["“]([^"”]+)["”]\s*$/i
  );
  if (speakerQuoteMatch) {
    visualDesc = speakerQuoteMatch[1]
      .replace(/(?:[;.,–—]\s*|\s+)(?:narator|narasi|vlogger|host|dialog|tokoh|suara|ucapan|vo)\s*[:.,–—]*$/i, '')
      .replace(/[;\s]+$/, '')
      .trim();
    const rawSpeaker = speakerQuoteMatch[2].trim().toLowerCase();
    speakerLabel =
      rawSpeaker === 'vo' || rawSpeaker === 'narasi'
        ? 'Narasi'
        : rawSpeaker.charAt(0).toUpperCase() + rawSpeaker.slice(1);
    spokenLine = speakerQuoteMatch[3].trim();
  } else {
    const trailingQuoteMatch = text.match(/^(.*?)(?:[;:.–—]\s*|\s+)["“]([^"”]{4,})["”]\s*$/);
    if (trailingQuoteMatch && trailingQuoteMatch[1].trim()) {
      const danglingSpeaker = trailingQuoteMatch[1].match(
        /(?:[;.,–—]\s*|\s+)(narator|narasi|vlogger|host|dialog|tokoh|suara|ucapan|vo)\s*[:.,–—]*$/i
      );
      visualDesc = trailingQuoteMatch[1]
        .replace(/(?:[;.,–—]\s*|\s+)(?:narator|narasi|vlogger|host|dialog|tokoh|suara|ucapan|vo)\s*[:.,–—]*$/i, '')
        .replace(/[;\s]+$/, '')
        .trim();
      const matchedSpeaker = danglingSpeaker?.[1]?.trim().toLowerCase();
      speakerLabel =
        matchedSpeaker === 'vo' || matchedSpeaker === 'narasi'
          ? 'Narasi'
          : matchedSpeaker
          ? matchedSpeaker.charAt(0).toUpperCase() + matchedSpeaker.slice(1)
          : 'Ucapan';
      spokenLine = trailingQuoteMatch[2].trim();
    } else {
      visualDesc = text
        .replace(/(?:[;.,–—]\s*|\s+)(?:narator|narasi|vlogger|host|dialog|tokoh|suara|ucapan|vo)\s*[:.,–—]*$/i, '')
        .replace(/[;\s]+$/, '')
        .trim();
    }
  }

  return { timeBadge, visualDesc, speakerLabel, spokenLine };
}

function buildManualIdea(params: {
  userPromptText: string;
  archetype: ReturnType<typeof getContentArchetype>;
  storyboardType: 'clip' | 'ad';
  productBrandName: string;
  duration: DurationRange;
  visualStyle: VisualStyle;
  categoryId: string;
  subcategoryId?: string;
  subcatName?: string;
  subcatDescription?: string;
  platform: Platform;
  targetModel: string;
  dialogueMode?: DialogueMode;
  dialoguePsychology?: DialoguePsychologyMode;
  cameraMode?: CameraPerspectiveMode;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  productImage?: string;
  modelImage?: string;
  coStarImage?: string;
  referenceLockMode?: ReferenceLockMode;
  productReferenceImages?: string[];
  timeTravelLocationId?: string;
  customTimeTravelLocation?: TimeTravelLocationItem;
  episodicConfig?: EpisodicProductionConfig;
  seriesBible?: MicrodramaSeriesBible;
  tropeArchetype?: MicrodramaTropeArchetype;
  cliffhangerStyle?: MicrodramaCliffhangerStyle;
}): ContentIdea {
  const {
    userPromptText,
    archetype,
    storyboardType,
    productBrandName,
    duration,
    visualStyle,
    categoryId,
    subcategoryId,
    subcatName,
    subcatDescription,
    platform,
    targetModel,
    dialogueMode,
    dialoguePsychology,
    cameraMode,
    creativeFramework,
    hookStyle,
    globalGuidance,
    productImage,
    modelImage,
    coStarImage,
    referenceLockMode,
    productReferenceImages,
    timeTravelLocationId,
    customTimeTravelLocation,
    episodicConfig,
    seriesBible,
    tropeArchetype,
    cliffhangerStyle,
  } = params;

  const rawUserBrief = userPromptText.trim();
  const cleanUserBrief = stripThemeLabel(rawUserBrief);
  const isAd = storyboardType === 'ad' && archetype === 'commercial';
  const derivedTitle = deriveIdeaTitle(cleanUserBrief);
  const generatedTitle =
    isAd && productBrandName.trim()
      ? `${productBrandName.trim()} Commercial`
      : derivedTitle || cleanUserBrief.slice(0, 48);

  const fallbackStoryBeats = isAd
    ? [
        'Beat 1 (Hook): Masalah nyata konsumen langsung menarik perhatian di 3 detik pertama.',
        'Beat 2 (Reveal & Demo): Produk diperkenalkan sebagai solusi konkret lewat demonstrasi fitur.',
        'Beat 3 (Benefit): Bukti perubahan nyata dan manfaat utama dalam keseharian.',
        'Beat 4 (CTA): Penawaran dan ajakan bertindak yang ringkas.',
      ]
    : archetype === 'how_to'
    ? [
        'Beat 1 (Goal Hook): Tampilkan hasil akhir yang rapi terlebih dahulu.',
        'Beat 2 (Persiapan & Langkah Awal): Alat/bahan realistis dan proses tahap pertama.',
        'Beat 3 (Teknik Kunci): Detail momen transformasi yang mudah ditiru.',
        'Beat 4 (Hasil Akhir): Output nyata dan poin pelajaran utama.',
      ]
    : archetype === 'thought_experiment'
    ? [
        'Beat 1 (Hipotesis/Fakta): Pertanyaan atau fenomena nyata yang langsung memicu rasa ingin tahu.',
        'Beat 2 (Kondisi Awal & Pemicu): Situasi awal dan efek langsung berbasis logika nyata.',
        'Beat 3 (Kaskade Sebab-Akibat): Rantai dampak sistemik pada manusia atau lingkungan.',
        'Beat 4 (Penutup): Wawasan nyata dan kesimpulan yang mudah dipahami.',
      ]
    : [
        'Beat 1 (Establishing & Tokoh): Latar nyata dan situasi keseharian tokoh utama.',
        'Beat 2 (Pemicu & Eskalasi): Peristiwa nyata yang memunculkan konflik atau dilema.',
        'Beat 3 (Klimaks): Momen keputusan atau puncak emosi yang logis.',
        'Beat 4 (Resolusi): Akibat akhir dan makna cerita yang terasa manusiawi.',
      ];

  const derivedBeats = categoryId === 'affiliate-marketing' ? [] : deriveStoryBeats(cleanUserBrief);
  const storyBeats = derivedBeats.length > 0 ? derivedBeats : fallbackStoryBeats;
  const derivedConflict = categoryId === 'affiliate-marketing' ? '' : deriveConflict(cleanUserBrief);
  const derivedEnding = categoryId === 'affiliate-marketing' ? '' : deriveEnding(cleanUserBrief);

  return {
    id: `idea_manual_${Date.now()}`,
    title: generatedTitle,
    hook: cleanUserBrief
      ? `[Detik 0-3] ${generatedTitle}`
      : `[Detik 0-3] Pembuka visual: ${userPromptText.slice(0, 80)}`,
    premise: cleanUserBrief,
    synopsis: cleanUserBrief
      ? [cleanUserBrief, subcatName ? `Tema: ${subcatName}.` : ''].filter(Boolean).join(' ')
      : '',
    storyBeats,
    conflict:
      derivedConflict ||
      (isAd
        ? 'Hambatan atau kebutuhan nyata konsumen sebelum memakai produk'
        : 'Konflik, tantangan nyata, atau titik kritis utama dalam cerita'),
    ending:
      derivedEnding ||
      (cleanUserBrief
        ? ''
        : isAd
          ? 'Ajakan bertindak (CTA) dan identitas brand penutup'
          : 'Resolusi logis dan dampak emosional atau pengetahuan penutup'),
    ...(cleanUserBrief ? { userBrief: cleanUserBrief, isDirectUserBrief: true } : {}),
    estimatedDuration: duration,
    visualStyle,
    suggestedLocation: 'Latar nyata yang konsisten dengan tema cerita',
    localizationNotes: 'Format universal FlowStoryboard-Pro',
    creativeRationale: `Storyboard mandiri: ${isAd ? 'Product Commercial' : 'Cinematic Storyboard'}`,
    storyboardType: isAd ? 'ad' : 'clip',
    categoryId,
    ...(subcategoryId ? { subcategoryId } : {}),
    ...(subcatName ? { subcatName } : {}),
    ...(subcatDescription ? { subcatDescription } : {}),
    platform,
    productBrandName: productBrandName.trim(),
    targetModel: targetModel || 'universal-neutral',
    dialogueMode: dialogueMode || 'auto',
    dialoguePsychology: dialoguePsychology || 'auto',
    cameraMode: cameraMode || 'auto',
    targetAudience: 'Audiens umum & kreator konten digital',
    saved: true,
    creativeFramework,
    hookStyle,
    globalGuidance,
    productReferenceImage: productImage,
    modelReferenceImage: modelImage,
    coStarReferenceImage: coStarImage,
    referenceLockMode,
    productReferenceImages,
    ...(categoryId === 'time-travel' && timeTravelLocationId
      ? {
          timeTravelLocationId,
          ...(customTimeTravelLocation ? { customTimeTravelLocation } : {}),
        }
      : {}),
    ...(episodicConfig ? { episodicConfig } : {}),
    ...(seriesBible ? { seriesBible } : {}),
    ...(tropeArchetype ? { tropeArchetype } : {}),
    ...(cliffhangerStyle ? { cliffhangerStyle } : {}),
    createdAt: new Date().toISOString(),
  };
}

export const IdeaStudioPage: React.FC = () => {
  const owner = useAuthStore(state=>state.user?.id);
  const location = useLocation();
  const resultId = useProjectStore(state => state.currentProject?.id);
  // An explicit history navigation must hydrate a new session. Keep its identity
  // stable on return to parameters so switching does not discard the drafts.
  const [sessionKey, setSessionKey] = useState('');
  if (isExplicitProjectResultRoute(location.search) && resultId && sessionKey !== resultId) {
    setSessionKey(resultId);
  }
  return <StudioSession key={JSON.stringify([owner, sessionKey])} />;
};

const StudioSession: React.FC = () => {
  const openRouterActive=useOpenRouterEnabled();
  const navigate = useGuardedNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const { currentProject, createProject } = useProjectStore();
  const {
    subscription,
    isSyncingProfile,
    isCategoryAccessible,
    getRemainingTrialHours,
    incrementStoryboardCount,
    hasSufficientCredits,
    deductCredits,
  } = useSubscriptionStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const isPaid = isPaidTier(subscription.tier);
  const hasVisualBundleAccess = canAccessVisualTools(subscription);
  const trialHours = useAdminStore(s => s.settings.trialDurationHours || 24);
  const remainingTrialHours = getRemainingTrialHours();
  const tierDisplayName = subscription.tier === 'studio' ? 'Studio Business' : 'Creator Pro';
  const categoryVisibility = useAdminStore((s) => s.settings.categoryVisibility || {});
  const categoryHighlights = useAdminStore((s) => s.settings.categoryHighlights || {});
  const categoryOrder = useAdminStore((s) => s.settings.categoryOrder || []);
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedCategoryIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedCategoryIds);
  const activeCategoryCount = categoryCount(CONTENT_CATEGORIES, deletedCategoryIds);
  const proPriceLabel = `Rp ${Math.round(proPriceMonthly / 1000)}rb/bln`;
  const { hiddenToolIds: hiddenAiImageToolIds, status: aiImageVisibilityStatus } = useAiImageToolsVisibility();

  const routeState = (location.state || {}) as { categoryId?: string; topic?: string };

  // Search & filter for categories
  const [categorySearch, setCategorySearch] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');

  // Generator form state — only hydrate saved project data when explicitly opened via Proyek Saya (?view=result)
  const isExplicitResultView = isExplicitProjectResultRoute(location.search);
  const routeCategory = !isExplicitResultView && routeState.categoryId && getCategoryById(routeState.categoryId)?.id;
  const initialCategoryId =
    (routeCategory && !categoryVisibility[routeCategory]?.studio && !deletedCategoryIds.includes(routeCategory) && isCategoryAccessible(routeCategory) && routeCategory) ||
    (isExplicitResultView &&
      currentProject?.categoryId &&
      isCategoryAccessible(currentProject.categoryId) &&
      currentProject.categoryId) ||
    'time-travel';
  const routeTopic = routeCategory === initialCategoryId ? routeState.topic || '' : '';
  const isHydratingMatchingProject =
    isExplicitResultView &&
    Boolean(currentProject) &&
    currentProject?.categoryId === initialCategoryId &&
    !routeState.categoryId;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategoryId);
  const [studioStep, setStudioStep] = useState<'select_category' | 'configure_params'>(() =>
    resolveInitialStudioStep({
      hasRouteCategoryId: Boolean(routeCategory && routeCategory===initialCategoryId),
      search: location.search,
    })
  );
  const [activeSessionStoryboardId, setActiveSessionStoryboardId] = useState<string | null>(() =>
    isExplicitResultView && currentProject?.id ? currentProject.id : null
  );
  const [dismissedStoryboardProjectId, setDismissedStoryboardProjectId] = useState<string | null>(() => {
    if (isExplicitResultView) return null;
    return currentProject?.id ?? null;
  });
  const [pendingCategorySwitch, setPendingCategorySwitch] = useState<{
    targetCategoryId: string;
    targetSubcatId: string;
    targetCategoryName: string;
    dirtyItems: string[];
  } | null>(null);

  const authUser = useAuthStore((s) => s.user);
  const savedStudioPrefs = useMemo(
    () => hydrateStudioPreferencesFromCloudUser(authUser) || readLocalStudioPreferences(),
    [authUser]
  );


  const initialViralPreset = useMemo(() => getCategoryViralPreset(initialCategoryId), [initialCategoryId]);
  const [commercialStoryboardType, setCommercialStoryboardType] = useState<'clip' | 'ad'>(() =>
    isHydratingMatchingProject && currentProject?.selectedIdea?.storyboardType
      ? currentProject.selectedIdea.storyboardType
      : initialViralPreset.storyboardType
  );
  const [affiliateStyle, setAffiliateStyle] = useState(() =>
    (isHydratingMatchingProject && currentProject?.selectedIdea?.affiliateFormat) || 'vlog');
  const [affiliateCta, setAffiliateCta] = useState('');
  const [productBrandName, setProductBrandName] = useState<string>('');
  const [isReferenceBundleEnabled, setIsReferenceBundleEnabled] = useState<boolean>(() =>
    Boolean(
      hasVisualBundleAccess &&
        isHydratingMatchingProject &&
        (currentProject?.storyboardIncludeImage ?? Boolean(currentProject?.storyboardRenderedImage ||
          currentProject?.modelReferenceImage || currentProject?.coStarReferenceImage || currentProject?.productReferenceImage))
    )
  );
  const [uploadedProductImage, setUploadedProductImage] = useState<{ name: string; dataUrl: string } | null>(() =>
    isHydratingMatchingProject && currentProject?.productReferenceImage
      ? {
          name: currentProject.productReferenceName || 'referensi-produk.jpg',
          dataUrl: currentProject.productReferenceImage,
        }
      : null
  );
  const [uploadedModelImage, setUploadedModelImage] = useState<{ name: string; dataUrl: string } | null>(() =>
    isHydratingMatchingProject && currentProject?.modelReferenceImage
      ? {
          name: currentProject.modelReferenceName || 'referensi-model.jpg',
          dataUrl: currentProject.modelReferenceImage,
        }
      : null
  );
  const [uploadedCoStarImage, setUploadedCoStarImage] = useState<{ name: string; dataUrl: string } | null>(() =>
    isHydratingMatchingProject && currentProject?.coStarReferenceImage
      ? {
          name: currentProject.coStarReferenceName || 'referensi-lawan-main.jpg',
          dataUrl: currentProject.coStarReferenceImage,
        }
      : null
  );
  const [selectedStoryFormat, setSelectedStoryFormat] = useState<StoryFormat>(() =>
    (isHydratingMatchingProject && currentProject?.episodicConfig?.storyFormat) || 'microdrama'
  );
  const [selectedEpisodeCountMode, setSelectedEpisodeCountMode] = useState<EpisodeCountMode>(() => {
    if (isHydratingMatchingProject && currentProject?.episodicConfig?.episodeCountMode) {
      return currentProject.episodicConfig.episodeCountMode;
    }
    // Short Drama Studio preset default: 4 episodes, fixed manually until the creator changes it.
    return initialCategoryId === 'microdrama' ? 'manual' : 'auto';
  });
  const [selectedEpisodeCount, setSelectedEpisodeCount] = useState<EpisodeCountPreset>(() => {
    if (
      isHydratingMatchingProject &&
      (currentProject?.seriesBible?.totalEpisodes || currentProject?.episodicConfig?.totalEpisodes)
    ) {
      return normalizeEpisodeCountPreset(
        currentProject.seriesBible?.totalEpisodes || currentProject.episodicConfig?.totalEpisodes,
        initialCategoryId
      );
    }
    return initialViralPreset.defaultEpisodes;
  });
  const [selectedTropeArchetype, setSelectedTropeArchetype] = useState<MicrodramaTropeArchetype>(() => {
    const hydratedTrope =
      isHydratingMatchingProject &&
      (currentProject?.selectedIdea?.tropeArchetype || currentProject?.episodicConfig?.tropeArchetype);
    return hydratedTrope
      ? (normalizeCategoryTropeId(hydratedTrope, initialCategoryId) as MicrodramaTropeArchetype)
      : 'auto';
  });
  const [selectedCliffhangerStyle, setSelectedCliffhangerStyle] = useState<MicrodramaCliffhangerStyle>(() => {
    const hydratedClosing =
      isHydratingMatchingProject &&
      (currentProject?.selectedIdea?.cliffhangerStyle || currentProject?.episodicConfig?.cliffhangerStyle);
    return hydratedClosing
      ? (normalizeCategoryClosingId(hydratedClosing, initialCategoryId) as MicrodramaCliffhangerStyle)
      : 'auto';
  });
  const [selectedStoryType, setSelectedStoryType] = useState<MicrodramaStoryType>(() => {
    const hydratedStoryType =
      isHydratingMatchingProject &&
      (currentProject?.episodicConfig?.storyType ||
        currentProject?.selectedIdea?.seriesBible?.storyType);
    return (hydratedStoryType
      ? normalizeMicrodramaStoryType(hydratedStoryType)
      : 'auto') as MicrodramaStoryType;
  });
  const [selectedCulturalStylePreset, setSelectedCulturalStylePreset] =
    useState<MicrodramaCulturalStylePreset>(() =>
      isHydratingMatchingProject && currentProject?.episodicConfig?.culturalStylePreset
        ? normalizeMicrodramaCulturalStylePreset(
            currentProject.episodicConfig.culturalStylePreset,
            initialCategoryId
          )
        : 'indonesia_modern'
    );
  const [manualLockModeOverride, setManualLockModeOverride] = useState<{ catId: string; mode: ReferenceLockMode } | null>(null);
  const [panelModeOverride, setPanelModeOverride] = useState<{ catId: string; mode: AdaptivePanelMode } | null>(null);
  const [selectedTimeTravelLocationId, setSelectedTimeTravelLocationId] = useState<string>(() =>
    isHydratingMatchingProject && initialCategoryId === 'time-travel'
      ? currentProject?.timeTravelLocationId || ''
      : ''
  );
  const [selectedTimeTravelGroup, setSelectedTimeTravelGroup] = useState<
    'nusantara_history' | 'nusantara_folklore' | 'indonesia_future' | 'world_history_future'
  >('nusantara_history');
  const [aiTimeTravelLocationsByGroup, setAiTimeTravelLocationsByGroup] = useState<
    Partial<
      Record<
        'nusantara_history' | 'nusantara_folklore' | 'indonesia_future' | 'world_history_future',
        TimeTravelLocationItem[]
      >
    >
  >({});
  const [isGeneratingTtLocations, setIsGeneratingTtLocations] = useState(false);
  const [zoomPreviewAsset, setZoomPreviewAsset] = useState<{ name: string; dataUrl: string } | null>(null);
  const [bridgedToolBadge, setBridgedToolBadge] = useState<{ toolTitle: string; isFashion3qv?: boolean } | null>(null);
  const [transferredCoverAsset, setTransferredCoverAsset] = useState<{ name: string; dataUrl: string; toolTitle: string } | null>(null);
  const { startToolFromStudio, consumeTransferredAsset } = useStudioBridgeStore();
  const [draft, setDraft] = useState(newDraft);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const [selectedSubcatId, setSelectedSubcatId] = useState<string>('');
  const [platform, setPlatform] = useState<Platform>(() => {
    if (isHydratingMatchingProject && currentProject?.platform) {
      return currentProject.platform;
    }
    return initialViralPreset.platform;
  });
  const [duration, setDuration] = useState<DurationRange>(() => {
    if (isHydratingMatchingProject && currentProject?.selectedIdea?.estimatedDuration) {
      if (initialCategoryId === 'time-travel' && !travelDurations.includes(currentProject.selectedIdea.estimatedDuration)) return '30s';
      return currentProject.selectedIdea.estimatedDuration;
    }
    return initialViralPreset.duration;
  });
  const [manualVisualStyle, setManualVisualStyle] = useState<{
    style: VisualStyle;
    forCategoryId: string;
    forRecId: VisualStyle;
  } | null>(() => {
    const hydratedStyle =
      isHydratingMatchingProject &&
      (currentProject?.selectedIdea?.visualStyle || currentProject?.contextProfile?.visualStyle);
    if (!hydratedStyle) return null;
    const rec = recommendVisualStyle({
      categoryId: initialCategoryId,
      topic: routeTopic,
    });
    if (hydratedStyle === rec.styleId) return null;
    return {
      style: hydratedStyle,
      forCategoryId: initialCategoryId,
      forRecId: rec.styleId,
    };
  });
  const [contextPreset] = useState<ContextProfilePreset>('indonesia_natural');
  const [preferredDialogLanguage, setDialogLanguage] = useState<DialogLanguage>(() => {
    if (isHydratingMatchingProject && currentProject?.contextProfile?.dialogLanguage) {
      return currentProject.contextProfile.dialogLanguage;
    }
    return initialViralPreset.dialogLanguage;
  });
  const [dialogueMode, setDialogueMode] = useState<DialogueMode>(() => {
    if (isHydratingMatchingProject && currentProject?.dialogueMode) {
      return currentProject.dialogueMode;
    }
    return initialViralPreset.dialogueMode;
  });
  const [dialoguePsychology, setDialoguePsychology] = useState<DialoguePsychologyMode>(() => {
    if (isHydratingMatchingProject && currentProject?.dialoguePsychology) {
      return currentProject.dialoguePsychology;
    }
    return 'auto';
  });
  const [generalCameraMode, setCameraMode] = useState<CameraPerspectiveMode>(() => {
    if (isHydratingMatchingProject && currentProject?.cameraMode) {
      return currentProject.cameraMode;
    }
    return initialViralPreset.cameraMode;
  });
  const [drama,setDrama]=useState(()=>{
    const d=initialDrama();
    const idea=isHydratingMatchingProject && initialCategoryId==='microdrama' ? currentProject?.selectedIdea : null;
    const text=initialCategoryId==='microdrama' && (routeTopic || idea?.premise);
    if(text){d.id='own';d.custom=text;}
    if(idea){
      d.cast=d.cast.map((p,i)=>({...p,...idea.dramaCast?.[i]}));
      d.cast[0].photo=idea.modelReferenceImage;
      d.cast[1].photo=idea.coStarReferenceImage;
    }
    return d;
  });
  const [additionalTheme, setAdditionalTheme] = useState(routeTopic);
  const [enhanceOriginalSeed, setEnhanceOriginalSeed] = useState<string>('');
  const [enhanceVariations, setEnhanceVariations] = useState<
    Array<{
      id: string;
      label: string;
      text: string;
      hookLine?: string;
      directionId?: string;
      directionLabel?: string;
      rationale?: string;
      isOriginal?: boolean;
    }>
  >([]);
  const [isEnhancingIdea, setIsEnhancingIdea] = useState(false);
  const [generationPhase, setGenerationPhase] = useState<'ideas' | 'enhance' | 'storyboard' | null>(null);
  // Real stage signals for the animated processing infographic (no timer-driven fake progress).
  const [storyboardProgressStage, setStoryboardProgressStage] = useState<StudioStoryboardStage>('writing');
  const [storyboardRenderExpected, setStoryboardRenderExpected] = useState(false);
  const [processingCompleted, setProcessingCompleted] = useState(false);
  const [completedProcessingKind, setCompletedProcessingKind] = useState<StudioProcessingKind>('storyboard');
  const processingDoneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [targetModelOverride, setTargetModelOverride] = useState<string | null>(null);
  const matchingProjectTargetModel =
    isHydratingMatchingProject && currentProject?.categoryId === selectedCategoryId
      ? currentProject?.targetModel
      : undefined;
  const targetModel =
    targetModelOverride ?? matchingProjectTargetModel ?? initialViralPreset.defaultTargetModel;

  const styleRecommendation = useMemo(() => {
    const dramaMode = selectedCategoryId === 'microdrama';
    const auto = !dramaMode && draft.mode !== 'own' && !['time-travel','affiliate-marketing'].includes(selectedCategoryId);
    const template = auto && selectedCategoryId !== 'product-story' && selectedTemplateId ? findCategoryTemplateById(selectedCategoryId, selectedTemplateId, 'id') : null;
    return studioStyle({
      categoryId: selectedCategoryId,
      subcategoryId: auto ? '' : selectedSubcatId,
      topic: dramaMode ? [drama.fightStyle, premise(drama), drama.notes].join(' ')
        : auto ? [template?.label, template?.description].join(' ') : additionalTheme,
      genre: dramaMode ? genreOf(drama) : '',
      choreography: dramaMode ? drama.fightStyle : '',
      korean: selectedCulturalStylePreset === 'korean_drama_realistic',
      reference: dramaMode ? (drama.cast.some(c=>c.photo) ? 'person' : '')
        : uploadedProductImage ? 'product' : uploadedModelImage || uploadedCoStarImage ? 'person' : '',
    });
  }, [selectedCategoryId, selectedSubcatId, selectedTemplateId, additionalTheme, draft.mode, drama,
    selectedCulturalStylePreset, uploadedProductImage, uploadedModelImage, uploadedCoStarImage]);

  // Two-way reactive sync: listen to settings updates from Settings page or external events
  useEffect(() => {
    const handlePrefsUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        if (detail.defaultModelId) setTargetModelOverride(detail.defaultModelId);
        if (detail.defaultVisualStyle) {
          if (detail.defaultVisualStyle === 'auto_category') {
            setManualVisualStyle(null);
          } else {
            setManualVisualStyle({
              style: detail.defaultVisualStyle,
              forCategoryId: selectedCategoryId,
              forRecId: styleRecommendation.styleId,
            });
          }
        }
        if (detail.defaultCameraMode) setCameraMode(detail.defaultCameraMode);
        if (detail.defaultPlatform) setPlatform(detail.defaultPlatform);
        if (detail.defaultDuration) setDuration(detail.defaultDuration);
        if (detail.defaultDialogLanguage && !SILENT_BY_DEFAULT_CATEGORIES.has(selectedCategoryId)) {
          setDialogLanguage(detail.defaultDialogLanguage);
        }
        if (detail.defaultDialogueMode) setDialogueMode(detail.defaultDialogueMode);
      }
    };
    window.addEventListener('fixprom:studio-prefs-updated', handlePrefsUpdated);
    return () => {
      window.removeEventListener('fixprom:studio-prefs-updated', handlePrefsUpdated);
    };
  }, [selectedCategoryId, styleRecommendation.styleId]);

  // Instant Two-Way Handlers: automatically save parameter modifications to project & studio prefs without overwriting sibling keys
  const handleTargetModelChange = (newModelId: string) => {
    setTargetModelOverride(newModelId);
    mergeAndSaveLocalStudioPreferences({ defaultModelId: newModelId });
  };


  const isUsingManualOverride =
    manualVisualStyle !== null &&
    manualVisualStyle.forCategoryId === selectedCategoryId;
  const affiliateLook = VISUAL_STYLES.find(style => style.id === affiliateStyle);
  const visualStyle: VisualStyle = selectedCategoryId === 'affiliate-marketing'
    ? (affiliateLook?.id as VisualStyle || 'ugc_handheld')
    : isUsingManualOverride
    ? manualVisualStyle.style
    : styleRecommendation.styleId;
  const isAutoRecommendedStyle = !isUsingManualOverride || visualStyle === styleRecommendation.styleId;

  const handleVisualStyleChange = (style: VisualStyle) => {
    if (style === styleRecommendation.styleId) {
      setManualVisualStyle(null);
    } else {
      setManualVisualStyle({
        style,
        forCategoryId: selectedCategoryId,
        forRecId: styleRecommendation.styleId,
      });
    }
  };

  const handlePlatformChange = (p: Platform) => {
    setPlatform(p);
    mergeAndSaveLocalStudioPreferences({ defaultPlatform: p }, { dispatchEvent: false });
  };

  const handleDurationChange = (d: DurationRange) => {
    setDuration(d);
    mergeAndSaveLocalStudioPreferences({ defaultDuration: d }, { dispatchEvent: false });
  };

  const handleDialogLanguageChange = (l: DialogLanguage) => {
    setDialogLanguage(l);
    if (l === 'none') {
      setDialogueMode('none');
      mergeAndSaveLocalStudioPreferences(
        { defaultDialogLanguage: l, defaultDialogueMode: 'none' },
        { dispatchEvent: false }
      );
      return;
    }
    if (dialogueMode === 'none') {
      setDialogueMode('auto');
      mergeAndSaveLocalStudioPreferences(
        { defaultDialogLanguage: l, defaultDialogueMode: 'auto' },
        { dispatchEvent: false }
      );
      return;
    }
    mergeAndSaveLocalStudioPreferences({ defaultDialogLanguage: l }, { dispatchEvent: false });
  };

  const handleDialogueModeChange = (m: DialogueMode) => {
    setDialogueMode(m);
    if (m === 'none') {
      setDialogLanguage('none');
      mergeAndSaveLocalStudioPreferences(
        { defaultDialogueMode: m, defaultDialogLanguage: 'none' },
        { dispatchEvent: false }
      );
      return;
    }
    if (dialogLanguage === 'none') {
      setDialogLanguage('indonesian');
      mergeAndSaveLocalStudioPreferences(
        { defaultDialogueMode: m, defaultDialogLanguage: 'indonesian' },
        { dispatchEvent: false }
      );
      return;
    }
    mergeAndSaveLocalStudioPreferences({ defaultDialogueMode: m }, { dispatchEvent: false });
  };

  const handleCameraModeChange = (m: CameraPerspectiveMode) => {
    setCameraMode(m);
    mergeAndSaveLocalStudioPreferences({ defaultCameraMode: m }, { dispatchEvent: false });
  };

  const handleDialoguePsychologyChange = (p: DialoguePsychologyMode) => {
    setDialoguePsychology(p);
    mergeAndSaveLocalStudioPreferences({ defaultDialoguePsychology: p }, { dispatchEvent: false });
  };

  // Visual gallery & progressive disclosure state
  const [isVisualGalleryOpen, setIsVisualGalleryOpen] = useState(false);
  const [showCategoryTools, setShowCategoryTools] = useState(false);
  const [showAdvancedParams, setShowAdvancedParams] = useState(false);

  // Result state
  const [isGenerating, setIsGenerating] = useState(false);
  const [ideas, setIdeas] = useState<ContentIdea[]>([]);
  const [developingIdeaId, setDevelopingIdeaId] = useState<string | null>(null);
  const storyboardResultRef = useRef<HTMLDivElement>(null);
  const ideaInputSectionRef = useRef<HTMLDivElement>(null);

  const rawLocalizedCategories = getLocalizedCategories(language);
  const localizedCategories = sortCategoriesWithHighlights(
    rawLocalizedCategories.filter((cat) => !deletedCategoryIds.includes(cat.id)),
    categoryHighlights,
    categoryOrder
  );
  const activeCategory = (selectedCategoryId && !deletedCategoryIds.includes(selectedCategoryId)
    ? getCategoryById(selectedCategoryId, language)
    : null) || localizedCategories[0];
  const resultPresentation = getIdeaResultPresentation(activeCategory.id, language);
  const dialogLanguage = resolveCategoryDialogueLanguage(activeCategory.id, preferredDialogLanguage);
  const isMicrodramaCategory = isPrimaryMicrodramaCategory(activeCategory.id);
  const isAffiliate = activeCategory.id === 'affiliate-marketing';
  const affiliateStyles = [
    ...productFields('affiliate-marketing').find(f => f.id === 'visualStyleId')!.options,
    { id: 'mirror', label: t('Menghadap Cermin', 'Mirror Selfie') },
  ];
  const affiliateLabel = affiliateLook?.name || affiliateStyles.find(o => o.id === affiliateStyle)?.label;
  const affiliatePreview = affiliateStyle === 'mirror'
    ? '/previews/studio/affiliate-mirror.webp'
    : getVisualStyleById(visualStyle).sampleImageUrl;
  const isTravel = activeCategory.id === 'time-travel';
  const [travelCamera, setTravelCamera] = useState<CameraPerspectiveMode>(() =>
    isHydratingMatchingProject && currentProject?.categoryId === 'time-travel' &&
    ['vlog_host','first_person_pov'].includes(currentProject.cameraMode || '') ? currentProject.cameraMode! : 'auto');
  const cameraMode = isAffiliate
    ? (affiliateStyle === 'pov' ? 'first_person_pov' : 'auto')
    : isTravel ? travelCamera : generalCameraMode;
  const [travelSources, setTravelSources] = useState<{title:string;text:string;url:string}[] | null>(null);
  const dramaCast=isMicrodramaCategory?drama.cast.map(({name,role,relationship,photo},i)=>({
    name,role,relationship,photo:hasVisualBundleAccess && i>=2?photo:undefined,
  })):undefined;
  const dramaText = isMicrodramaCategory ? dramaBrief({topic:premise(drama),genre:genreOf(drama),style:selectedCulturalStylePreset,cast:drama.cast,notes:drama.notes}) : '';
  const automatic = !isMicrodramaCategory && !isTravel && !isAffiliate && draft.mode !== 'own';
  const brief = compileBrief(activeCategory.id, automatic ? {} : draft, automatic ? '' : additionalTheme);
  const validSubcatId = !automatic && !isMicrodramaCategory && !isTravel && activeCategory.subcategories.some(s=>s.id===selectedSubcatId)
    ? selectedSubcatId : automatic ? animalHumanlikeSelection(activeCategory.id, '', selectedTemplateId) : '';
  const activeSubcatObj = validSubcatId
    ? activeCategory.subcategories.find((s) => s.id === validSubcatId)
    : undefined;

  // Archetype-aware format & labels (commercial/ad strictly limited to commercial categories)
  const activeArchetype = getContentArchetype(activeCategory.id);
  const storyboardType: 'clip' | 'ad' =
    activeArchetype === 'commercial' ? commercialStoryboardType : 'clip';
  const archetypeLabels = getArchetypeLabels(activeArchetype, language as 'id' | 'en');
  const isAdOrAffiliateCategory =
    activeCategory.id === 'affiliate-marketing' ||
    activeCategory.id === 'product-story' ||
    (activeArchetype === 'commercial' && storyboardType === 'ad');
  const mediaRule = getCategoryMediaRule(activeCategory.id, isAdOrAffiliateCategory ? 'ad' : 'clip');
  const effectiveReferenceLockMode: ReferenceLockMode = isTravel
    ? 'face_only_adaptive'
    : manualLockModeOverride && manualLockModeOverride.catId === activeCategory.id
      ? manualLockModeOverride.mode
      : normalizeReferenceLockMode(mediaRule.defaultLockMode, activeCategory.id);
  const storyboardCreditMode = resolveStoryboardCreditMode({
    isReferenceBundleEnabled,
    isPaid,
    canAccessVisualBundle: hasVisualBundleAccess,
    categoryId: activeCategory.id,
  });
  const activeReferenceBundleMode = storyboardCreditMode.activeBundleMode;
  const activeProductImgDataUrl =
    activeReferenceBundleMode && !isTravel && !isMicrodramaCategory && mediaRule.supportsProductUpload
      ? uploadedProductImage?.dataUrl
      : undefined;
  const affiliateBundleCost = openRouterActive ? 0 : resolveStoryboardCreditMode({isPaid, isReferenceBundleEnabled: true, canAccessVisualBundle: true}).creditCost;
  const affiliateReady = Boolean(productBrandName.trim() && additionalTheme.trim() && activeProductImgDataUrl);
  const activeModelImgDataUrl = isTravel
    ? uploadedModelImage?.dataUrl
    : isMicrodramaCategory
      ? (hasVisualBundleAccess ? drama.cast[0].photo : undefined)
      : activeReferenceBundleMode && mediaRule.supportsModelUpload
        ? uploadedModelImage?.dataUrl
        : undefined;
  const activeCoStarImgDataUrl = isMicrodramaCategory ? (hasVisualBundleAccess ? drama.cast[1].photo : undefined) :
    activeReferenceBundleMode && !isTravel && mediaRule.supportsCoStarUpload
      ? uploadedCoStarImage?.dataUrl
      : undefined;
  const isEpisodicSupported = isEpisodicCategorySupported(activeCategory.id);
  const activeViralPreset = useMemo(() => getCategoryViralPreset(activeCategory.id), [activeCategory.id]);
  const activeNarrativeTaxonomy = useMemo(
    () => getCategoryNarrativeTaxonomy(activeCategory.id),
    [activeCategory.id]
  );
  const effectiveTropeArchetype = normalizeCategoryTropeId(
    selectedTropeArchetype,
    activeCategory.id
  ) as MicrodramaTropeArchetype;
  const effectiveCliffhangerStyle = (
    activeCategory.id === 'affiliate-marketing'
      ? 'auto'
      : normalizeCategoryClosingId(selectedCliffhangerStyle, activeCategory.id)
  ) as MicrodramaCliffhangerStyle;
  const effectiveStoryFormat: StoryFormat = isMicrodramaCategory ? selectedStoryFormat : 'mini_series';
  const effectiveStoryType: MicrodramaStoryType = isMicrodramaCategory
    ? (normalizeMicrodramaStoryType(selectedStoryType) as MicrodramaStoryType)
    : 'auto';
  const effectiveTotalEpisodes: EpisodeCountPreset = isEpisodicSupported
    ? (isMicrodramaCategory
        ? resolveStoryEpisodeCount({
            storyFormat: effectiveStoryFormat,
            episodeCountMode: selectedEpisodeCountMode,
            totalEpisodes: selectedEpisodeCount,
            premise: [additionalTheme, activeSubcatObj?.name, activeSubcatObj?.description, activeCategory.name, activeCategory.description].filter(Boolean).join(' '),
            categoryId: activeCategory.id,
          }) as EpisodeCountPreset
        : selectedEpisodeCount)
    : 1;
  const activeEpisodicConfig: EpisodicProductionConfig | undefined = isEpisodicSupported
    ? {
        enabled: effectiveTotalEpisodes > 1 || isMicrodramaCategory,
        totalEpisodes: effectiveTotalEpisodes,
        episodeNumber: 1,
        storyFormat: effectiveStoryFormat,
        episodeCountMode: isMicrodramaCategory ? selectedEpisodeCountMode : 'manual',
        tropeArchetype: effectiveTropeArchetype,
        cliffhangerStyle: effectiveCliffhangerStyle,
        ...(isMicrodramaCategory
          ? {
              culturalStylePreset: selectedCulturalStylePreset,
              storyType: effectiveStoryType,
            }
          : {}),
      }
    : undefined;
  const activeStoryboardCost = openRouterActive ? 0 : storyboardCreditMode.creditCost +
    (isMicrodramaCategory && !activeReferenceBundleMode && Boolean(drama.cast.some(c=>c.photo) && hasVisualBundleAccess) ? 1 : 0);
  const activeAspectRatio =
    platform === 'multi_platform'
      ? '16:9'
      : platform === 'facebook_reels'
      ? '1:1'
      : '9:16';
  const activePanelMode: AdaptivePanelMode = isTravel ? 'auto' :
    panelModeOverride && panelModeOverride.catId === activeCategory.id
      ? panelModeOverride.mode
      : 'auto';
  const activePanelSpec = resolveEffectivePanelSpec({
    mode: activePanelMode,
    categoryId: activeCategory.id,
    subcategoryId: validSubcatId,
    duration,
    isAdOrAffiliate: isAdOrAffiliateCategory,
    totalEpisodes: effectiveTotalEpisodes,
    aspectRatio: activeAspectRatio,
  });
  const isUsingCalibratedViralPreset =
    duration === activeViralPreset.duration &&
    platform === activeViralPreset.platform &&
    cameraMode === activeViralPreset.cameraMode &&
    dialogLanguage === activeViralPreset.dialogLanguage &&
    (dialogLanguage === 'none' || dialogueMode === activeViralPreset.dialogueMode) &&
    (!isEpisodicSupported || effectiveTotalEpisodes === activeViralPreset.defaultEpisodes) &&
    activePanelMode === 'auto' &&
    isAutoRecommendedStyle;
  const handleReapplyCategoryViralPreset = () => {
    setDuration(activeViralPreset.duration);
    setPlatform(activeViralPreset.platform);
    setCameraMode(activeViralPreset.cameraMode);
    setDialogLanguage(activeViralPreset.dialogLanguage);
    setDialogueMode(activeViralPreset.dialogueMode);
    setCommercialStoryboardType(activeViralPreset.storyboardType);
    setSelectedEpisodeCount(activeViralPreset.defaultEpisodes);
    setTargetModelOverride(null);
    setPanelModeOverride(null);
    setManualVisualStyle(null);
    setSelectedTropeArchetype('auto');
    setSelectedCliffhangerStyle('auto');
    if (isMicrodramaCategory) {
      setSelectedEpisodeCountMode('manual');
      setSelectedStoryFormat('microdrama');
      setSelectedStoryType('auto');
      setSelectedCulturalStylePreset('indonesia_modern');
    }
  };
  const activeModelActingSpec = getCategoryModelActingSpec(activeCategory.id, {
    referenceLockMode: effectiveReferenceLockMode,
    cameraMode,
  });
  // Strictly isolated: Time Travel location preset ONLY applies when activeCategory.id === 'time-travel'
  const allCustomTimeTravelLocations = useMemo(
    () =>
      Object.values(aiTimeTravelLocationsByGroup).flatMap((items) =>
        Array.isArray(items) ? items : []
      ),
    [aiTimeTravelLocationsByGroup]
  );
  const effectiveTimeTravelLocationId =
    !automatic && activeCategory.id === 'time-travel' && selectedTimeTravelLocationId
      ? selectedTimeTravelLocationId
      : undefined;
  const activeTimeTravelPreset = effectiveTimeTravelLocationId
    ? getTimeTravelLocationById(effectiveTimeTravelLocationId, allCustomTimeTravelLocations)
    : null;
  const moment = travelEvents.find(event => event.id === effectiveTimeTravelLocationId);
  const travelTopic = activeTimeTravelPreset
    ? [activeTimeTravelPreset.titleId, activeTimeTravelPreset.eraBadge, moment?.peak, activeTimeTravelPreset.researchFactId].filter(Boolean).join(' · ')
    : additionalTheme.trim();
  const travelReading = travelSources && (
    <p className="text-xs">
      {travelSources.length ? 'Bacaan latar di Wikipedia · ' : 'Sumber daring tidak tersedia. Adegan bersifat ilustratif.'}
      {travelSources.map(ref => (
        <a key={ref.url} className="underline mr-3" href={ref.url} target="_blank" rel="noopener noreferrer">
          {ref.title}
        </a>
      ))}
    </p>
  );
  const travelReady = Boolean(travelTopic && hasVisualBundleAccess && !isMovedTimeTravelLocation(effectiveTimeTravelLocationId));
  const prepareTravel = async () => {
    if (activeTimeTravelPreset) return travelTopic;
    const refs = await researchTravel(travelTopic);
    setTravelSources(refs);
    return researchBrief(travelTopic,refs);
  };
  const activeCustomTimeTravelLocation =
    activeTimeTravelPreset &&
    allCustomTimeTravelLocations.some((l) => l.id === activeTimeTravelPreset.id)
      ? activeTimeTravelPreset
      : undefined;
  const travelSpectacleMode = isTravel && isDrasticTimeTravelEvent({
    locationId: effectiveTimeTravelLocationId || activeTimeTravelPreset?.id || '',
    customLocation: activeCustomTimeTravelLocation || activeTimeTravelPreset || null,
    userBrief: [additionalTheme, travelTopic].filter(Boolean).join('\n'),
  });
  // Holds the final "all green" frame briefly so the creator sees real completion before the overlay closes.
  const flashProcessingDone = (kind: StudioProcessingKind) => {
    if (processingDoneTimerRef.current) clearTimeout(processingDoneTimerRef.current);
    setCompletedProcessingKind(kind);
    setProcessingCompleted(true);
    processingDoneTimerRef.current = setTimeout(() => {
      processingDoneTimerRef.current = null;
      setProcessingCompleted(false);
    }, 700);
  };

  useEffect(
    () => () => {
      if (processingDoneTimerRef.current) clearTimeout(processingDoneTimerRef.current);
    },
    []
  );

  const handleRegenerateTimeTravelLocations = async () => {
    if (!openRouterActive && !hasSufficientCredits(1)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: 'Generate ulang daftar lokasi Time Travel membutuhkan 1 Kredit AI.',
      });
      navigate('/pricing');
      return;
    }
    const activeGroupItems =
      aiTimeTravelLocationsByGroup[selectedTimeTravelGroup] ||
      TIME_TRAVEL_LOCATIONS.filter((l) => l.group === selectedTimeTravelGroup);
    setIsGeneratingTtLocations(true);
    try {
      const freshLocations = await generateTimeTravelLocations({
        group: selectedTimeTravelGroup,
        existingTitles: activeGroupItems.map((l) => l.titleId),
        count: 6,
        userBrief: additionalTheme.trim() || undefined,
        cameraMode,
      });
      setAiTimeTravelLocationsByGroup((prev) => ({
        ...prev,
        [selectedTimeTravelGroup]: freshLocations,
      }));
      if (
        selectedTimeTravelLocationId &&
        activeGroupItems.some((l) => l.id === selectedTimeTravelLocationId)
      ) {
        setSelectedTimeTravelLocationId('');
      }
      if(!openRouterActive) await deductCredits(1, 'generate_time_travel_locations');
      showToast({
        type: 'success',
        title: `${freshLocations.length} Lokasi Time Travel Baru Siap! (-1 Kredit AI)`,
        message: 'Daftar lokasi pada tab aktif telah diperbarui dengan kejadian terkenal & sudut tak terduga.',
      });
      flashProcessingDone('time_travel');
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menggenerate Lokasi Time Travel',
        message: err?.message || 'Silakan coba lagi sebentar.',
      });
    } finally {
      setIsGeneratingTtLocations(false);
    }
  };

  // Start clean when entering /studio normally (keeping finished storyboards safely archived in Proyek Saya)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      !isExplicitProjectResultRoute(window.location.search) &&
      useProjectStore.getState().currentProject
    ) {
      clearSessionStoryboardLosslessPngExcept();
      useProjectStore.getState().archiveCurrentProjectToHistory();
    }
  }, []);

  // Auto-scroll & sync category when unified Storyboard Result Panel is opened from /projects (/studio?view=result)
  useEffect(() => {
    if (location.search.includes('view=result') && currentProject?.scenes?.length) {
      setStudioStep('configure_params');
      setDismissedStoryboardProjectId(null);
      setActiveSessionStoryboardId(currentProject.id);

      setTimeout(() => {
        (storyboardResultRef.current?.querySelector('[data-storyboard-image]') ?? storyboardResultRef.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [location.search, currentProject?.id, currentProject?.categoryId, currentProject?.scenes?.length, isCategoryAccessible]);

  // Register global navigation lock whenever AI generation / storyboard bundle render is actively running
  const isStudioBusy = isGenerating || isEnhancingIdea || Boolean(developingIdeaId);
  const activeProcessingKind: StudioProcessingKind | null = isGeneratingTtLocations
    ? 'time_travel'
    : generationPhase === 'ideas'
    ? 'ideas'
    : generationPhase === 'enhance'
    ? 'enhance'
    : generationPhase === 'storyboard' || Boolean(developingIdeaId)
    ? 'storyboard'
    : null;
  const processingOverlayKind = activeProcessingKind || completedProcessingKind;
  const processingOverlayVisible = Boolean(activeProcessingKind) || processingCompleted;
  const processingOverlayCompleted = processingCompleted && !activeProcessingKind;
  useRegisterActiveRenderTask(
    'idea-studio-active-render',
    isStudioBusy,
    generationPhase === 'storyboard'
      ? isTravel
        ? 'Menyusun naskah & prompt storyboard Time Travel...'
        : 'Menyusun naskah JSON & merender gambar storyboard...'
      : generationPhase === 'enhance'
      ? 'Mengoptimalkan ide konten AI...'
      : 'Men-generate daftar ide konten AI...',
    generationPhase === 'storyboard'
      ? isTravel
        ? 'Compiling Time Travel storyboard prompts...'
        : 'Compiling storyboard JSON & rendering visual grid...'
      : generationPhase === 'enhance'
      ? 'Optimizing AI content idea...'
      : 'Generating AI content ideas...'
  );

  const showStoryboardResultPanel = shouldShowStudioStoryboardResult({
    currentProject,
    selectedCategoryId: activeCategory.id,
    dismissedProjectId: dismissedStoryboardProjectId,
    activeSessionProjectId: activeSessionStoryboardId,
  });

  const hasActiveDraftInCurrentCategory = evaluateCategorySwitchGuard({
    currentCategoryId: activeCategory.id,
    nextCategoryId: '__probe_other_category__',
    additionalTheme: additionalTheme || brief.summary || validSubcatId,
    productBrandName,
    hasUploadedModelImage: Boolean(uploadedModelImage || uploadedCoStarImage),
    hasUploadedProductImage: Boolean(uploadedProductImage),
    hasTransferredCoverAsset: Boolean(transferredCoverAsset),
    selectedTimeTravelLocationId,
    ideas,
    isReferenceBundleEnabled: activeReferenceBundleMode,
    language: language === 'en' ? 'en' : 'id',
  }).isDirty;

  /**
   * Clears previous storyboard output (Code Block 1, Code Block 2, rendered grid, generated idea cards)
   * and topic-specific fields in the SAME category while keeping parameter preferences (Visual Style,
   * Duration, Platform, Dialog Language) intact and keeping the finished storyboard saved in Proyek Saya.
   */
  const resetTopicInSameCategory = (options?: {
    nextIdeaText?: string;
    nextBrandName?: string;
    nextTimeTravelLocationId?: string;
    showNotice?: boolean;
    scrollToInput?: boolean;
  }) => {
    clearSessionStoryboardLosslessPngExcept();
    useProjectStore.getState().archiveCurrentProjectToHistory();
    setActiveSessionStoryboardId(null);
    setDismissedStoryboardProjectId(null);

    setDraft(newDraft());
    setSelectedTemplateId('');
    setAffiliateStyle('vlog');
    setAffiliateCta('');
    setSelectedSubcatId('');
    setAdditionalTheme(options?.nextIdeaText ?? '');
    setEnhanceOriginalSeed('');
    setEnhanceVariations([]);
    setProductBrandName(options?.nextBrandName ?? '');
    setDrama(initialDrama());
    setTravelSources(null);
    setSelectedTimeTravelLocationId(options?.nextTimeTravelLocationId ?? '');
    setIsReferenceBundleEnabled(false);
    setUploadedModelImage(null);
    setUploadedCoStarImage(null);
    setUploadedProductImage(null);
    setTransferredCoverAsset(null);
    setBridgedToolBadge(null);
    setManualLockModeOverride(null);
    setShowAdvancedParams(false);
    setIdeas([]);

    if (location.search.includes('view=result')) {
      navigate('/studio?step=params', { replace: true });
    }

    if (options?.showNotice) {
      showToast({
        type: 'info',
        title: t('Sesi Topik Baru Siap', 'New Topic Session Ready'),
        message: t(
          'Hasil storyboard sebelumnya telah dibersihkan dari layar dan tetap tersimpan aman di menu Proyek Saya.',
          'Previous storyboard output was cleared from screen and remains safely saved in My Projects.'
        ),
      });
    }

    if (options?.scrollToInput) {
      setTimeout(() => {
        ideaInputSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  };

  const enterCategoryParametersView = () => {
    setStudioStep('configure_params');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleReturnToCategoryGallery = () => {
    if (showStoryboardResultPanel) {
      resetTopicInSameCategory({ showNotice: false });
    }
    setStudioStep('select_category');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  // Private to this signed-in, mounted Studio. Photos never enter shared preferences.
  const captureInputs = () => ({
    draft, drama, additionalTheme, selectedSubcatId, productBrandName, affiliateStyle, affiliateCta,
    isReferenceBundleEnabled, uploadedProductImage, uploadedModelImage, uploadedCoStarImage,
    transferredCoverAsset, bridgedToolBadge, manualLockModeOverride, manualVisualStyle, panelModeOverride,
    targetModelOverride, selectedTimeTravelLocationId, travelSources, travelCamera, commercialStoryboardType,
    selectedEpisodeCount, selectedTropeArchetype, selectedCliffhangerStyle, selectedStoryFormat,
    selectedEpisodeCountMode, selectedStoryType, selectedCulturalStylePreset, dialogueMode, dialoguePsychology,
    generalCameraMode, ideas, enhanceOriginalSeed, enhanceVariations,
  });
  const drafts = useRef(new Map<string,ReturnType<typeof captureInputs>>());
  const categoryEpoch = useRef(0);

  const applyCategorySwitchAndReset = (
    nextCategoryId: string,
    nextSubcatId: string,
    nextCategoryName: string,
    showResetToast: boolean
  ) => {
    if (selectedCategoryId===nextCategoryId) {
      enterCategoryParametersView();
      return;
    }
    drafts.current.set(selectedCategoryId,captureInputs());
    const saved = drafts.current.get(nextCategoryId);
    drafts.current.delete(nextCategoryId);
    categoryEpoch.current++;
    const nextPreset = getCategoryViralPreset(nextCategoryId);
    setSelectedCategoryId(nextCategoryId);
    setSelectedSubcatId(saved?.selectedSubcatId ?? nextSubcatId);
    enterCategoryParametersView();
    clearSessionStoryboardLosslessPngExcept();
    useProjectStore.getState().archiveCurrentProjectToHistory();
    setActiveSessionStoryboardId(null);
    setDismissedStoryboardProjectId(null);
    setZoomPreviewAsset(null);
    setShowAdvancedParams(false);
    setDraft(saved?.draft ? { ...saved.draft, mode: saved.draft.mode === 'own' ? 'own' : 'auto' } : newDraft());
    setSelectedTemplateId('');
    setSelectedTemplateId('');
    setDrama(saved?.drama ?? initialDrama());
    setAdditionalTheme(saved?.additionalTheme ?? '');
    setEnhanceOriginalSeed(saved?.enhanceOriginalSeed ?? '');
    setEnhanceVariations(saved?.enhanceVariations ?? []);
    setProductBrandName(saved?.productBrandName ?? '');
    setAffiliateStyle(saved?.affiliateStyle ?? 'vlog');
    setAffiliateCta(saved?.affiliateCta ?? '');
    setIsReferenceBundleEnabled(saved?.isReferenceBundleEnabled ?? false);
    setUploadedModelImage(saved?.uploadedModelImage ?? null);
    setUploadedCoStarImage(saved?.uploadedCoStarImage ?? null);
    setUploadedProductImage(saved?.uploadedProductImage ?? null);
    setTransferredCoverAsset(saved?.transferredCoverAsset ?? null);
    setBridgedToolBadge(saved?.bridgedToolBadge ?? null);
    setManualLockModeOverride(saved?.manualLockModeOverride ?? null);
    setManualVisualStyle(saved?.manualVisualStyle ?? null);
    setPanelModeOverride(saved?.panelModeOverride ?? null);
    setTargetModelOverride(saved?.targetModelOverride ?? null);
    setSelectedTimeTravelLocationId(saved?.selectedTimeTravelLocationId ?? '');
    setTravelSources(saved?.travelSources ?? null);
    setTravelCamera(saved?.travelCamera ?? 'auto');
    setCommercialStoryboardType(saved?.commercialStoryboardType ?? nextPreset.storyboardType);
    setSelectedEpisodeCount(saved?.selectedEpisodeCount ?? nextPreset.defaultEpisodes);
    setSelectedTropeArchetype(saved?.selectedTropeArchetype ?? 'auto');
    setSelectedCliffhangerStyle(saved?.selectedCliffhangerStyle ?? 'auto');
    setSelectedStoryFormat(saved?.selectedStoryFormat ?? 'microdrama');
    setSelectedEpisodeCountMode(saved?.selectedEpisodeCountMode ?? (nextCategoryId === 'microdrama' ? 'manual' : 'auto'));
    setSelectedStoryType(saved?.selectedStoryType ?? 'auto');
    setSelectedCulturalStylePreset(saved?.selectedCulturalStylePreset ?? 'indonesia_modern');
    const supported = studioCategoryDurations(nextCategoryId);
    if (!supported.includes(duration)) setDuration(nextPreset.duration);
    setCameraMode(saved?.generalCameraMode ?? nextPreset.cameraMode);
    if (nextPreset.dialogLanguage==='none' || preferredDialogLanguage==='none') setDialogLanguage(nextPreset.dialogLanguage);
    setDialogueMode(saved?.dialogueMode ?? nextPreset.dialogueMode);
    setDialoguePsychology(saved?.dialoguePsychology ?? 'auto');
    setIdeas(saved?.ideas ?? []);

    if (location.search.includes('view=result')) {
      navigate('/studio?step=params', { replace: true });
    }

    if (showResetToast) {
      showToast({
        type: 'info',
        title: t(`Beralih ke "${nextCategoryName}"`, `Switched to "${nextCategoryName}"`),
        message: t(
          'Draf setiap kategori disimpan terpisah selama sesi Studio ini.',
          'Drafts stay separate for each category during this Studio session.'
        ),
      });
    }
  };

  const categoryGroups = [
    'all',
    'Storytelling & Entertainment',
    'Visual & AI Creativity',
    'Education, Facts & Mystery',
    'Social & Short-form Formats',
    'How-To & Viral Knowledge',
  ];

  const normalizedCategorySearch = categorySearch.trim().toLowerCase();
  const filteredCategories = localizedCategories.filter((cat) => {
    const matchGroup = selectedGroupId === 'all' || cat.group === selectedGroupId || (cat.groupEn && cat.groupEn === selectedGroupId);
    const matchSearch =
      normalizedCategorySearch === '' ||
      cat.name.toLowerCase().includes(normalizedCategorySearch) ||
      cat.description.toLowerCase().includes(normalizedCategorySearch) ||
      (cat.nameEn && cat.nameEn.toLowerCase().includes(normalizedCategorySearch)) ||
      (cat.descriptionEn && cat.descriptionEn.toLowerCase().includes(normalizedCategorySearch)) ||
      cat.subcategories.some(
        (sub) =>
          sub.name.toLowerCase().includes(normalizedCategorySearch) ||
          sub.description.toLowerCase().includes(normalizedCategorySearch) ||
          (sub.nameEn && sub.nameEn.toLowerCase().includes(normalizedCategorySearch)) ||
          (sub.descriptionEn && sub.descriptionEn.toLowerCase().includes(normalizedCategorySearch)),
      );
    return matchGroup && matchSearch;
  });

  useEffect(() => {
    if (categoryVisibility[selectedCategoryId]?.studio || deletedCategoryIds.includes(selectedCategoryId)) {
      const firstVisible = localizedCategories.find(
        (cat) => !categoryVisibility[cat.id]?.studio && isCategoryAccessible(cat.id)
      ) || localizedCategories.find((cat) => !categoryVisibility[cat.id]?.studio) || localizedCategories[0];
      if (firstVisible && firstVisible.id !== selectedCategoryId) {
        applyCategorySwitchAndReset(firstVisible.id, '', firstVisible.name, false);
      }
    }
  }, [categoryVisibility, deletedCategoryIds, selectedCategoryId, localizedCategories, isCategoryAccessible]);

  const ideasResultRef = useRef<HTMLElement | null>(null);

  const submittingStoryboard = useRef(false);
  const handleDevelopIdea = async (idea: ContentIdea) => {
    if (isStudioBusy || submittingStoryboard.current) return;
    const ideaWords = `${idea.title} ${idea.hook} ${idea.premise} ${idea.synopsis}`.split(/\s+/).filter(Boolean).length;
    const storyboardAction = storyboardCreditMode.storyboardAction;
    const creditCalculation = calculateActionCredits(storyboardAction, ideaWords, {
      hasVisionImages: false,
    });
    const storyboardCost = isTravel ? 3 : (activeReferenceBundleMode || isMicrodramaCategory) ? activeStoryboardCost : creditCalculation.totalCost;

    // Check Credits
    if (!openRouterActive && !hasSufficientCredits(storyboardCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: isPaid
          ? t(
              'Saldo kredit Anda tidak mencukupi untuk menyusun storyboard ini. Silakan Top-Up kredit tambahan.',
              'Not enough credits to develop this storyboard. Please top up your credit balance.'
            )
          : t(
              'Kuota kredit Free Trial Anda telah habis. Tingkatkan ke Creator Pro atau Studio Business untuk menyusun storyboard penuh.',
              'Your Free Trial credits are exhausted. Upgrade to Creator Pro or Studio Business to continue.'
            ),
      });
      navigate('/pricing');
      return;
    }

    submittingStoryboard.current = true;
    setDevelopingIdeaId(idea.id);
    setGenerationPhase('storyboard');
    setStoryboardProgressStage('writing');
    setStoryboardRenderExpected(Boolean(activeReferenceBundleMode));
    try {
      // 1. Generate Storyboard scenes, Character Bible & World Bible first
      const isAdOrAffiliate =
        idea.categoryId === 'affiliate-marketing' ||
        idea.categoryId === 'product-story' ||
        (getContentArchetype(idea.categoryId) === 'commercial' && (idea.storyboardType === 'ad' || storyboardType === 'ad'));
      const resolvedIdeaPanelSpec = resolveEffectivePanelSpec({
        mode: activePanelMode,
        explicitPanelCount:
          activePanelMode === 'auto' && typeof idea.recommendedPanelCount === 'number'
            ? idea.recommendedPanelCount
            : undefined,
        categoryId: idea.categoryId,
        subcategoryId: idea.subcategoryId || validSubcatId,
        duration,
        isAdOrAffiliate,
        totalEpisodes: isEpisodicCategorySupported(idea.categoryId)
          ? normalizeEpisodeCountPreset(
              idea.seriesBible?.totalEpisodes ||
                idea.episodicConfig?.totalEpisodes ||
                effectiveTotalEpisodes,
              idea.categoryId
            )
          : 1,
        aspectRatio: activeAspectRatio,
      });
      const sceneCount = resolvedIdeaPanelSpec.panelCount;
      const activeModel = targetModel || currentProject?.targetModel || savedStudioPrefs?.defaultModelId || 'universal-neutral';
      const resolvedModelRef = activeReferenceBundleMode
        ? activeModelImgDataUrl || idea.modelReferenceImage
        : undefined;
      const resolvedCoStarRef =
        activeReferenceBundleMode && mediaRule.supportsCoStarUpload
          ? activeCoStarImgDataUrl || idea.coStarReferenceImage
          : undefined;
      const resolvedProductRef = activeReferenceBundleMode
        ? activeProductImgDataUrl || idea.productReferenceImage
        : undefined;
      const storedModelRef = isTravel ? (activeModelImgDataUrl || idea.modelReferenceImage) : resolvedModelRef;
      const ideaTotalEpisodes = isEpisodicCategorySupported(idea.categoryId)
        ? normalizeEpisodeCountPreset(
            idea.seriesBible?.totalEpisodes ||
              idea.episodicConfig?.totalEpisodes ||
              effectiveTotalEpisodes,
            idea.categoryId
          )
        : 1;
      const resolvedIdeaTrope = normalizeCategoryTropeId(
        effectiveTropeArchetype !== 'auto'
          ? effectiveTropeArchetype
          : idea.categoryId === activeCategory.id
          ? effectiveTropeArchetype
          : idea.tropeArchetype || idea.episodicConfig?.tropeArchetype || 'auto',
        idea.categoryId
      ) as MicrodramaTropeArchetype;
      const resolvedIdeaClosing = (
        idea.categoryId === 'affiliate-marketing'
          ? 'auto'
          : normalizeCategoryClosingId(
              effectiveCliffhangerStyle !== 'auto'
                ? effectiveCliffhangerStyle
                : idea.categoryId === activeCategory.id
                ? effectiveCliffhangerStyle
                : idea.cliffhangerStyle || idea.episodicConfig?.cliffhangerStyle || 'auto',
              idea.categoryId
            )
      ) as MicrodramaCliffhangerStyle;
      const resolvedIdeaStoryType = normalizeMicrodramaStoryType(
        idea.categoryId === activeCategory.id
          ? selectedStoryType
          : idea.episodicConfig?.storyType || idea.seriesBible?.storyType || 'auto'
      ) as MicrodramaStoryType;
      const resolvedStoryDialogueMode: DialogueMode =
        dialogLanguage === 'none' || dialogueMode === 'none'
          ? 'none'
          : dialogueMode !== 'auto'
          ? dialogueMode
          : idea.categoryId === activeCategory.id
          ? dialogueMode
          : idea.dialogueMode || 'auto';
      const resolvedIdeaSeriesBible =
        ideaTotalEpisodes > 1
          ? normalizeSeriesBible(idea.seriesBible, {
              categoryId: idea.categoryId,
              title: idea.title,
              hook: idea.hook,
              premise: idea.premise,
              conflict: idea.conflict,
              ending: idea.ending,
              suggestedLocation: idea.suggestedLocation,
              totalEpisodes: ideaTotalEpisodes,
              tropeArchetype: resolvedIdeaTrope,
              storyType: resolvedIdeaStoryType,
            })
          : undefined;
      const resolvedIdeaEpisodicCfg: EpisodicProductionConfig | undefined =
        isEpisodicCategorySupported(idea.categoryId) &&
        (ideaTotalEpisodes > 1 || isPrimaryMicrodramaCategory(idea.categoryId))
          ? {
              enabled: true,
              totalEpisodes: ideaTotalEpisodes,
              episodeNumber: 1,
              storyFormat: idea.episodicConfig?.storyFormat || (isPrimaryMicrodramaCategory(idea.categoryId) ? selectedStoryFormat : 'mini_series'),
              episodeCountMode: 'manual',
              tropeArchetype: resolvedIdeaTrope,
              cliffhangerStyle: resolvedIdeaClosing,
              ...(isPrimaryMicrodramaCategory(idea.categoryId)
                ? {
                    culturalStylePreset: normalizeMicrodramaCulturalStylePreset(
                      idea.episodicConfig?.culturalStylePreset || selectedCulturalStylePreset,
                      idea.categoryId
                    ),
                    storyType: resolvedIdeaStoryType,
                  }
                : {}),
              ...(resolvedIdeaSeriesBible ? { seriesBible: resolvedIdeaSeriesBible } : {}),
            }
          : undefined;

      const developed = await developStoryFromIdea(
        idea,
        sceneCount,
        activeModel,
        dialogLanguage,
        {
          platform,
          visualStyle,
          duration,
          storyboardType,
          panelMode: activePanelMode,
          targetSceneCount: sceneCount,
          productBrandName: productBrandName.trim(),
          targetAudience: idea.targetAudience || brief.audience,
          customTopic: (idea.userBrief || brief.text || '').trim(),
          subcategoryId: idea.subcategoryId || validSubcatId,
          subcatName: idea.subcatName || activeSubcatObj?.name,
          subcatDescription: idea.subcatDescription || activeSubcatObj?.description,
          creativeFramework: idea.creativeFramework || activeCategory.creativeFramework,
          hookStyle: idea.hookStyle || activeCategory.hookStyle,
          globalGuidance: idea.globalGuidance || activeCategory.globalGuidance,
          includeVoiceoverInVideo: dialogLanguage !== 'none' && dialogueMode !== 'none',
          dialogueMode: resolvedStoryDialogueMode,
          dialoguePsychology: isDialoguePsychologyCategory(idea.categoryId)
            ? idea.dialoguePsychology || dialoguePsychology
            : 'auto',
          cameraMode: idea.cameraMode && idea.cameraMode !== 'auto' ? idea.cameraMode : cameraMode,
          productImage: resolvedProductRef,
          modelImage: resolvedModelRef,
          coStarImage: resolvedCoStarRef,
          referenceLockMode: effectiveReferenceLockMode,
          tropeArchetype: resolvedIdeaTrope,
          cliffhangerStyle: resolvedIdeaClosing,
          episodicConfig: resolvedIdeaEpisodicCfg,
          timeTravelLocationId:
            idea.categoryId === 'time-travel'
              ? effectiveTimeTravelLocationId || idea.timeTravelLocationId
              : undefined,
          customTimeTravelLocation:
            idea.categoryId === 'time-travel'
              ? activeCustomTimeTravelLocation || idea.customTimeTravelLocation
              : undefined,
          backgroundDelivery:true,
          bundleImageRender: storyboardCreditMode.bundleImageRender,
        }
      );

      if (developed.fidelityWarnings?.length) showToast({ type: 'warning', title: 'Tinjau storyboard', message: developed.fidelityWarnings.join(' ') });
      const attachedRefList = [resolvedProductRef, storedModelRef, resolvedCoStarRef].filter(Boolean) as string[];
      const shouldAutoRenderImage = Boolean(
        activeReferenceBundleMode && developed.includedImageRender !== false
      );
      setStoryboardRenderExpected(shouldAutoRenderImage);

      // Keep script and image on the same signed ticket.
      let retryBundle: string | undefined;
      let compactRenderedImg: string | undefined;
      let losslessPng: string | undefined;
      let renderedAtIso: string | undefined;
      let renderedModelName: string | undefined;
      let renderedCanvasSize: string | undefined;
      let imageRenderWarning = '';

      if (activeReferenceBundleMode && !shouldAutoRenderImage) imageRenderWarning = 'Naskah disimpan sebagai draf. Sesi gambar tidak tersedia.';
      if (shouldAutoRenderImage) {
        setStoryboardProgressStage('rendering');
        try {
          if (!developed.bundleRenderToken) throw new Error('Sesi render paket belum tersedia. Render berbayar tidak dijalankan.');
          const rendered = await renderStoryboardImageForProject({
            dramaCast,
            imagePromptJson: developed.imagePromptJson,
            scenes: developed.scenes,
            categoryId: idea.categoryId,
            aspectRatio: developed.imagePromptJson.aspect_ratio,
            quality: 'medium',
            modelImage: resolvedModelRef,
            coStarImage: resolvedCoStarRef,
            productImage: resolvedProductRef,
            referenceLockMode: effectiveReferenceLockMode,
            productBrandName: productBrandName.trim(),
            cameraMode: idea.cameraMode && idea.cameraMode !== 'auto' ? idea.cameraMode : cameraMode,
            timeTravelLocationId:
              idea.categoryId === 'time-travel'
                ? effectiveTimeTravelLocationId || idea.timeTravelLocationId
                : undefined,
            customTimeTravelLocation:
              idea.categoryId === 'time-travel'
                ? activeCustomTimeTravelLocation || idea.customTimeTravelLocation
                : undefined,
            bundleRenderToken: developed.bundleRenderToken,
          });
          losslessPng = rendered.imageDataUrl;
          compactRenderedImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88).catch(() => rendered.imageDataUrl);
          renderedAtIso = new Date().toISOString();
          renderedModelName = rendered.modelUsed;
          renderedCanvasSize = rendered.size;
        } catch (imgErr: any) {
          if (imgErr?.code === 'STORYBOARD_IMAGE_MODEL_UNAVAILABLE' && !developed.bundleRenderToken?.includes('.r2-')) retryBundle = developed.bundleRenderToken;
          imageRenderWarning =
            imgErr?.message ||
            'Gambar belum tersedia. Naskah disimpan sebagai draf.';
        }
      }

      setStoryboardProgressStage('finalizing');

      // 2. Always create a fresh isolated Project entry for this storyboard so previous category storyboards
      // move cleanly into lightweight per-category History (and never leak cached images across categories!)
      const createdProj = createProject(idea.title, idea.categoryId, contextPreset);
      setActiveSessionStoryboardId(createdProj.id);
      setDismissedStoryboardProjectId(null);
      if (losslessPng) {
        setSessionStoryboardLosslessPng(createdProj.id, losslessPng, 1);
      }

      const initialEp1Snapshot = resolvedIdeaSeriesBible
        ? buildEpisodeStoryboardSnapshot({
            episodeNumber: 1,
            totalEpisodes: resolvedIdeaSeriesBible.totalEpisodes,
            episodeTitle: resolvedIdeaSeriesBible.episodesOutline[0]?.title || 'Episode 1',
            scenes: developed.scenes,
            characters: developed.characters,
            worldBible: developed.worldBible,
            imagePromptJson: developed.imagePromptJson,
            videoPromptJson: developed.videoPromptJson,
            planSummary: developed.planSummary,
            validationReport: developed.validationReport,
            publishingPack: developed.publishingPack,
            storyboardRenderedImage: compactRenderedImg,
            storyboardRenderedAt: renderedAtIso,
            storyboardRenderedModel: renderedModelName,
            storyboardRenderedSize: renderedCanvasSize,
            seriesBible: resolvedIdeaSeriesBible,
          })
        : undefined;

      // 3. Populate BOTH Rendered Storyboard Image + Prompt JSONs simultaneously on the active project
      useProjectStore.getState().updateCurrentProject({
        name: idea.title,
        categoryId: idea.categoryId,
        status: imageRenderWarning ? 'draft' : 'completed',
        targetModel: activeModel,
        platform,
        cameraMode: idea.cameraMode && idea.cameraMode !== 'auto' ? idea.cameraMode : cameraMode,
        dialogueMode: resolvedStoryDialogueMode,
        includeVoiceoverInVideo: dialogLanguage !== 'none' && dialogueMode !== 'none',
        contextProfile: {
          ...(createdProj.contextProfile || CONTEXT_PRESETS[contextPreset]),
          dialogLanguage,
          visualStyle,
        },
        modelReferenceImage: storedModelRef,
        modelReferenceName: storedModelRef ? (uploadedModelImage?.name || 'referensi-model.jpg') : undefined,
        coStarReferenceImage: resolvedCoStarRef,
        coStarReferenceName: resolvedCoStarRef ? (uploadedCoStarImage?.name || 'referensi-lawan-main.jpg') : undefined,
        productReferenceImage: resolvedProductRef,
        productReferenceName: resolvedProductRef ? (uploadedProductImage?.name || 'referensi-produk.jpg') : undefined,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: attachedRefList.length > 0 ? attachedRefList : undefined,
        storyboardRenderedImage: compactRenderedImg,
        storyboardRenderedAt: renderedAtIso,
        storyboardRenderedModel: renderedModelName,
        storyboardRenderedSize: renderedCanvasSize,
        pendingAutoStoryboardRender: false,
        storyboardIncludeImage: activeReferenceBundleMode,
        pendingStoryboardBundleToken: retryBundle,
        ...(resolvedIdeaEpisodicCfg ? { episodicConfig: resolvedIdeaEpisodicCfg } : {}),
        ...(resolvedIdeaSeriesBible
          ? {
              seriesBible: resolvedIdeaSeriesBible,
              activeEpisodeNumber: 1,
              completedEpisodes: initialEp1Snapshot ? { 1: initialEp1Snapshot } : undefined,
            }
          : {}),
        timeTravelLocationId:
          idea.categoryId === 'time-travel'
            ? effectiveTimeTravelLocationId || idea.timeTravelLocationId
            : undefined,
        customTimeTravelLocation:
          idea.categoryId === 'time-travel'
            ? activeCustomTimeTravelLocation || idea.customTimeTravelLocation
            : undefined,
        ...((idea.userBrief || brief.text)
          ? { userBrief: (idea.userBrief || brief.text || '').trim() }
          : {}),
        selectedIdea: {
          ...idea,
          ...((idea.userBrief || brief.text)
            ? { userBrief: (idea.userBrief || brief.text || '').trim() }
            : {}),
          platform,
          visualStyle,
          estimatedDuration: duration,
          storyboardType,
          productBrandName: productBrandName.trim(),
          targetModel: activeModel,
          dialogueMode: resolvedStoryDialogueMode,
          modelReferenceImage: storedModelRef,
          coStarReferenceImage: resolvedCoStarRef,
          productReferenceImage: resolvedProductRef,
          referenceLockMode: effectiveReferenceLockMode,
          productReferenceImages: attachedRefList.length > 0 ? attachedRefList : undefined,
          tropeArchetype: resolvedIdeaTrope,
          cliffhangerStyle: resolvedIdeaClosing,
          ...(resolvedIdeaSeriesBible ? { seriesBible: resolvedIdeaSeriesBible } : {}),
          ...(resolvedIdeaEpisodicCfg ? { episodicConfig: resolvedIdeaEpisodicCfg } : {}),
          ...(idea.categoryId === 'time-travel' && (effectiveTimeTravelLocationId || idea.timeTravelLocationId)
            ? { timeTravelLocationId: effectiveTimeTravelLocationId || idea.timeTravelLocationId }
            : {}),
        },
        creativeFramework: idea.creativeFramework || activeCategory.creativeFramework,
        hookStyle: idea.hookStyle || activeCategory.hookStyle,
        globalGuidance: idea.globalGuidance || activeCategory.globalGuidance,
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: developed.scenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
      });
      setIdeas([]);

      if (!imageRenderWarning) incrementStoryboardCount();
      const savedId = useProjectStore.getState().currentProject?.id;
      if (savedId && !await waitForStoryboardSave(savedId)) {
        showToast({ type: 'warning', title: 'Storyboard belum tersimpan lengkap di cloud', message: 'Buka Proyek Saya dan pilih Simpan ulang sebelum menutup halaman.' });
      } else if(!imageRenderWarning) acknowledgeDelivery(developed.deliveryId);
      if(developed.deliveryId) activeDeliveries.delete(developed.deliveryId);

      showToast({
        type: imageRenderWarning ? 'warning' : 'success',
        title: imageRenderWarning ? 'Naskah tersimpan sebagai draf' : compactRenderedImg
          ? 'Gambar Storyboard & Prompt JSON Siap Bersamaan!'
          : 'Naskah & Prompt JSON Storyboard Siap!',
        message: imageRenderWarning
          ? imageRenderWarning
          : compactRenderedImg
          ? `${isAdOrAffiliate ? '9-Panel Commercial Grid' : '8-Panel Storyboard'} visual + Prompt JSON siap di bawah! (-${storyboardCost} Kredit AI)`
          : `${developed.scenes.length} panel siap di-copy paste di bawah! (-${storyboardCost} Kredit AI)${isTravel ? ' Lanjutkan dengan Generate Gambar Storyboard (15 Kredit).' : ''}`,
      });

      // 5. Smoothly scroll down to the Unified Storyboard Result Panel right on this page
      setTimeout(() => {
        (storyboardResultRef.current?.querySelector('[data-storyboard-image]') ?? storyboardResultRef.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      flashProcessingDone('storyboard');
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menyusun Storyboard',
        message: err.message,
      });
    } finally {
      submittingStoryboard.current = false;
      setDevelopingIdeaId(null);
      setGenerationPhase(null);
    }
  };


  const handleDevelopManualIdea = async () => {
    if (isStudioBusy || submittingStoryboard.current) return;
    if (isAffiliate && !affiliateReady) {
      showToast({type:'warning', title:'Lengkapi produk', message:'Isi nama dan deskripsi, lalu unggah foto produk.'});
      return;
    }
    const facts = isAffiliate ? affiliateFacts(additionalTheme, affiliateCta) : [];
    const isFantasyCategory = activeCategory.id === 'fantasy-mythology';
    const selectedTemplate = automatic && activeCategory.id !== 'product-story'
      ? findCategoryTemplateById(activeCategory.id, selectedTemplateId, language === 'en' ? 'en' : 'id')
      : null;
    const variationSeed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const userPromptText = isMicrodramaCategory ? premise(drama) : isTravel ? travelTopic : isAffiliate
      ? [productBrandName.trim(), ...facts].join('\n')
      : selectedTemplate
      ? buildTemplateVariationDirective(activeCategory.id, selectedTemplate, variationSeed)
      :
      automatic ? [activeCategory.name, productBrandName.trim(), isFantasyCategory ? 'Pilih satu ide cerita fantasi, legenda Nusantara, atau mitologi dunia yang kuat dan langsung susun storyboard lengkap.' : 'Pilih satu tema yang spesifik dan langsung susun storyboard lengkap.'].filter(Boolean).join('. ') :
      additionalTheme.trim() || productBrandName.trim() || brief.summary ||
      (activeTimeTravelPreset
        ? `Perjalanan waktu ke ${activeTimeTravelPreset.titleId} (${activeTimeTravelPreset.eraBadge}) — ${activeTimeTravelPreset.researchFactId}`
        : activeSubcatObj
        ? activeSubcatObj.description || activeSubcatObj.name
        : 'Buat satu storyboard langsung dari tema ' + activeCategory.name);
    if (!userPromptText) {
      showToast({
        type: 'warning',
        title: 'Naskah / Ide Masih Kosong',
        message: 'Silakan tuliskan naskah cerita, pilih lokasi Time Travel, atau pilih tema otomatis.',
      });
      return;
    }

    const inputWords = additionalTheme.trim().split(/\s+/).filter(Boolean).length;
    const storyboardAction = storyboardCreditMode.storyboardAction;
    // The develop_story API charges a flat bundle for Affiliate, even for long listings.
    const creditCalculation = calculateActionCredits(storyboardAction, isAffiliate ? 0 : inputWords, {
      hasVisionImages: false,
    });
    const storyboardCost = isTravel ? 3 : (activeReferenceBundleMode || isMicrodramaCategory) ? activeStoryboardCost : creditCalculation.totalCost;

    if (!openRouterActive && !hasSufficientCredits(storyboardCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: isPaid
          ? t(
              'Saldo kredit Anda tidak mencukupi untuk menyusun storyboard ini. Silakan Top-Up kredit tambahan.',
              'Not enough credits to develop this storyboard. Please top up your credit balance.'
            )
          : t(
              'Kuota kredit Free Trial Anda telah habis. Tingkatkan ke Creator Pro atau Studio Business untuk menyusun storyboard penuh.',
              'Your Free Trial credits are exhausted. Upgrade to Creator Pro or Studio Business to continue.'
            ),
      });
      navigate('/pricing');
      return;
    }

    submittingStoryboard.current = true;
    setIsGenerating(true);
    setGenerationPhase('storyboard');
    setStoryboardProgressStage('writing');
    setStoryboardRenderExpected(Boolean(activeReferenceBundleMode));
    if (isTravel) setIdeas([]);
    try {
      let manualSeriesBible =
        !isMicrodramaCategory && isEpisodicSupported && effectiveTotalEpisodes > 1
          ? normalizeSeriesBible(null, {
              categoryId: activeCategory.id,
              title: userPromptText.slice(0, 60),
              hook: userPromptText,
              premise: userPromptText,
              conflict: userPromptText,
              totalEpisodes: effectiveTotalEpisodes,
              tropeArchetype: effectiveTropeArchetype,
              storyType: effectiveStoryType,
            })
          : undefined;
      const manualEpisodicCfg: EpisodicProductionConfig | undefined =
        activeEpisodicConfig
          ? {
              ...activeEpisodicConfig,
              episodeNumber: 1,
              ...(manualSeriesBible ? { seriesBible: manualSeriesBible } : {}),
            }
          : undefined;

      const manualIdea = buildManualIdea({
        userPromptText,
        archetype: activeArchetype,
        storyboardType,
        productBrandName,
        duration,
        visualStyle,
        categoryId: activeCategory.id,
        subcategoryId: validSubcatId,
        subcatName: activeSubcatObj?.name,
        subcatDescription: activeSubcatObj?.description,
        platform,
        targetModel,
        dialogueMode: dialogLanguage === 'none' || dialogueMode === 'none' ? 'none' : dialogueMode,
        dialoguePsychology: isDialoguePsychologyCategory(activeCategory.id) ? dialoguePsychology : 'auto',
        cameraMode,
        creativeFramework: activeCategory.creativeFramework,
        hookStyle: activeCategory.hookStyle,
        globalGuidance: activeCategory.globalGuidance,
        productImage: activeProductImgDataUrl,
        modelImage: isTravel ? undefined : activeModelImgDataUrl,
        coStarImage: activeCoStarImgDataUrl,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: isTravel ? [] : [activeProductImgDataUrl, activeModelImgDataUrl, activeCoStarImgDataUrl].filter(Boolean) as string[],
        timeTravelLocationId: effectiveTimeTravelLocationId,
        customTimeTravelLocation: activeCustomTimeTravelLocation,
        episodicConfig: manualEpisodicCfg,
        seriesBible: manualSeriesBible,
        tropeArchetype: effectiveTropeArchetype,
        cliffhangerStyle: effectiveCliffhangerStyle,
      });

      const isAdOrAffiliate =
        activeCategory.id === 'affiliate-marketing' ||
        activeCategory.id === 'product-story' ||
        (activeArchetype === 'commercial' && storyboardType === 'ad');
      const manualPanelSpec = resolveEffectivePanelSpec({
        mode: activePanelMode,
        categoryId: activeCategory.id,
        subcategoryId: validSubcatId,
        duration,
        isAdOrAffiliate,
        totalEpisodes: effectiveTotalEpisodes,
        aspectRatio: activeAspectRatio,
      });
      const sceneCount = manualPanelSpec.panelCount;
      const activeModel = targetModel || currentProject?.targetModel || savedStudioPrefs?.defaultModelId || 'universal-neutral';
      manualIdea.targetAudience = brief.audience;
      const templateDrama = isMicrodramaCategory && findDrama(drama.id);
      if (templateDrama) manualIdea.title = templateDrama.title;
      manualIdea.dramaCast=dramaCast;
      if (['stickman','what-if','relatable-animated'].includes(activeCategory.id)) {
        manualIdea.storySource = automatic ? '' : additionalTheme.trim();
      }
      if (isAffiliate) manualIdea.affiliateFormat = affiliateStyle;
      manualIdea.userBrief = isMicrodramaCategory ? dramaText : isTravel ? await prepareTravel() : isAffiliate
        ? JSON.stringify({
            product: productBrandName.trim(),
            listingFacts: facts,
            format: affiliateLabel,
            speech: dialogueMode === 'auto' ? 'Kreator berbicara langsung saat demonstrasi' : dialogueMode,
            callToAction: affiliateCta.trim() || 'Ajakan ringan sesuai produk',
          })
        : automatic ? userPromptText : compileBrief(activeCategory.id,draft,userPromptText===brief.summary?'':userPromptText).text;
      const developed = await developStoryFromIdea(
        manualIdea,
        sceneCount,
        activeModel,
        dialogLanguage,
        {
          platform,
          visualStyle,
          duration,
          storyboardType,
          panelMode: activePanelMode,
          targetSceneCount: sceneCount,
          productBrandName: productBrandName.trim(),
          targetAudience: brief.audience,
          customTopic: manualIdea.userBrief,
          subcategoryId: validSubcatId,
          subcatName: activeSubcatObj?.name,
          subcatDescription: activeSubcatObj?.description,
          creativeFramework: activeCategory.creativeFramework,
          hookStyle: activeCategory.hookStyle,
          globalGuidance: activeCategory.globalGuidance,
          includeVoiceoverInVideo: dialogLanguage !== 'none' && dialogueMode !== 'none',
          dialogueMode: dialogLanguage === 'none' || dialogueMode === 'none' ? 'none' : dialogueMode,
          dialoguePsychology: isDialoguePsychologyCategory(activeCategory.id) ? dialoguePsychology : 'auto',
          cameraMode,
          productImage: activeProductImgDataUrl,
          modelImage: isTravel ? undefined : activeModelImgDataUrl,
          coStarImage: activeCoStarImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
          tropeArchetype: effectiveTropeArchetype,
          cliffhangerStyle: effectiveCliffhangerStyle,
          episodicConfig: manualEpisodicCfg,
          timeTravelLocationId: effectiveTimeTravelLocationId,
          customTimeTravelLocation: activeCustomTimeTravelLocation,
          backgroundDelivery:true,
          bundleImageRender: storyboardCreditMode.bundleImageRender,
        }
      );

      if (developed.fidelityWarnings?.length) showToast({ type: 'warning', title: 'Tinjau storyboard', message: developed.fidelityWarnings.join(' ') });
      if(isMicrodramaCategory && developed.seriesBible) {
        manualSeriesBible=developed.seriesBible;
        manualIdea.seriesBible=manualSeriesBible;
        if(manualEpisodicCfg) manualEpisodicCfg.seriesBible=manualSeriesBible;
      }
      const manualAttachedRefs = [activeProductImgDataUrl, activeModelImgDataUrl, activeCoStarImgDataUrl].filter(Boolean) as string[];
      const shouldAutoRenderManual = Boolean(
        activeReferenceBundleMode && developed.includedImageRender !== false
      );
      setStoryboardRenderExpected(shouldAutoRenderManual);

      let retryBundle: string | undefined;
      let compactRenderedImg: string | undefined;
      let losslessPng: string | undefined;
      let renderedAtIso: string | undefined;
      let renderedModelName: string | undefined;
      let renderedCanvasSize: string | undefined;
      let imageRenderWarning = '';

      if (activeReferenceBundleMode && !shouldAutoRenderManual) imageRenderWarning = 'Naskah disimpan sebagai draf. Sesi gambar tidak tersedia.';
      if (shouldAutoRenderManual) {
        setStoryboardProgressStage('rendering');
        try {
          if (!developed.bundleRenderToken) throw new Error('Sesi render paket belum tersedia. Render berbayar tidak dijalankan.');
          const rendered = await renderStoryboardImageForProject({
            dramaCast,
            imagePromptJson: developed.imagePromptJson,
            scenes: developed.scenes,
            categoryId: activeCategory.id,
            aspectRatio: developed.imagePromptJson.aspect_ratio,
            quality: 'medium',
            modelImage: activeModelImgDataUrl,
            coStarImage: activeCoStarImgDataUrl,
            productImage: activeProductImgDataUrl,
            referenceLockMode: effectiveReferenceLockMode,
            productBrandName: productBrandName.trim(),
            cameraMode,
            timeTravelLocationId: effectiveTimeTravelLocationId,
            customTimeTravelLocation: activeCustomTimeTravelLocation,
            bundleRenderToken: developed.bundleRenderToken,
          });
          losslessPng = rendered.imageDataUrl;
          compactRenderedImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88).catch(() => rendered.imageDataUrl);
          renderedAtIso = new Date().toISOString();
          renderedModelName = rendered.modelUsed;
          renderedCanvasSize = rendered.size;
        } catch (imgErr: any) {
          if (imgErr?.code === 'STORYBOARD_IMAGE_MODEL_UNAVAILABLE' && !developed.bundleRenderToken?.includes('.r2-')) retryBundle = developed.bundleRenderToken;
          imageRenderWarning =
            imgErr?.message ||
            'Gambar belum tersedia. Naskah disimpan sebagai draf.';
        }
      }

      setStoryboardProgressStage('finalizing');

      // Always create a fresh isolated Project entry so previous storyboards are archived cleanly per category without image bleed
      const createdManualProj = createProject(manualIdea.title, activeCategory.id, contextPreset);
      setActiveSessionStoryboardId(createdManualProj.id);
      setDismissedStoryboardProjectId(null);
      if (losslessPng) {
        setSessionStoryboardLosslessPng(createdManualProj.id, losslessPng, 1);
      }

      const manualEp1Snapshot = manualSeriesBible
        ? buildEpisodeStoryboardSnapshot({
            episodeNumber: 1,
            totalEpisodes: manualSeriesBible.totalEpisodes,
            episodeTitle: manualSeriesBible.episodesOutline[0]?.title || 'Episode 1',
            scenes: developed.scenes,
            characters: developed.characters,
            worldBible: developed.worldBible,
            imagePromptJson: developed.imagePromptJson,
            videoPromptJson: developed.videoPromptJson,
            planSummary: developed.planSummary,
            validationReport: developed.validationReport,
            publishingPack: developed.publishingPack,
            storyboardRenderedImage: compactRenderedImg,
            storyboardRenderedAt: renderedAtIso,
            storyboardRenderedModel: renderedModelName,
            storyboardRenderedSize: renderedCanvasSize,
            seriesBible: manualSeriesBible,
          })
        : undefined;

      useProjectStore.getState().updateCurrentProject({
        name: manualIdea.title,
        categoryId: activeCategory.id,
        status: imageRenderWarning ? 'draft' : 'completed',
        targetModel: activeModel,
        platform,
        cameraMode,
        dialogueMode: dialogLanguage === 'none' || dialogueMode === 'none' ? 'none' : dialogueMode,
        dialoguePsychology: isDialoguePsychologyCategory(activeCategory.id) ? dialoguePsychology : 'auto',
        includeVoiceoverInVideo: dialogLanguage !== 'none' && dialogueMode !== 'none',
        contextProfile: {
          ...(createdManualProj.contextProfile || CONTEXT_PRESETS[contextPreset]),
          dialogLanguage,
          visualStyle,
        },
        modelReferenceImage: activeModelImgDataUrl,
        modelReferenceName: activeModelImgDataUrl ? uploadedModelImage?.name : undefined,
        coStarReferenceImage: activeCoStarImgDataUrl,
        coStarReferenceName: activeCoStarImgDataUrl ? uploadedCoStarImage?.name : undefined,
        productReferenceImage: activeProductImgDataUrl,
        productReferenceName: activeProductImgDataUrl ? uploadedProductImage?.name : undefined,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: manualAttachedRefs.length > 0 ? manualAttachedRefs : undefined,
        storyboardRenderedImage: compactRenderedImg,
        storyboardRenderedAt: renderedAtIso,
        storyboardRenderedModel: renderedModelName,
        storyboardRenderedSize: renderedCanvasSize,
        pendingAutoStoryboardRender: false,
        storyboardIncludeImage: activeReferenceBundleMode,
        pendingStoryboardBundleToken: retryBundle,
        ...(manualEpisodicCfg ? { episodicConfig: manualEpisodicCfg } : {}),
        ...(manualSeriesBible
          ? {
              seriesBible: manualSeriesBible,
              activeEpisodeNumber: 1,
              completedEpisodes: manualEp1Snapshot ? { 1: manualEp1Snapshot } : undefined,
            }
          : {}),
        timeTravelLocationId: effectiveTimeTravelLocationId,
        customTimeTravelLocation: activeCustomTimeTravelLocation,
        ...(userPromptText.trim() ? { userBrief: manualIdea.userBrief || userPromptText.trim() } : {}),
        selectedIdea: {
          ...manualIdea,
          modelReferenceImage: activeModelImgDataUrl,
          coStarReferenceImage: activeCoStarImgDataUrl,
          productReferenceImage: activeProductImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
          productReferenceImages: manualAttachedRefs.length > 0 ? manualAttachedRefs : undefined,
        },
        creativeFramework: activeCategory.creativeFramework,
        hookStyle: activeCategory.hookStyle,
        globalGuidance: activeCategory.globalGuidance,
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: developed.scenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
      });
      setIdeas([]);

      if (!imageRenderWarning) incrementStoryboardCount();
      const savedId = useProjectStore.getState().currentProject?.id;
      if (savedId && !await waitForStoryboardSave(savedId)) {
        showToast({ type: 'warning', title: 'Storyboard belum tersimpan lengkap di cloud', message: 'Buka Proyek Saya dan pilih Simpan ulang sebelum menutup halaman.' });
      } else if(!imageRenderWarning) acknowledgeDelivery(developed.deliveryId);
      if(developed.deliveryId) activeDeliveries.delete(developed.deliveryId);

      showToast({
        type: imageRenderWarning ? 'warning' : 'success',
        title: imageRenderWarning ? 'Naskah tersimpan sebagai draf' : compactRenderedImg
          ? 'Gambar Storyboard & Prompt JSON Siap Bersamaan!'
          : 'Naskah & Prompt JSON Storyboard Siap!',
        message: imageRenderWarning
          ? imageRenderWarning
          : compactRenderedImg
          ? `${developed.scenes.length} panel visual + Prompt JSON siap di bawah! (-${storyboardCost} Kredit AI)`
          : `${developed.scenes.length} panel siap di-copy paste di bawah! (-${storyboardCost} Kredit AI)${isTravel ? ' Lanjutkan dengan Generate Gambar Storyboard (15 Kredit).' : ''}`,
      });

      setTimeout(() => {
        (storyboardResultRef.current?.querySelector('[data-storyboard-image]') ?? storyboardResultRef.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      flashProcessingDone('storyboard');
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menyusun Storyboard',
        message: err.message || 'Terjadi kesalahan pada engine storyboard.',
      });
    } finally {
      submittingStoryboard.current = false;
      setIsGenerating(false);
      setGenerationPhase(null);
    }
  };

  // Consume 1-click transferred image from Outfit 3QV, Packshot Studio, or 80 AI Image Tools
  useEffect(() => {
    const asset = consumeTransferredAsset();
    if (!asset) return;

    const targetCat = getCategoryById(asset.categoryId);
    if (!targetCat || targetCat.id!==asset.categoryId || !isCategoryAccessible(targetCat.id) ||
        categoryVisibility[targetCat.id]?.studio || deletedCategoryIds.includes(targetCat.id)) return;
    if (targetCat.id!==selectedCategoryId) applyCategorySwitchAndReset(targetCat.id,'',targetCat.name,false);
    const transferEpoch=categoryEpoch.current;
    setStudioStep('configure_params');
    if (asset.categoryId === 'product-story' || asset.categoryId === 'affiliate-marketing') {
      setCommercialStoryboardType('ad');
    }

    if (asset.prefillBrief && asset.promptUsed) {
      setAdditionalTheme(asset.promptUsed);
    }

    const isCommercialTransferred =
      asset.categoryId === 'product-story' || asset.categoryId === 'affiliate-marketing';
    const rule = getCategoryMediaRule(asset.categoryId, isCommercialTransferred ? 'ad' : 'clip');
    if (asset.dataUrl) {
      if (hasVisualBundleAccess) {
        setIsReferenceBundleEnabled(true);
      }
      void compressDataUrlForMaxDim(asset.dataUrl, 896, 0.86).then((compactUrl) => {
        if (transferEpoch!==categoryEpoch.current) return;
        if (asset.targetSlot === 'product' && rule.supportsProductUpload) {
          setUploadedProductImage({ name: asset.fileName, dataUrl: compactUrl });
          setBridgedToolBadge({ toolTitle: asset.toolTitle, isFashion3qv: asset.isFashion3qv });
        } else if (rule.supportsModelUpload) {
          setUploadedModelImage({ name: asset.fileName, dataUrl: compactUrl });
          setBridgedToolBadge({ toolTitle: asset.toolTitle, isFashion3qv: false });
        } else {
          setTransferredCoverAsset({
            name: asset.fileName,
            dataUrl: compactUrl,
            toolTitle: asset.toolTitle,
          });
        }
      });
    }

    showToast({
      type: 'success',
      title: t('Gambar Berhasil Dipasang ke Storyboard!', 'Image Attached to Storyboard!'),
      message: `${asset.toolTitle} siap digunakan pada kategori ${targetCat?.name || asset.categoryId}.`,
    });

    setTimeout(() => {
      document.getElementById('idea-generator-form')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }, [consumeTransferredAsset, hasVisualBundleAccess, isCategoryAccessible, showToast, t]);

  const categoryToolBundle = useMemo(
    () => getCategoryToolRecommendations(
      selectedCategoryId,
      language,
      aiImageVisibilityStatus === 'ready' ? hiddenAiImageToolIds : null
    ),
    [selectedCategoryId, language, aiImageVisibilityStatus, hiddenAiImageToolIds]
  );

  const handleLaunchCategoryTool = (tool: RecommendedStudioTool) => {
    startToolFromStudio({
      source: 'studio',
      categoryId: activeCategory.id,
      categoryName: activeCategory.name,
      targetSlot: tool.targetSlot,
      brief: additionalTheme.trim(),
      productBrandName: productBrandName.trim(),
      isFashion3qv: Boolean(tool.isFashion3qv),
    });
    const url = tool.toolId
      ? `/tools?tool=${encodeURIComponent(tool.toolId)}`
      : tool.studioTab === 'fashion_3qv' || tool.studioTab === 'packshot_studio'
        ? `/tools?tab=${tool.studioTab}`
        : '/tools';
    navigate(url);
  };

  // The full legacy parameter form stays out of the simplified Studio UI.
  const showLegacyParameterForm = false;
  const minimalStyleChoices = Array.from(
    new Set<VisualStyle>([
      styleRecommendation.styleId,
      ...styleRecommendation.alternatives,
      visualStyle,
    ])
  );
  const gallery = <VisualGallery key={selectedCategoryId} choices={minimalStyleChoices} value={visualStyle}
    select={handleVisualStyleChange} disabled={isStudioBusy} />;
  const handleMinimalReferenceUpload = async (
    file: File,
    slot: 'product' | 'model' | 'coStar'
  ) => {
    if (!hasVisualBundleAccess) {
      showToast({
        type: 'warning',
        title: t('Upload Foto Memerlukan Paket', 'Photo Upload Requires a Plan'),
        message: t(
          'Upload foto referensi tersedia selama Free Trial 24 jam memiliki kredit atau pada paket Creator Pro & Studio Business.',
          'Reference photo upload is available during an active 24h Free Trial or on Creator Pro & Studio Business.'
        ),
      });
      navigate('/pricing');
      return;
    }
    const uploadEpoch=categoryEpoch.current;
    let dataUrl: string;
    try {
      dataUrl = await compressImageToDataUrl(file);
      if(uploadEpoch!==categoryEpoch.current) return;
    } catch {
      showToast({type:'error', title:'Foto tidak dapat dibaca', message:'Pilih ulang foto produk atau model dengan format JPG, PNG, atau WebP.'});
      return;
    }
    if (slot === 'product') setUploadedProductImage({ name: file.name, dataUrl });
    else if (slot === 'model') setUploadedModelImage({ name: file.name, dataUrl });
    else setUploadedCoStarImage({ name: file.name, dataUrl });
    setIsReferenceBundleEnabled(true);
  };
  const handleMinimalReferenceRemove = (slot: 'product' | 'model' | 'coStar') => {
    if (slot === 'product') setUploadedProductImage(null);
    else if (slot === 'model') setUploadedModelImage(null);
    else setUploadedCoStarImage(null);
    const remaining = {
      product: slot === 'product' ? null : uploadedProductImage,
      model: slot === 'model' ? null : uploadedModelImage,
      coStar: slot === 'coStar' ? null : uploadedCoStarImage,
    };
    if (!remaining.product && !remaining.model && !remaining.coStar) {
      setIsReferenceBundleEnabled(false);
    }
  };
  const handleEditStoryboardParameters = () => {
    if (currentProject?.id) setDismissedStoryboardProjectId(currentProject.id);
    setShowAdvancedParams(false);
    setStudioStep('configure_params');
    if (location.search.includes('view=result')) {
      navigate('/studio?step=params', { replace: true });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <DeliveryRecovery busy={isStudioBusy} onOpen={(id,category)=>{
        setSelectedCategoryId(category);setStudioStep('configure_params');
        setDismissedStoryboardProjectId(null);setActiveSessionStoryboardId(id);
      }}/>
      {studioStep === 'select_category' && !showStoryboardResultPanel ? (
        <>
          {!isStudioBusy && !isGeneratingTtLocations && !isSyncingProfile && <PromoPopupHost />}
          {/* Studio Header (Warm Editorial Paper) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
            <div className="space-y-1 max-w-2xl">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
                {t('Pusat Produksi Ide, Katalog Produk & Storyboard Video AI', 'AI Content Ideas, Product Catalog & Storyboard Hub')}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {t(
                  `Klik salah satu dari ${activeCategoryCount} kategori konten di bawah untuk langsung masuk ke halaman pengisian parameter tanpa perlu scroll.`,
                  `Click any of the ${activeCategoryCount} content categories below to jump straight into parameter configuration.`
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <GuardedNavLink
                to="/pricing"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink transition-colors tabular-nums"
                title={t('Klik untuk melihat kuota kredit atau beli paket', 'Click to view credit balance or plans')}
              >
                <Zap className="w-3.5 h-3.5 text-cinema-accent" />
                <span>
                  {t('Saldo:', 'Balance:')} {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
                  {t('Kredit', 'Credits')}
                </span>
              </GuardedNavLink>
              <Button
                variant="ink"
                size="md"
                icon={<Wand2 className="w-4 h-4 text-paper" />}
                onClick={() => {
                  const el = document.getElementById('category-selection-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {t('Pilih Kategori', 'Choose Category')}
              </Button>
            </div>
          </div>

          {/* Clean Upgrade Notice Banner when Free Trial is exhausted */}
          {!isSyncingProfile &&
            subscription.tier === 'free' &&
            (subscription.status === 'expired' || (subscription.creditsBalance ?? 0) <= 0) && (
            <div className="p-4 rounded-xl border border-cinema-accent/35 bg-[#fbf7f2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-cinema-accent/12 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4 text-cinema-accent" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-ink">
                    {t('Kuota Free Trial Telah Habis', 'Free Trial Quota Reached')}
                  </h4>
                  <p className="text-xs text-ink-secondary leading-relaxed max-w-2xl">
                    {t(
                      'Tingkatkan paket ke Creator Pro atau Studio Business untuk membuka seluruh kategori konten, studio gambar AI, dan kuota kredit bulanan penuh.',
                      'Upgrade to Creator Pro or Studio Business to unlock all content categories, AI image studios, and full monthly credits.'
                    )}
                  </p>
                </div>
              </div>
              <GuardedNavLink
                to="/pricing"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink hover:bg-[#292826] text-paper text-xs font-semibold shrink-0 transition-colors"
              >
                <Crown className="w-3.5 h-3.5 text-paper" />
                {t('Lihat Paket Langganan', 'View Plans')}
              </GuardedNavLink>
            </div>
          )}

          {/* Resume Active Unrendered Draft Bar when returning to gallery with unsaved category work */}
          {hasActiveDraftInCurrentCategory && !showStoryboardResultPanel && (
            <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-ink">
                <CheckCircle2 className="w-4 h-4 text-cinema-accent shrink-0" />
                <span>
                  {t(
                    `Anda memiliki sesi aktif di kategori "${activeCategory.name}".`,
                    `You have an active session in "${activeCategory.name}".`
                  )}
                </span>
              </div>
              <Button
                variant="ink"
                size="sm"
                icon={<ArrowRight className="w-3.5 h-3.5 text-paper" />}
                onClick={enterCategoryParametersView}
                className="shrink-0"
              >
                {t(`Kembali ke "${activeCategory.name}"`, `Resume "${activeCategory.name}"`)}
              </Button>
            </div>
          )}

          {/* 1. Category Selection Section */}
          <section id="category-selection-section" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                    <Layers className="w-4 h-4 text-cinema-accent" />
                    <span>
                      {t('Pilih Kategori Konten', 'Select Content Category')} ({activeCategoryCount}{' '}
                      {t('Kategori', 'Categories')})
                    </span>
                  </h3>
                  {isSyncingProfile ? null : !isPaid ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-cinema-accent/10 border border-cinema-accent/25 text-xs font-medium text-cinema-accent tabular-nums">
                      <Zap className="w-3 h-3 text-cinema-accent" />
                      Free Trial ({remainingTrialHours}j): {activeCategoryCount} Kategori Terbuka · Saldo: {subscription.creditsBalance ?? FREE_TRIAL_DEFAULT_CREDITS} Kredit
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 tabular-nums">
                      <ShieldCheck className="w-3 h-3 text-emerald-700" />
                      {tierDisplayName}: {activeCategoryCount} Kategori Aktif · Saldo: {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  {t(
                    'Klik salah satu kartu kategori untuk langsung membuka formulir parameter produksi.',
                    'Click any category card to immediately open its production parameter form.'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="w-full sm:w-64">
                  <Input
                    placeholder={t('Cari kategori...', 'Search categories...')}
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    icon={<Search className="w-3.5 h-3.5" />}
                  />
                </div>
              </div>
            </div>

            {/* Category Group Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categoryGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGroupId(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                    selectedGroupId === g
                      ? 'bg-ink text-paper border-ink font-semibold'
                      : 'bg-white text-ink-secondary hover:text-ink hover:bg-paper-subtle border-paper-line'
                  }`}
                >
                  {g === 'all' ? t('Semua Kategori', 'All Categories') : g}
                </button>
              ))}
            </div>

            {/* Free Trial Info Banner (25 Credits · 24h Full Studio Access) */}
            {!isSyncingProfile && !isPaid && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/25 text-xs">
                <div className="flex items-center gap-2 text-ink-secondary">
                  <Sparkles className="w-4 h-4 text-cinema-accent shrink-0" />
                  <span>
                    <strong className="text-ink">Free Trial {trialHours} Jam ({subscription.creditsBalance ?? FREE_TRIAL_DEFAULT_CREDITS} Kredit):</strong> Seluruh {activeCategoryCount} kategori &amp; AI Image Tools terbuka selama saldo kredit tersedia. Mulai {proPriceLabel} di Creator Pro untuk kuota bulanan penuh.
                  </span>
                </div>
                <Button
                  variant="ink"
                  size="sm"
                  onClick={() => navigate('/pricing')}
                  className="shrink-0"
                >
                  Lihat Paket
                </Button>
              </div>
            )}

            {/* Categories Grid (Natural full-page flow — zero nested scroll trap) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredCategories.map((cat, catIdx) => {
                const isSelected = selectedCategoryId === cat.id && (hasActiveDraftInCurrentCategory || showStoryboardResultPanel);
                const isAccessible = isSyncingProfile || isCategoryAccessible(cat.id);
                const isMaintenance = Boolean(categoryVisibility[cat.id]?.studio);
                const highlightRule = categoryHighlights[cat.id];
                const isHighlighted = !isMaintenance && Boolean(highlightRule?.enabled);
                return (
                  <div
                    key={cat.id}
                    data-category-id={cat.id}
                    onClick={() => {
                      if (isMaintenance) {
                        showToast({
                          type: 'warning',
                          title: t('Sedang Maintenance', 'Under Maintenance'),
                          message: t(
                            `Kategori "${cat.name}" sedang dalam perbaikan sementara dan tidak dapat dipilih saat ini.`,
                            `Category "${cat.name}" is currently under maintenance and temporarily locked.`
                          ),
                        });
                        return;
                      }
                      if (!isAccessible) {
                        showToast({
                          type: 'warning',
                          title: t('Masa Free Trial Berakhir', 'Free Trial Ended'),
                          message: `Masa Free Trial 24 jam akun Anda telah berakhir. Tingkatkan ke Creator Pro (${proPriceLabel}) untuk membuka kembali "${cat.name}" dan seluruh kategori lainnya.`,
                        });
                        return;
                      }
                      if (isStudioBusy || isGeneratingTtLocations) {
                        showToast({
                          type: 'warning',
                          title: t('Proses AI Sedang Berjalan', 'AI Generation Running'),
                          message: t(
                            'Harap tunggu beberapa detik hingga proses render saat ini selesai sebelum mengganti kategori.',
                            'Please wait a few seconds for the active AI generation to finish before switching categories.'
                          ),
                        });
                        return;
                      }

                      const guard = evaluateCategorySwitchGuard({
                        currentCategoryId: activeCategory.id,
                        nextCategoryId: cat.id,
                        additionalTheme: additionalTheme || brief.summary || validSubcatId,
                        productBrandName,
                        hasUploadedModelImage: Boolean(uploadedModelImage || uploadedCoStarImage),
                        hasUploadedProductImage: Boolean(uploadedProductImage),
                        hasTransferredCoverAsset: Boolean(transferredCoverAsset),
                        selectedTimeTravelLocationId,
                        ideas,
                        isReferenceBundleEnabled: activeReferenceBundleMode,
                        language: language === 'en' ? 'en' : 'id',
                      });

                      if (guard.isSameCategory) {
                        enterCategoryParametersView();
                        return;
                      }

                      const nextSubcat = '';
                      if (guard.shouldConfirm) {
                        setPendingCategorySwitch({
                          targetCategoryId: cat.id,
                          targetSubcatId: nextSubcat,
                          targetCategoryName: cat.name,
                          dirtyItems: guard.dirtyItems,
                        });
                        return;
                      }

                      applyCategorySwitchAndReset(cat.id, nextSubcat, cat.name, false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors duration-150 flex flex-col justify-between group overflow-hidden ${
                      isMaintenance
                        ? 'bg-paper-subtle border-red-200 opacity-65 cursor-not-allowed'
                        : !isAccessible
                        ? 'bg-paper border-paper-line opacity-80 hover:opacity-100 hover:border-cinema-accent/40 cursor-pointer'
                        : isSelected
                        ? 'bg-white border-ink ring-2 ring-ink/12 cursor-pointer'
                        : isHighlighted
                        ? 'bg-[#fffaf0] border-amber-400 ring-1 ring-amber-400/35 hover:border-amber-500 cursor-pointer'
                        : 'bg-white border-paper-line hover:border-ink/35 hover:bg-[#fdfcfa] cursor-pointer'
                    }`}
                  >
                    <div>
                      {cat.thumbnailUrl && (
                        <div className="relative aspect-video rounded-lg overflow-hidden mb-2.5 bg-paper-subtle border border-paper-line">
                          <img
                            src={cat.thumbnailUrl}
                            alt={cat.name}
                            loading={catIdx < 8 ? 'eager' : 'lazy'}
                            decoding={catIdx < 8 ? 'sync' : 'async'}
                            className={`w-full h-full object-cover transition-transform duration-300 ease-out ${isMaintenance ? 'grayscale opacity-50' : 'group-hover:scale-105'}`}
                          />
                          {isHighlighted ? (
                            <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-xs">
                              <Flame className="w-2.5 h-2.5 fill-current" />
                              <span>{highlightRule.badgeText}</span>
                            </span>
                          ) : (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-ink/85 text-paper border border-white/15 backdrop-blur-xs">
                              {cat.group ? cat.group.split(' ')[0] : 'General'}
                            </span>
                          )}
                          {isMaintenance ? (
                            <span className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-red-700 text-white backdrop-blur-xs">
                              <Lock className="w-2.5 h-2.5 text-white" />
                              {t('Maintenance', 'Maintenance')}
                            </span>
                          ) : !isAccessible && (
                            <span className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-ink/85 text-paper border border-white/15 backdrop-blur-xs">
                              <Lock className="w-2.5 h-2.5 text-[#f2b249]" />
                              PRO
                            </span>
                          )}
                          {isSelected && isAccessible && !isMaintenance && (
                            <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-cinema-accent text-white shadow-sm">
                              <Check className="w-3 h-3 stroke-3" />
                            </span>
                          )}
                        </div>
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-ink line-clamp-1 group-hover:text-cinema-accent transition-colors">
                            {cat.name}
                          </span>
                          {!cat.thumbnailUrl && isHighlighted && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-600 text-white shrink-0">
                              <Flame className="w-2.5 h-2.5 fill-current" />
                              {highlightRule.badgeText}
                            </span>
                          )}
                          {!cat.thumbnailUrl && isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                          )}
                          {!cat.thumbnailUrl && !isAccessible && (
                            <span className="flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-paper-subtle text-ink-secondary border border-paper-line shrink-0">
                              <Lock className="w-2.5 h-2.5 text-cinema-accent" />
                              PRO
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {isMaintenance
                            ? t('Sedang dalam perbaikan sementara dan terkunci.', 'Currently under maintenance and temporarily locked.')
                            : cat.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-paper-line flex items-center justify-between text-[11px] text-ink-muted font-mono">
                      <span>{cat.subcategories.length} {t('subkategori', 'subcategories')}</span>
                      <span className="inline-flex items-center gap-1 text-cinema-accent font-semibold">
                        <span>{isAccessible ? t('Pilih', 'Select') : 'Pro'}</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          {showStoryboardResultPanel ? null : showLegacyParameterForm ? (
            <>
          {/* Top Focused Parameter Header Bar with Instant "← Ganti Kategori" Action */}
          <BentoTile className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-paper-line">
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={handleReturnToCategoryGallery}
                >
                  {t('Ganti Kategori', 'Change Category')}
                </Button>

                {(showStoryboardResultPanel || hasActiveDraftInCurrentCategory) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isStudioBusy}
                    icon={<RotateCcw className="w-3.5 h-3.5 text-cinema-accent" />}
                    onClick={() =>
                      resetTopicInSameCategory({
                        showNotice: true,
                        scrollToInput: true,
                      })
                    }
                  >
                    {t('Topik Baru / Reset', 'New Topic / Reset')}
                  </Button>
                )}
              </div>

              <GuardedNavLink
                to="/pricing"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink transition-colors tabular-nums"
                title={t('Klik untuk melihat kuota kredit atau beli paket', 'Click to view credit balance or plans')}
              >
                <Zap className="w-3.5 h-3.5 text-cinema-accent" />
                <span>
                  {t('Saldo:', 'Balance:')} {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
                  {t('Kredit', 'Credits')}
                </span>
              </GuardedNavLink>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                {activeCategory.thumbnailUrl && (
                  <img
                    src={activeCategory.thumbnailUrl}
                    alt={activeCategory.name}
                    className="w-16 h-16 rounded-lg object-cover border border-paper-line shrink-0"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-base sm:text-lg font-bold text-ink">{activeCategory.name}</h1>
                    <Badge variant="amber">{activeCategory.group}</Badge>
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{activeCategory.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5 text-xs text-ink-secondary font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>{activeCategory.suggestedDuration.join(', ')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCategoryTools((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-xs font-medium text-ink transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>
                    {showCategoryTools || categoryToolBundle.isCommercial
                      ? t('Sembunyikan Tool Visual', 'Hide Visual Tools')
                      : t('Rekomendasi AI Visual Tools', 'Recommended Visual Tools')}
                  </span>
                  {showCategoryTools || categoryToolBundle.isCommercial ? (
                    <ChevronUp className="w-3.5 h-3.5 text-ink-secondary" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-ink-secondary" />
                  )}
                </button>
              </div>
            </div>

        {(showCategoryTools || categoryToolBundle.isCommercial) && (
          <div className="space-y-3 pt-3 border-t border-paper-line">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <div className="text-xs font-semibold text-ink">{categoryToolBundle.headline}</div>
                <p className="text-xs text-ink-secondary mt-0.5">{categoryToolBundle.subheadline}</p>
              </div>
              <Badge variant="emerald">{t('1-Klik Masuk Storyboard', '1-Click to Storyboard')}</Badge>
            </div>

            {categoryToolBundle.isCommercial &&
              categoryToolBundle.fashionPrimary &&
              categoryToolBundle.nonFashionPrimary && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {[categoryToolBundle.fashionPrimary, categoryToolBundle.nonFashionPrimary].map((primary) => {
                    const isFashion = primary.commercialTrack === 'fashion';
                    return (
                      <button
                        key={primary.key}
                        type="button"
                        onClick={() => handleLaunchCategoryTool(primary)}
                        className={`group flex flex-col sm:flex-row items-stretch gap-3.5 p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                          isFashion
                            ? 'bg-[#fbf7f2] border-cinema-accent/35 hover:border-cinema-accent'
                            : 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-500'
                        }`}
                      >
                        <div className="relative w-full sm:w-32 h-28 sm:h-auto rounded-lg overflow-hidden bg-paper-subtle border border-paper-line shrink-0">
                          <img
                            src={primary.previewUrl}
                            alt={primary.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-between space-y-2">
                          <div>
                            <span
                              className={`inline-block text-xs font-semibold px-2 py-0.5 rounded border ${
                                isFashion
                                  ? 'bg-cinema-accent/10 text-cinema-accent border-cinema-accent/25'
                                  : 'bg-white text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {primary.badge}
                            </span>
                            <h5 className="text-sm font-bold text-ink mt-1.5">{primary.title}</h5>
                            <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{primary.reason}</p>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="font-mono text-ink-muted">{primary.creditLabel}</span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isFashion ? 'text-cinema-accent' : 'text-emerald-800'
                              }`}
                            >
                              <span>
                                {isFashion
                                  ? t('Siapkan Aset Fashion', 'Prepare Fashion Sheet')
                                  : t('Siapkan Packshot Produk', 'Prepare Product Packshot')}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            {showCategoryTools && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {categoryToolBundle.tools.map((tool) => (
                  <button
                    key={tool.key}
                    type="button"
                    onClick={() => handleLaunchCategoryTool(tool)}
                    className="group flex items-start gap-3 p-3 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line hover:border-ink/30 text-left transition-colors duration-150 cursor-pointer"
                  >
                    <img
                      src={tool.previewUrl}
                      alt={tool.title}
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== window.location.origin + tool.fallbackPreviewUrl) {
                          e.currentTarget.src = tool.fallbackPreviewUrl;
                        }
                      }}
                      className="w-14 h-14 rounded-lg object-cover border border-paper-line shrink-0 group-hover:scale-105 transition-transform"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-block text-xs font-semibold text-cinema-accent truncate max-w-full">
                        {tool.badge}
                      </span>
                      <h5 className="text-xs font-bold text-ink truncate">{tool.title}</h5>
                      <p className="text-xs text-ink-secondary line-clamp-2 leading-snug">{tool.reason}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </BentoTile>

      {/* 3. Studio Production Parameters Form */}
      <section id="idea-generator-form" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-cinema-accent" />
            <span>{t('Konfigurasi Parameter Produksi Konten', 'Production Parameter Configuration')}</span>
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>{activeViralPreset.viralPresetBadgeId}</span>
            </div>
            {!isUsingCalibratedViralPreset && (
              <button
                type="button"
                onClick={handleReapplyCategoryViralPreset}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-paper-line bg-white hover:bg-paper-subtle text-xs font-semibold text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                title={t('Kembalikan seluruh parameter ke rekomendasi viral terbaik kategori ini', 'Restore all parameters to this category’s calibrated viral preset')}
              >
                <RotateCcw className="w-3 h-3 text-cinema-accent" />
                <span>{t('Reset Preset Viral', 'Reset Viral Preset')}</span>
              </button>
            )}
            {!(activeArchetype === 'commercial' || isAdOrAffiliateCategory) && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-paper-line bg-white text-ink text-xs font-semibold">
                <span className="text-cinema-accent">{archetypeLabels.badge}</span>
              </div>
            )}
          </div>
        </div>

        <BentoTile className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. Gaya Visual dengan Preview Thumbnail & Galeri Contoh */}
            <div className="space-y-2">
              <Select
                label="Gaya Visual"
                value={visualStyle}
                onChange={(e) => handleVisualStyleChange(e.target.value as VisualStyle)}
                options={VISUAL_STYLES.map((v) => ({
                  value: v.id,
                  label: v.name,
                }))}
              />
              {(() => {
                const cur = getVisualStyleById(visualStyle);
                const recommendedStyle = getVisualStyleById(styleRecommendation.styleId);
                const isUsingRecommended = visualStyle === styleRecommendation.styleId;
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-paper border border-paper-line text-xs">
                      <img
                        src={cur.sampleImageUrl}
                        alt={cur.name}
                        className="w-10 h-10 rounded-md object-cover border border-paper-line shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink truncate">
                            {cur.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsVisualGalleryOpen(true)}
                            className="text-xs text-cinema-accent hover:underline shrink-0 font-semibold cursor-pointer"
                          >
                            Galeri (26)
                          </button>
                        </div>
                        <p className="text-xs text-ink-secondary line-clamp-1 mt-0.5 leading-tight">
                          {cur.description}
                        </p>
                      </div>
                    </div>
                    {cur.id === 'motion_explainer' && (
                      <a
                        href="/previews/studio/style-21-cinematic.mp4"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block py-1 text-xs font-semibold text-cinema-accent hover:underline"
                      >
                        {t('Tonton contoh animasi · 15 detik', 'Watch animation preview · 15 seconds')}
                      </a>
                    )}
                    <div
                      className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs leading-snug ${
                        isUsingRecommended
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-[#fbf7f2] border-cinema-accent/30 text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">
                          {isAutoRecommendedStyle && isUsingRecommended
                            ? styleRecommendation.source === 'topic'
                              ? 'Rekomendasi AI (Topik): '
                              : 'Rekomendasi AI (Kategori): '
                            : `Saran AI: ${recommendedStyle.name} — `}
                        </span>
                        <span className={isUsingRecommended ? 'text-emerald-800' : 'text-ink-secondary'}>
                          {language === 'en' ? styleRecommendation.reasonEn : styleRecommendation.reasonId}
                        </span>
                      </div>
                      {!isUsingRecommended && (
                        <button
                          type="button"
                          onClick={() => handleVisualStyleChange(styleRecommendation.styleId)}
                          className="shrink-0 font-semibold text-cinema-accent hover:underline cursor-pointer"
                        >
                          Pakai
                        </button>
                      )}
                    </div>
                    {styleRecommendation.alternatives && styleRecommendation.alternatives.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-xs text-ink-muted">
                          {t('Alternatif cocok:', 'Matched alternatives:')}
                        </span>
                        {styleRecommendation.alternatives.map((altId) => {
                          const altStyle = getVisualStyleById(altId);
                          const isAltActive = visualStyle === altId;
                          const shortLabel = altStyle.name.replace(/^\d+\s*—\s*/, '');
                          return (
                            <button
                              key={altId}
                              type="button"
                              onClick={() => handleVisualStyleChange(altId)}
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs border transition-colors cursor-pointer ${
                                isAltActive
                                  ? 'bg-ink text-paper border-ink font-semibold'
                                  : 'bg-paper text-ink-secondary border-paper-line hover:border-ink/40 hover:text-ink'
                              }`}
                            >
                              <img
                                src={altStyle.sampleImageUrl}
                                alt={shortLabel}
                                className="w-3.5 h-3.5 rounded-xs object-cover shrink-0"
                              />
                              <span>{shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* 2. Mode Kamera & Interaksi Visual (VLOG / POV / Sinematik) — aktif di semua kategori termasuk What If */}
                          <div className="space-y-2">
                            <Select
                              label="Mode Kamera & Interaksi"
                              value={cameraMode}
                              onChange={(e) => handleCameraModeChange(e.target.value as CameraPerspectiveMode)}
                              options={[
                                { value: 'auto', label: 'Otomatis Variatif (Sesuai Kategori Viral)' },
                                { value: 'vlog_host', label: 'VLOG Host On-Camera (Pegang Kamera & Ngobrol)' },
                                { value: 'first_person_pov', label: 'First-Person POV Vlogger (Mata Kamera + VO)' },
                                { value: 'cinematic_third_person', label: 'Sinematik Orang Ketiga (Multi-Angle)' },
                              ]}
                            />
                            <div className="p-2.5 rounded-lg bg-paper border border-paper-line text-xs text-ink-secondary leading-snug">
                              {cameraMode === 'vlog_host' ? (
                                <span>
                                  <strong className="text-ink">Mode VLOG Terkunci:</strong> Karakter utama memegang kamera selfie/handheld & mengajak ngobrol langsung warga/subjek di lokasi.
                                </span>
                              ) : cameraMode === 'first_person_pov' ? (
                                <span>
                                  <strong className="text-ink">Mode POV Terkunci:</strong> 100% sudut mata orang pertama (tanpa wajah pelaku dari luar) disertai interaksi langsung ke depan lensa.
                                </span>
                              ) : cameraMode === 'cinematic_third_person' ? (
                                <span>
                                  <strong className="text-ink">Mode Sinematik Terkunci:</strong> Penceritaan film multi-angle (wide, medium, close-up) tanpa gaya kamera selfie vlog.
                                </span>
                              ) : activeCategory.id === 'satisfying-restoration' || activeCategory.id.startsWith('howto-') || activeCategory.id === 'food-imagination' ? (
                                <span>
                                  <strong className="text-ink">Otomatis Tutorial & ASMR:</strong> AI memadukan First-Person Hands POV, Overhead Flat-Lay alat/bahan, & lensa Macro 100mm pada momen transformasi.
                                </span>
                              ) : activeCategory.id === 'affiliate-marketing' || activeCategory.id === 'product-story' ? (
                                <span>
                                  <strong className="text-ink">Otomatis Komersial & UGC:</strong> AI memadukan sapaan kreator UGC on-camera dengan cut-away macro produk & bukti pemakaian nyata.
                                </span>
                              ) : activeCategory.id === 'time-travel' ? (
                                <span>
                                  <strong className="text-ink">Otomatis VLOG & POV Viral:</strong> AI menyesuaikan sudut VLOG lintas zaman atau First-Person POV interaktif terbaik sesuai konsep.
                                </span>
                              ) : (
                                <span>
                                  <strong className="text-ink">Otomatis Sesuai Kategori:</strong> AI menyusun variasi shot establishing, medium interaksi, & close-up ekspresi paling kuat untuk kategori <strong className="text-ink">{activeCategory.name}</strong>.
                                </span>
                              )}
                            </div>
                          </div>

            {/* 3. Target Platform / Aspek Rasio */}
            <div className="space-y-1.5">
              <Select
                label="Target Platform"
                value={platform}
                onChange={(e) => handlePlatformChange(e.target.value as Platform)}
                options={[
                  { value: 'tiktok', label: 'TikTok (9:16 Vertical)' },
                  { value: 'instagram_reels', label: 'Instagram Reels (9:16 Vertical)' },
                  { value: 'youtube_shorts', label: 'YouTube Shorts (9:16 Vertical)' },
                  { value: 'multi_platform', label: 'YouTube / Widescreen (16:9 Landscape)' },
                  { value: 'facebook_reels', label: 'Facebook / Feed Square (1:1)' },
                ]}
              />
              <p className="text-xs text-ink-muted">
                {platform === 'multi_platform'
                  ? 'Rasio aktif: 16:9 Landscape Widescreen (Kanvas 1536×1024)'
                  : platform === 'facebook_reels'
                  ? 'Rasio aktif: 1:1 Square Feed (Kanvas 1024×1024)'
                  : 'Rasio aktif: 9:16 Vertikal Penuh (Kanvas 1024×1536)'}
              </p>
            </div>

            {/* 4. Durasi Video (Detik) */}
            <div className="space-y-1.5">
              <Select
                label="Durasi Video (Detik)"
                value={duration}
                onChange={(e) => handleDurationChange(e.target.value as DurationRange)}
                options={[
                  { value: '10s', label: '10 Detik (Hook & Transisi Cepat)' },
                  { value: '15s', label: '15 Detik (Standar Short-Form Viral)' },
                  { value: '8s', label: '8 Detik (Native Google Flow / Veo)' },
                  { value: '5s', label: '5 Detik (Ultra Micro Hook)' },
                  { value: '30s', label: '30 Detik (4 Klip Sambung · Story / Review)' },
                  { value: '60s', label: '60 Detik (8 Klip Sambung · Alur Mendalam)' },
                  { value: '90s', label: '90 Detik (12 Klip Sambung · Mini Drama)' },
                  { value: '1-3min', label: '120 Detik (15 Klip Sambung · Series Panjang)' },
                ]}
              />
              {(() => {
                const durSec =
                  duration === '1-3min'
                    ? 120
                    : duration === '90s'
                    ? 90
                    : duration === '60s'
                    ? 60
                    : duration === '30s'
                    ? 30
                    : duration === '15s'
                    ? 15
                    : duration === '10s'
                    ? 10
                    : duration === '8s'
                    ? 8
                    : 5;
                const isGoogleFlowModel = String(targetModel || '')
                  .toLowerCase()
                  .startsWith('google-veo');
                const autoSegments = Math.max(1, Math.ceil(durSec / 8));
                const perClipSec = Number((durSec / autoSegments).toFixed(1));
                if (durSec >= 25) {
                  return (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 leading-snug">
                      <span className="font-semibold">
                        Otomatis AI {isGoogleFlowModel ? '(Google Flow)' : ''}:{' '}
                      </span>
                      Durasi {durSec} detik otomatis dipecah menjadi{' '}
                      <strong>
                        {autoSegments} klip sambung (~{perClipSec}d/klip, maks 8d)
                      </strong>{' '}
                      lengkap dengan potongan frame gambar konsisten &amp; voiceover anti-terpotong.
                    </div>
                  );
                }
                if (isGoogleFlowModel) {
                  return (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 leading-snug">
                      <span className="font-semibold">Google Flow Otomatis: </span>
                      AI sudah menyesuaikan durasi native Veo 3.1, sinkronisasi audio/bibir, dan pengunci gambar karakter/produk.
                    </div>
                  );
                }
                return (
                  <p className="text-xs text-ink-muted">
                    {activePanelSpec.panelCount === 1
                      ? '1 gambar utama + gerak kamera menyambung halus'
                      : activePanelSpec.panelCount === 2
                      ? 'Gambar Awal → Gambar Akhir siap sambung video AI'
                      : 'Video utuh berkesinambungan dengan jeda aman di akhir'}
                  </p>
                );
              })()}
            </div>
          </div>

          {isAdOrAffiliateCategory && (
            <div className="pt-1">
              <Input
                label="Nama Produk / Brand (Opsional)"
                placeholder="Contoh: Lumina Smart Glasses, Kopi Senja, GlowSkin Serum..."
                value={productBrandName}
                onChange={(e) => {
                  const nextBrand = e.target.value;
                  if (
                    shouldAutoArchiveStoryboardOnTopicChange({
                      hasActiveStoryboardResult: showStoryboardResultPanel,
                      previousValue: productBrandName,
                      nextValue: nextBrand,
                    })
                  ) {
                    resetTopicInSameCategory({ nextBrandName: nextBrand, showNotice: true });
                    return;
                  }
                  setProductBrandName(nextBrand);
                }}
              />
            </div>
          )}

          {/* Progressive Disclosure: Optional Beginner-Friendly Settings */}
          <div className="border-t border-paper-line pt-3">
            <button
              type="button"
              onClick={() => setShowAdvancedParams((v) => !v)}
              className="w-full flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-xs transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 text-ink font-semibold text-left">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                <span>
                  {t(
                    'Pengaturan Tambahan (Opsional — Semua Sudah Diatur Otomatis AI)',
                    'Optional Settings (Already Auto-Configured by AI)'
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary shrink-0">
                <span className="hidden md:inline font-mono text-xs">
                  {!isMicrodramaCategory &&
                  (effectiveTropeArchetype !== 'auto' ||
                    (activeCategory.id !== 'affiliate-marketing' && effectiveCliffhangerStyle !== 'auto'))
                    ? 'Alur Kustom · '
                    : ''}
                  {dialogLanguage === 'none'
                    ? 'Tanpa VO'
                    : dialogLanguage === 'english'
                    ? 'EN'
                    : dialogLanguage === 'javanese'
                    ? 'Jawa'
                    : dialogLanguage === 'sundanese'
                    ? 'Sunda'
                    : dialogLanguage === 'mixed'
                    ? 'Campuran'
                    : 'ID'}{' '}
                  {targetModel === 'universal-neutral'
                    ? 'Universal AI'
                    : MODEL_CAPABILITIES.find((m) => m.modelId === targetModel)?.displayName.split('(')[0].trim() || targetModel}
                </span>
                {showAdvancedParams ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showAdvancedParams && (
              <div className="space-y-4 pt-4">
                {/* Category-Specific Viral Arc/Hook & Closing/CTA Selectors for non-Microdrama categories */}
                {!isMicrodramaCategory && (
                  <div
                    className={`grid grid-cols-1 ${
                      activeCategory.id !== 'affiliate-marketing' ? 'sm:grid-cols-2' : ''
                    } gap-4 p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/25`}
                  >
                    <Select
                      label={
                        language === 'en'
                          ? activeNarrativeTaxonomy.tropeFieldLabelEn
                          : activeNarrativeTaxonomy.tropeFieldLabelId
                      }
                      value={effectiveTropeArchetype}
                      onChange={(e) =>
                        setSelectedTropeArchetype(e.target.value as MicrodramaTropeArchetype)
                      }
                      options={activeNarrativeTaxonomy.tropes.map((tr) => ({
                        value: tr.id,
                        label: language === 'en' ? tr.labelEn : tr.labelId,
                      }))}
                    />
                    {activeCategory.id !== 'affiliate-marketing' && (
                      <Select
                        label={
                          language === 'en'
                            ? activeNarrativeTaxonomy.closingFieldLabelEn
                            : activeNarrativeTaxonomy.closingFieldLabelId
                        }
                        value={effectiveCliffhangerStyle}
                        onChange={(e) =>
                          setSelectedCliffhangerStyle(e.target.value as MicrodramaCliffhangerStyle)
                        }
                        options={activeNarrativeTaxonomy.closings.map((cl) => ({
                          value: cl.id,
                          label: language === 'en' ? cl.labelEn : cl.labelId,
                        }))}
                      />
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="Bahasa Dialog & Narasi"
                    value={dialogLanguage}
                    onChange={(e) => handleDialogLanguageChange(e.target.value as DialogLanguage)}
                    options={[
                      { value: 'indonesian', label: 'Bahasa Indonesia (Natural Santai)' },
                      { value: 'english', label: 'English' },
                      { value: 'javanese', label: 'Bahasa Jawa' },
                      { value: 'sundanese', label: 'Bahasa Sunda' },
                      { value: 'mixed', label: 'Campuran / Code-switching (ID + EN)' },
                      { value: 'none', label: 'Tanpa Voiceover / Dialog (Visual & SFX Saja)' },
                    ].filter(({ value }) => resolveCategoryDialogueLanguage(activeCategory.id, value) === value)}
                  />

                  <Select
                    label="Format Dialog & Suara"
                    value={dialogLanguage === 'none' || dialogueMode === 'none' ? 'none' : dialogueMode}
                    onChange={(e) => handleDialogueModeChange(e.target.value as DialogueMode)}
                    options={[
                      { value: 'auto', label: 'Otomatis (Sesuai Kategori)' },
                      { value: 'none', label: 'Tanpa Dialog & Tanpa Suara (Visual & Ekspresi Saja)' },
                      { value: 'character_dialogue', label: 'Dialog Antar Karakter (Tanpa Narasi)' },
                      { value: 'narration', label: 'Narasi / Voiceover Pencerita' },
                    ]}
                  />

                  {isDialoguePsychologyCategory(activeCategory.id) &&
                    dialogLanguage !== 'none' &&
                    dialogueMode !== 'none' && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <Select
                          label="Psikologi & Emosi Dialog (Situasi Nyata)"
                          value={dialoguePsychology}
                          onChange={(e) =>
                            handleDialoguePsychologyChange(e.target.value as DialoguePsychologyMode)
                          }
                          options={DIALOGUE_PSYCHOLOGY_PRESETS.map((preset) => ({
                            value: preset.id,
                            label: language === 'en' ? preset.labelEn : preset.labelId,
                          }))}
                        />
                        <p className="text-xs text-ink-secondary px-1 leading-snug">
                          {getDialoguePsychologyPreset(dialoguePsychology).descriptionId}
                        </p>
                      </div>
                    )}


                  <div className="space-y-1.5">
                    <Select
                      label="Aplikasi Video AI Tujuan (Opsional)"
                      value={targetModel}
                      onChange={(e) => handleTargetModelChange(e.target.value)}
                      options={MODEL_CAPABILITIES.map((m) => ({
                        value: m.modelId,
                        label:
                          m.modelId === 'universal-neutral'
                            ? 'Otomatis Universal (Bisa Dipakai di Semua Aplikasi Video AI)'
                            : m.modelId === activeViralPreset.recommendedVideoModelId
                            ? `★ ${m.displayName} (Rekomendasi Terbaik AI)`
                            : m.displayName,
                      }))}
                    />
                    <div
                      className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs leading-snug ${
                        targetModel === activeViralPreset.recommendedVideoModelId ||
                        String(targetModel || '').startsWith('google-veo')
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-paper border-paper-line text-ink-secondary'
                      }`}
                    >
                      <div className="min-w-0">
                        {String(targetModel || '').startsWith('google-veo') ? (
                          <>
                            <span className="font-semibold text-ink">
                              Google Flow (Veo 3.1) Aktif:{' '}
                            </span>
                            <span>
                              AI otomatis memecah durasi ≥30d menjadi klip maks 8 detik, mengunci konsistensi frame sambung, dan menyinkronkan voiceover tanpa setting manual.
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-semibold text-ink">
                              Rekomendasi AI ({activeViralPreset.recommendedVideoModelLabel}):{' '}
                            </span>
                            <span>{activeViralPreset.recommendedVideoModelReasonId}</span>
                          </>
                        )}
                      </div>
                      {targetModel !== activeViralPreset.recommendedVideoModelId ? (
                        <button
                          type="button"
                          onClick={() => handleTargetModelChange(activeViralPreset.recommendedVideoModelId)}
                          className="shrink-0 font-semibold text-cinema-accent hover:underline cursor-pointer"
                        >
                          Pakai
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTargetModelChange('universal-neutral')}
                          className="shrink-0 font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          Universal AI
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Opsional Toggle Upload Foto Referensi + Model (Aktif = 15 Kredit · Nonaktif = 3 Kredit untuk Semua Kategori) */}
          {mediaRule.supportsUpload && (
            <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ImageIcon className="w-4 h-4 text-cinema-accent shrink-0" />
                    <span className="text-xs font-bold text-ink">
                      {t('Upload Foto Referensi + Model (Opsional)', 'Upload Reference + Model Photos (Optional)')}
                    </span>
                    <Badge variant={activeReferenceBundleMode ? 'emerald' : 'zinc'}>
                      {activeReferenceBundleMode
                        ? t('Aktif · 15 Kredit (Storyboard + Gambar)', 'Active · 15 Credits (Storyboard + Image)')
                        : t('Nonaktif · 3 Kredit (Prompt JSON)', 'Off · 3 Credits (Prompt JSON)')}
                    </Badge>
                    {bridgedToolBadge && activeReferenceBundleMode && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Terhubung dari {bridgedToolBadge.toolTitle}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {activeReferenceBundleMode
                      ? mediaRule.helperText
                      : t(
                          'Aktifkan jika ingin mengunggah foto referensi/model sekaligus merender gambar visual storyboard (15 Kredit). Jika nonaktif, semua kategori cukup 3 Kredit (Prompt JSON).',
                          'Enable to upload reference/model photos and auto-render storyboard visuals (15 Credits). Keep off for fast 3-Credit JSON across all categories.'
                        )}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={activeReferenceBundleMode}
                  onClick={() => {
                    if (!hasVisualBundleAccess) {
                      showToast({
                        type: 'warning',
                        title: t('Kuota Trial / Kredit Habis', 'Trial Expired or Credits Exhausted'),
                        message: t(
                          'Upload Foto Referensi + Model & Render Visual (15 Kredit) terbuka selama Free Trial 24 jam memiliki sisa kredit atau pada paket Creator Pro & Studio Business.',
                          'Reference + Model Upload & Visual Render (15 Credits) is open during active 24h Free Trial with remaining credits or on Creator Pro & Studio Business.'
                        ),
                      });
                      navigate('/pricing');
                      return;
                    }
                    setIsReferenceBundleEnabled((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors shrink-0 self-start sm:self-center cursor-pointer ${
                    activeReferenceBundleMode
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-white border-paper-line text-ink-secondary hover:text-ink'
                  }`}
                >
                  <span>
                    {activeReferenceBundleMode
                      ? t('Aktif (15 Kredit)', 'On (15 Credits)')
                      : t('Aktifkan (15 Kredit)', 'Enable (15 Credits)')}
                  </span>
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      activeReferenceBundleMode ? 'bg-emerald-600' : 'bg-[#cfc7b8]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        activeReferenceBundleMode ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </div>

              {activeReferenceBundleMode && (
                <>
                  <div
                    className={`grid grid-cols-1 ${
                      mediaRule.supportsCoStarUpload && mediaRule.supportsProductUpload
                        ? 'sm:grid-cols-2 lg:grid-cols-3'
                        : mediaRule.supportsProductUpload || mediaRule.supportsCoStarUpload
                        ? 'sm:grid-cols-2'
                        : ''
                    } gap-3 pt-1 border-t border-paper-line`}
                  >
                    {mediaRule.supportsProductUpload && (
                      <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                        <div className="text-xs font-semibold text-ink">{mediaRule.productSlotLabel}</div>
                        {uploadedProductImage ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => setZoomPreviewAsset(uploadedProductImage)}
                                className="relative group shrink-0 rounded-lg overflow-hidden border border-paper-line cursor-zoom-in"
                                title="Klik untuk memperbesar foto referensi"
                              >
                                <img
                                  src={uploadedProductImage.dataUrl}
                                  alt="Preview referensi"
                                  className="w-20 h-20 object-cover"
                                />
                                <span className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <ZoomIn className="w-4 h-4" />
                                </span>
                              </button>
                              <div className="min-w-0 space-y-1">
                                <span className="text-xs text-ink truncate font-semibold block">{uploadedProductImage.name}</span>
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedProductImage)}
                                  className="inline-flex items-center gap-1 text-[11px] text-cinema-accent font-semibold hover:underline cursor-pointer"
                                >
                                  <ZoomIn className="w-3 h-3" />
                                  <span>Lihat Foto Utuh</span>
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setUploadedProductImage(null)}
                              className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                              aria-label="Hapus foto referensi"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                            <span>
                              {mediaRule.mediaMode === 'commercial_ad'
                                ? 'Pilih Foto Produk / Kemasan'
                                : 'Pilih Foto Referensi Objek / Latar'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                const dataUrl = await compressImageToDataUrl(f);
                                setUploadedProductImage({ name: f.name, dataUrl });
                              }}
                            />
                          </label>
                        )}
                      </div>
                    )}

                    {mediaRule.supportsModelUpload && (
                      <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                        <div className="text-xs font-semibold text-ink">{mediaRule.modelSlotLabel}</div>
                        {uploadedModelImage ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => setZoomPreviewAsset(uploadedModelImage)}
                                className="relative group shrink-0 rounded-lg overflow-hidden border border-paper-line cursor-zoom-in"
                                title="Klik untuk memperbesar foto model"
                              >
                                <img
                                  src={uploadedModelImage.dataUrl}
                                  alt="Preview model"
                                  className="w-20 h-20 object-cover"
                                />
                                <span className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <ZoomIn className="w-4 h-4" />
                                </span>
                              </button>
                              <div className="min-w-0 space-y-1">
                                <span className="text-xs text-ink truncate font-semibold block">{uploadedModelImage.name}</span>
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedModelImage)}
                                  className="inline-flex items-center gap-1 text-[11px] text-cinema-accent font-semibold hover:underline cursor-pointer"
                                >
                                  <ZoomIn className="w-3 h-3" />
                                  <span>Lihat Foto Utuh</span>
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setUploadedModelImage(null)}
                              className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                              aria-label="Hapus foto model"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                            <span>
                              {mediaRule.mediaMode === 'pet_subject'
                                ? 'Pilih Foto Hewan Peliharaan'
                                : mediaRule.mediaMode === 'location_scene'
                                ? 'Pilih Foto Lokasi / Pemandangan'
                                : mediaRule.mediaMode === 'stickman_traits'
                                ? 'Pilih Foto Ciri Khas / Aksesoris'
                                : 'Pilih Foto Model / Karakter'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                const dataUrl = await compressImageToDataUrl(f);
                                setUploadedModelImage({ name: f.name, dataUrl });
                              }}
                            />
                          </label>
                        )}
                      </div>
                    )}
                    {mediaRule.supportsCoStarUpload && (
                      <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                        <div className="text-xs font-semibold text-ink">{mediaRule.coStarSlotLabel}</div>
                        {uploadedCoStarImage ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => setZoomPreviewAsset(uploadedCoStarImage)}
                                className="relative group shrink-0 rounded-lg overflow-hidden border border-paper-line cursor-zoom-in"
                                title="Klik untuk memperbesar foto lawan main"
                              >
                                <img
                                  src={uploadedCoStarImage.dataUrl}
                                  alt="Preview lawan main"
                                  className="w-20 h-20 object-cover"
                                />
                                <span className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <ZoomIn className="w-4 h-4" />
                                </span>
                              </button>
                              <div className="min-w-0 space-y-1">
                                <span className="text-xs text-ink truncate font-semibold block">
                                  {uploadedCoStarImage.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedCoStarImage)}
                                  className="inline-flex items-center gap-1 text-[11px] text-cinema-accent font-semibold hover:underline cursor-pointer"
                                >
                                  <ZoomIn className="w-3 h-3" />
                                  <span>Lihat Foto Utuh</span>
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setUploadedCoStarImage(null)}
                              className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                              aria-label="Hapus foto lawan main"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                            <span>Pilih Foto Wajah Lawan Main / Karakter Ke-2</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                const dataUrl = await compressImageToDataUrl(f);
                                setUploadedCoStarImage({ name: f.name, dataUrl });
                              }}
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Mode Kunci Wajah & Adaptasi Kategori Otomatis */}
                  {uploadedModelImage && (
                    <div className="p-3 rounded-lg bg-white border border-paper-line">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-ink">
                              Adaptasi Model ({activeCategory.name}):
                            </span>
                            <Badge variant="emerald">Ekspresi Dialog Natural</Badge>
                          </div>
                          <p className="text-xs text-ink-secondary">
                            <strong className="text-ink">{activeModelActingSpec.roleSummaryId}.</strong>{' '}
                            {effectiveReferenceLockMode === 'face_only_adaptive'
                              ? activeCategory.id === 'affiliate-marketing'
                                ? 'Wajah dikunci 100%, tampilan & busana mengikuti produk unggahan (IMAGE_B) untuk showcase.'
                                : 'Wajah dikunci 100%, pakaian menyesuaikan zaman, latar, dan kondisi peristiwa.'
                              : 'Wajah & pakaian dikunci sesuai foto dengan ekspresi natural per panel.'}
                          </p>
                        </div>

                        {mediaRule.supportsLockModeToggle && (
                          <div className="inline-flex rounded-lg bg-paper-subtle p-1 border border-paper-line shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setManualLockModeOverride({
                                  catId: activeCategory.id,
                                  mode: 'face_and_outfit',
                                })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                effectiveReferenceLockMode === 'face_and_outfit'
                                  ? 'bg-ink text-paper font-semibold'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              <Lock className="w-3 h-3" />
                              <span>Wajah + Pakaian Utuh</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setManualLockModeOverride({
                                  catId: activeCategory.id,
                                  mode: 'face_only_adaptive',
                                })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                effectiveReferenceLockMode === 'face_only_adaptive'
                                  ? 'bg-cinema-accent text-white font-semibold'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>Wajah Saja (Kostum Adaptif)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* STRUKTUR MICRODRAMA & MINI-SERI MULTI-EPISODE (Aktif utama di Microdrama + Opsional di semua kategori Storytelling & Misteri) */}
          {isEpisodicSupported && (
            <div
              className={`p-4 rounded-xl border space-y-3.5 ${
                isMicrodramaCategory || effectiveTotalEpisodes > 1
                  ? 'bg-[#fbf7f2] border-cinema-accent/35'
                  : 'bg-paper border-paper-line'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Layers className="w-4 h-4 text-cinema-accent shrink-0" />
                    <span className="text-xs font-bold text-ink">
                      {isMicrodramaCategory
                        ? 'Format Short Drama Studio (episode 1 / 4 / 8 / 12 · default 4)'
                        : 'Mode Mini-Seri / Multi-Episode Bersambung (Opsional)'}
                    </span>
                    <Badge variant={effectiveTotalEpisodes > 1 ? 'amber' : 'zinc'}>
                      {effectiveTotalEpisodes > 1
                        ? `Aktif · ${effectiveTotalEpisodes} Episode · ${effectiveStoryFormat === 'mini_series' ? 'Mini Series' : 'Microdrama'}`
                        : '1 Ep Standalone (1 Video Tuntas)'}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {effectiveTotalEpisodes > 1
                      ? `AI menyusun Peta Alur ${effectiveTotalEpisodes} Episode (Series Bible) terlebih dahulu, memulai Storyboard dari Episode 1, lalu Anda dapat klik "Lanjut Susun Episode 2..${effectiveTotalEpisodes}" dengan wajah aktor & cliffhanger tersambung otomatis.`
                      : isMicrodramaCategory
                      ? (selectedEpisodeCountMode === 'auto' ? 'AI memilih jumlah episode sesuai kompleksitas cerita. Struktur adegan, eskalasi, dan payoff mengikuti format yang dipilih.' : 'Jumlah episode dikunci manual; setiap bagian harus mengubah situasi dan perkembangan karakter.')
                      : 'Pilih 3, 5, atau 8 Episode jika ingin membuat cerita bersambung (Mini-Seri) dengan karakter & lokasi yang terkunci lintas episode.'}
                  </p>
                </div>
              </div>

              {isMicrodramaCategory ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Format penceritaan"
                    value={selectedStoryFormat}
                    onChange={(e) => {
                      const nextFormat = e.target.value as StoryFormat;
                      setSelectedStoryFormat(nextFormat);
                      setSelectedEpisodeCountMode('manual');
                      setSelectedEpisodeCount(nextFormat === 'mini_series' ? 8 : 4);
                    }}
                    options={[
                      { value: 'microdrama', label: 'Microdrama — 1 atau 4 episode (Short Drama Studio)' },
                      { value: 'mini_series', label: 'Mini Series — 8 atau 12 episode (Short Drama Studio)' },
                    ]}
                  />
                  <Select
                    label="Jumlah episode"
                    value={selectedEpisodeCountMode === 'auto' ? 'auto' : String(selectedEpisodeCount)}
                    onChange={(e) => {
                      if (e.target.value === 'auto') {
                        setSelectedEpisodeCountMode('auto');
                        return;
                      }
                      setSelectedEpisodeCountMode('manual');
                      setSelectedEpisodeCount(Number(e.target.value) as EpisodeCountPreset);
                    }}
                    options={[
                      { value: 'auto', label: 'Otomatis — AI memilih 4, 8, atau 12 episode' },
                      ...EPISODE_COUNT_PRESETS.filter((preset) => MICRODRAMA_EPISODE_PRESETS.includes(preset.count)).map((preset) => ({
                        value: String(preset.count),
                        label:
                          preset.count === 8 || preset.count === 12
                            ? `${preset.shortId} — ${preset.badgeId} (Mini Series)`
                            : `${preset.shortId} — ${preset.count === 4 ? 'Rekomendasi · 4 episode' : preset.badgeId}`,
                      })),
                      ...EPISODE_COUNT_PRESETS.filter((preset) => !MICRODRAMA_EPISODE_PRESETS.includes(preset.count)).map((preset) => ({
                        value: String(preset.count),
                        label: `${preset.shortId} — ${preset.badgeId} (opsi lama)`,
                      })),
                    ]}
                  />
                  <p className="sm:col-span-2 text-[11px] text-ink-secondary">
                    Short Drama Studio: 4 episode (default), 8 episode, atau 12 episode; 1 episode untuk cerita tuntas. Mode otomatis memilih 4, 8, atau 12 sesuai kompleksitas. Pilihan lama 2–10 episode tetap tersedia.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {EPISODE_COUNT_PRESETS.filter((preset) => [1, 3, 5, 8].includes(preset.count)).map((preset) => {
                    const isSelected = effectiveTotalEpisodes === preset.count;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedEpisodeCount(preset.count)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                          isSelected ? 'bg-ink text-paper border-ink shadow-xs' : 'bg-white text-ink border-paper-line hover:border-cinema-accent/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-xs font-bold">{preset.shortId}</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded">{preset.badgeId}</span>
                        </div>
                        <p className="text-[11px] leading-snug line-clamp-2">{preset.descriptionId}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {isMicrodramaCategory && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-ink">
                        Preset Dunia &amp; Estetika Budaya Microdrama
                      </span>
                      <span className="text-[11px] font-mono text-ink-muted">
                        Smart-Default aktif: Dialog Antar Karakter · 60 Detik (~7.5d/panel) · 9:16
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {MICRODRAMA_CULTURAL_STYLE_PRESETS.map((cult) => {
                        const isSelectedCult = selectedCulturalStylePreset === cult.id;
                        return (
                          <button
                            key={cult.id}
                            type="button"
                            onClick={() =>
                              setSelectedCulturalStylePreset(
                                cult.id as MicrodramaCulturalStylePreset
                              )
                            }
                            className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                              isSelectedCult
                                ? 'bg-ink text-paper border-ink shadow-xs'
                                : 'bg-white text-ink border-paper-line hover:border-cinema-accent/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-bold">{cult.shortLabelId}</span>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  isSelectedCult
                                    ? 'bg-cinema-accent text-white'
                                    : 'bg-paper text-ink-secondary border border-paper-line'
                                }`}
                              >
                                {cult.badgeId}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] leading-snug ${
                                isSelectedCult ? 'text-paper/85' : 'text-ink-secondary'
                              }`}
                            >
                              {cult.descriptionId}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <Select
                      label="Tema Spesifik Microdrama (10 Subkategori)"
                      value={validSubcatId}
                      onChange={(e) => setSelectedSubcatId(e.target.value)}
                      options={activeCategory.subcategories.map((sub) => ({
                        value: sub.id,
                        label: sub.name,
                      }))}
                    />
                    <Select
                      label={language === 'en' ? 'Story Type (12 canonical types)' : 'Tipe Cerita / Story Type (12 tipe kanonis)'}
                      value={effectiveStoryType}
                      onChange={(e) => setSelectedStoryType(e.target.value as MicrodramaStoryType)}
                      options={[
                        {
                          value: 'auto',
                          label:
                            language === 'en'
                              ? 'Auto — AI picks a different type for every idea'
                              : 'Otomatis — AI memilih tipe berbeda untuk tiap ide',
                        },
                        ...MICRODRAMA_STORY_TYPES.map((type) => ({
                          value: type.id,
                          label:
                            language === 'en'
                              ? `${type.labelEn} — ${type.promiseEn}`
                              : `${type.labelId} — ${type.promiseId}`,
                        })),
                      ]}
                    />
                  </div>
                  <p className="text-[11px] text-ink-secondary leading-relaxed">
                    Subkategori tetap menjadi tema cerita. Story Type adalah parameter baru dari Short Drama Studio: ia menentukan apa yang ditunggu penonton dari episode ke episode. Gaya
                    <strong> arketipe viral </strong>
                    dan <strong>gaya cliffhanger lama tidak dipakai untuk Microdrama</strong>
                    ; cliffhanger mengikuti aturan musim (Opening → Rise → Midpoint → Three quarters → Finale).
                  </p>
                </div>
              )}
            </div>
          )}

          {/* KHUSUS KATEGORI TIME TRAVEL SAJA: Pemilih Ide Lokasi Sejarah Nusantara & Masa Depan */}
          {activeCategory.id === 'time-travel' && (
            <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <MapPin className="w-4 h-4 text-cinema-accent shrink-0" />
                    <span className="text-xs font-bold text-ink">
                      Pilih Ide Lokasi &amp; Peristiwa Time Travel (Kejadian Ikonik Dunia, Nusantara &amp; Masa Depan)
                    </span>
                    <Badge variant={activeTimeTravelPreset ? 'amber' : 'emerald'}>
                      {activeTimeTravelPreset
                        ? `Terpilih: ${activeTimeTravelPreset.eraBadge}`
                        : 'Otomatis AI (Kejadian Ikonik Nusantara & Dunia)'}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Pilih peristiwa terkenal &amp; lokasi tak terduga yang memancing rasa penasaran penonton, atau klik &quot;Generate Ulang Lokasi AI&quot; untuk inspirasi baru.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    disabled={isGeneratingTtLocations || isGenerating || isEnhancingIdea}
                    onClick={() => void handleRegenerateTimeTravelLocations()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink hover:bg-ink/90 text-paper text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />
                    <span>
                      {isGeneratingTtLocations
                        ? 'Menyusun Lokasi Baru...'
                        : 'Generate Ulang Lokasi AI (1 Kredit)'}
                    </span>
                  </button>
                  {aiTimeTravelLocationsByGroup[selectedTimeTravelGroup] && (
                    <button
                      type="button"
                      onClick={() => {
                        const curCustom = aiTimeTravelLocationsByGroup[selectedTimeTravelGroup] || [];
                        setAiTimeTravelLocationsByGroup((prev) => {
                          const next = { ...prev };
                          delete next[selectedTimeTravelGroup];
                          return next;
                        });
                        if (
                          selectedTimeTravelLocationId &&
                          curCustom.some((l) => l.id === selectedTimeTravelLocationId)
                        ) {
                          setSelectedTimeTravelLocationId('');
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                    >
                      Kembalikan Lokasi Awal
                    </button>
                  )}
                  {activeTimeTravelPreset && (
                    <button
                      type="button"
                      onClick={() => {
                        if (showStoryboardResultPanel) {
                          resetTopicInSameCategory({ nextTimeTravelLocationId: '', showNotice: true });
                          return;
                        }
                        setSelectedTimeTravelLocationId('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                    >
                      Reset ke Otomatis AI
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {TIME_TRAVEL_LOCATION_GROUPS.map((grp) => {
                  const isActiveGrp = selectedTimeTravelGroup === grp.id;
                  const countInGrp = (
                    aiTimeTravelLocationsByGroup[grp.id] ||
                    TIME_TRAVEL_LOCATIONS.filter((l) => l.group === grp.id)
                  ).length;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => setSelectedTimeTravelGroup(grp.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                        isActiveGrp
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-white text-ink-secondary border-paper-line hover:text-ink'
                      }`}
                    >
                      {grp.labelId} ({countInGrp})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {(
                  aiTimeTravelLocationsByGroup[selectedTimeTravelGroup] ||
                  TIME_TRAVEL_LOCATIONS.filter((loc) => loc.group === selectedTimeTravelGroup)
                ).map((loc) => {
                  const isSelected = selectedTimeTravelLocationId === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        const nextLoc = selectedTimeTravelLocationId === loc.id ? '' : loc.id;
                        if (
                          shouldAutoArchiveStoryboardOnTopicChange({
                            hasActiveStoryboardResult: showStoryboardResultPanel,
                            previousValue: selectedTimeTravelLocationId,
                            nextValue: nextLoc,
                          })
                        ) {
                          resetTopicInSameCategory({
                            nextTimeTravelLocationId: nextLoc,
                            showNotice: true,
                          });
                          return;
                        }
                        setSelectedTimeTravelLocationId(nextLoc);
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                        isSelected
                          ? 'bg-white border-ink ring-2 ring-ink/12'
                          : 'bg-white border-paper-line hover:border-cinema-accent/60'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-mono text-[10px] font-bold">
                            {loc.eraBadge}
                          </span>
                          {isSelected && (
                            <span className="text-[11px] font-bold text-emerald-800">Dipakai ✓</span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-ink leading-snug">{loc.titleId}</div>
                        <p className="text-[11px] text-ink-secondary line-clamp-2 leading-relaxed">
                          {loc.researchFactId}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeTimeTravelPreset && (
                <div className="p-3 rounded-lg bg-[#fbf7f2] border border-cinema-accent/30 text-xs text-ink-secondary">
                  <strong className="text-ink">Sudut Cerita Aktif ({activeTimeTravelPreset.titleId}):</strong>{' '}
                  {activeTimeTravelPreset.researchFactId}
                </div>
              )}
            </div>
          )}

          {transferredCoverAsset && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={transferredCoverAsset.dataUrl}
                  alt={transferredCoverAsset.toolTitle}
                  className="w-14 h-14 rounded-lg object-cover border border-emerald-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900 truncate">
                    Visual Konsep Tersimpan: {transferredCoverAsset.toolTitle}
                  </p>
                  <p className="text-xs text-emerald-800 truncate">
                    Siap digunakan sebagai thumbnail / gambar referensi proyek Anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTransferredCoverAsset(null)}
                className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-ink-muted hover:text-red-700 border border-emerald-200 shrink-0 cursor-pointer"
                aria-label="Hapus gambar konsep"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Kolom Ide / Topik */}
          <div ref={ideaInputSectionRef} className="pt-2 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <label className="text-xs font-semibold text-ink">
                  {activeCategory.id === 'affiliate-marketing'
                    ? t('Detail Produk & Fokus Promosi (Opsional)', 'Product Details & Promotion Focus (Optional)')
                    : t('Tulis Ide / Topik Anda (Opsional untuk Generate Ide AI)', 'Write Your Idea / Topic (Optional for AI Idea Gen)')}
                </label>
                {showStoryboardResultPanel && (
                  <button
                    type="button"
                    disabled={isStudioBusy}
                    onClick={() =>
                      resetTopicInSameCategory({
                        showNotice: true,
                        scrollToInput: false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-cinema-accent/10 hover:bg-cinema-accent/20 border border-cinema-accent/30 text-cinema-accent text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('Topik Baru / Reset', 'New Topic / Reset')}</span>
                  </button>
                )}
              </div>

              {additionalTheme.trim().length > 0 && (
                <button
                  type="button"
                  disabled={isEnhancingIdea || isGenerating}
                  onClick={async () => {
                    const enhanceCost = 1;
                    if (!openRouterActive && !hasSufficientCredits(enhanceCost)) {
                      showToast({
                        type: 'warning',
                        title: t('Kredit Tidak Cukup', 'Insufficient Credits'),
                        message: 'Mengembangkan ide membutuhkan 1 Kredit AI.',
                      });
                      navigate('/pricing');
                      return;
                    }
                    setIsEnhancingIdea(true);
                    setGenerationPhase('enhance');
                    try {
                      const trimmedCurrent = additionalTheme.trim();
                      const matchesKnownVariation = enhanceVariations.some(
                        (v) => v.text.trim() === trimmedCurrent
                      );
                      const baseOriginalSeed =
                        matchesKnownVariation && enhanceOriginalSeed.trim()
                          ? enhanceOriginalSeed.trim()
                          : trimmedCurrent;
                      const priorAiVariations = matchesKnownVariation
                        ? enhanceVariations.filter((v) => !v.isOriginal)
                        : [];
                      const usedDirs = priorAiVariations
                        .map((v) => v.directionId)
                        .filter((v): v is string => Boolean(v));
                      const rawWords = baseOriginalSeed.split(/\s+/).filter(Boolean).length;
                      const result = await enhanceUserIdea({
                        rawIdea: baseOriginalSeed,
                        categoryId: selectedCategoryId,
                        subcategoryId: validSubcatId,
                        subcatName: activeSubcatObj?.name,
                        subcatDescription: activeSubcatObj?.description,
                        platform,
                        visualStyle,
                        dialogLanguage,
                        dialogueMode,
                        dialoguePsychology: isDialoguePsychologyCategory(selectedCategoryId)
                          ? dialoguePsychology
                          : 'auto',
                        duration,
                        cameraMode,
                        tropeArchetype: effectiveTropeArchetype,
                        cliffhangerStyle: effectiveCliffhangerStyle,
                        timeTravelLocationId:
                          activeCategory.id === 'time-travel' ? selectedTimeTravelLocationId : '',
                        customTimeTravelLocation:
                          activeCategory.id === 'time-travel' ? activeCustomTimeTravelLocation : undefined,
                        previousEnhancements: priorAiVariations.map((v) => ({
                          categoryId: selectedCategoryId,
                          directionId: v.directionId,
                          hookLine: v.hookLine,
                          text: v.text,
                        })),
                        usedDirectionIds: usedDirs,
                        uiLanguage: 'id',
                      });
                      if (result.enhancedText && result.enhancedText !== trimmedCurrent) {
                        const nextSeedList = matchesKnownVariation
                          ? enhanceVariations
                          : [{ id: 'orig', label: 'Ide Asli', text: baseOriginalSeed, isOriginal: true }];
                        const nextNumber = nextSeedList.filter((v) => !v.isOriginal).length + 1;
                        const newEntry = {
                          id: `var_${Date.now()}_${nextNumber}`,
                          label: `Variasi #${nextNumber}`,
                          text: result.enhancedText,
                          hookLine: result.hookLine,
                          directionId: result.directionId,
                          directionLabel: result.directionLabel,
                          rationale: result.rationale,
                        };
                        if (!matchesKnownVariation) {
                          setEnhanceOriginalSeed(baseOriginalSeed);
                        }
                        setEnhanceVariations([...nextSeedList, newEntry]);
                        setAdditionalTheme(result.enhancedText);
                        if(!openRouterActive) await deductCredits(enhanceCost, 'enhance_idea', { wordCount: rawWords });
                        showToast({
                          type: 'success',
                          title: `Variasi #${nextNumber} Berhasil Dikembangkan (-1 Kredit AI)`,
                          message:
                            (result.directionLabel ? `[${result.directionLabel}] ` : '') +
                            (result.rationale || 'Ide Anda telah dikembangkan dengan sudut pandang baru.'),
                        });
                      } else {
                        showToast({
                          type: 'info',
                          title: 'Belum Ada Perubahan Baru',
                          message: 'Coba klik ulang atau tambahkan detail kecil pada topik awal Anda.',
                        });
                      }
                      flashProcessingDone('enhance');
                    } catch {
                      showToast({ type: 'error', title: 'Gagal mengembangkan ide', message: 'Coba lagi sebentar.' });
                    } finally {
                      setIsEnhancingIdea(false);
                      setGenerationPhase(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-ink text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97]"
                >
                  {isEnhancingIdea ? (
                    <span>Menganalisis...</span>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />
                      <span>Kembangkan Ide Ini (1 Kredit)</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="relative">
              <Textarea
                rows={3}
                placeholder={
                  activeCategory.id === 'affiliate-marketing'
                    ? getCategoryIdeaPlaceholder(
                        activeCategory.id,
                        activeCategory.groupEn || activeCategory.group,
                        'ai_generate',
                        language
                      )
                        .replace(/^Contoh:\s*/i, language === 'en' ? 'Write product details & affiliate voiceover focus. Example: ' : 'Tulis detail produk & fokus voiceover affiliate Anda. Contoh: ')
                    : getCategoryIdeaPlaceholder(
                        activeCategory.id,
                        activeCategory.groupEn || activeCategory.group,
                        'manual_input',
                        language
                      )
                }
                helperText={
                  activeCategory.id === 'affiliate-marketing'
                    ? 'Isi detail produk dan fokus promosi. Klik "Susun Image-to-Video"; AI akan menyusun storyboard sekaligus voiceover secara otomatis dalam satu proses.'
                    : isAdOrAffiliateCategory
                    ? 'Masukkan detail produk untuk menyusun storyboard iklan.'
                    : 'Pilih tema atau masukkan topik untuk menyusun storyboard.'
                }
                value={additionalTheme}
                onChange={(e) => {
                  const nextText = e.target.value;
                  if (
                    shouldAutoArchiveStoryboardOnTopicChange({
                      hasActiveStoryboardResult: showStoryboardResultPanel,
                      previousValue: additionalTheme,
                      nextValue: nextText,
                    })
                  ) {
                    resetTopicInSameCategory({ nextIdeaText: nextText, showNotice: true });
                    return;
                  }
                  if (!enhanceVariations.some((v) => v.text.trim() === nextText.trim())) {
                    setEnhanceOriginalSeed('');
                    setEnhanceVariations([]);
                  }
                  setAdditionalTheme(nextText);
                }}
              />
              {enhanceVariations.length > 1 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-ink-secondary font-medium mr-1">
                    {t('Riwayat Variasi:', 'Variations:')}
                  </span>
                  {enhanceVariations.map((variant) => {
                    const isSelected = additionalTheme.trim() === variant.text.trim();
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setAdditionalTheme(variant.text)}
                        title={variant.rationale || variant.hookLine || variant.text}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-ink text-paper border-ink font-semibold'
                            : 'bg-white text-ink-secondary border-paper-line hover:border-ink/40 hover:text-ink'
                        }`}
                      >
                        <span>{variant.label}</span>
                        {variant.directionLabel && (
                          <span className={isSelected ? 'text-paper/80' : 'text-ink-muted'}>
                            · {variant.directionLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-paper-line">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <Button
                variant="ink"
                size="lg"
                loading={isGenerating && generationPhase === 'storyboard'}
                disabled={isGenerating || isEnhancingIdea}
                icon={<ArrowRight className="w-4 h-4 text-paper" />}
                onClick={handleDevelopManualIdea}
                className="w-full sm:w-auto font-semibold"
              >
                {activeCategory.id === 'affiliate-marketing'
                  ? activeReferenceBundleMode
                    ? `Susun Image-to-Video + Gambar (${activeStoryboardCost} Kredit)`
                    : `Susun Image-to-Video (${activeStoryboardCost} Kredit)`
                  : activeReferenceBundleMode
                  ? effectiveTotalEpisodes > 1
                    ? `Susun Ep 1/${effectiveTotalEpisodes} + Gambar (${activeStoryboardCost} Kredit)`
                    : `Buat Storyboard + Gambar (${activeStoryboardCost} Kredit)`
                  : effectiveTotalEpisodes > 1
                  ? `Susun Storyboard Ep 1/${effectiveTotalEpisodes} (${activeStoryboardCost} Kredit)`
                  : `Susun Storyboard (${activeStoryboardCost} Kredit)`}
              </Button>
            </div>
          </div>
        </BentoTile>
      </section>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={handleReturnToCategoryGallery}
                >
                  {t('Ganti Kategori', 'Change Category')}
                </Button>
                <GuardedNavLink
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink transition-colors tabular-nums"
                >
                  <Zap className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>
                    {t('Saldo:', 'Balance:')} {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
                    {t('Kredit', 'Credits')}
                  </span>
                </GuardedNavLink>
              </div>

              <section id="idea-generator-form" className="space-y-4">
                <BentoTile className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-center gap-3 min-w-0">
                    {activeCategory.thumbnailUrl && (
                      <img
                        src={activeCategory.thumbnailUrl}
                        alt={activeCategory.name}
                        className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0"
                      />
                    )}
                    <h1 className={`font-display text-lg sm:text-xl font-bold text-ink ${isAffiliate ? "leading-snug" : "truncate"}`}>{activeCategory.name}</h1>
                  </div>

                  {isMicrodramaCategory ? <DramaPicker gallery={gallery}
                    value={drama} episodes={effectiveTotalEpisodes} duration={duration} style={selectedCulturalStylePreset}
                    busy={isStudioBusy} allowed={hasVisualBundleAccess} cost={activeStoryboardCost}
                    includeImage={activeReferenceBundleMode} imageCost={openRouterActive?0:15}
                    changeImage={setIsReferenceBundleEnabled}
                    change={next=>{setIdeas([]);setDrama(next);setAdditionalTheme(premise(next));}}
                    format={(n,d,style)=>{
                      setIdeas([]);setSelectedEpisodeCountMode('manual');
                      setSelectedEpisodeCount(n as EpisodeCountPreset);setSelectedStoryFormat(n>=8?'mini_series':'microdrama');
                      setDuration(d as DurationRange); setSelectedCulturalStylePreset(style as MicrodramaCulturalStylePreset);
                    }}
                    create={()=>void handleDevelopManualIdea()}
                  /> : <>
                  {isTravel ? <>{isMovedTimeTravelLocation(effectiveTimeTravelLocationId) && <p role="status" className="text-xs text-ink-secondary">{fantasyOnlyMessage}</p>}<TimeTravelPicker selected={effectiveTimeTravelLocationId || ''} text={additionalTheme}
                    duration={duration} disabled={isStudioBusy}
                    onPick={(id, text) => {
                      setIdeas([]); setSelectedTimeTravelLocationId(id); setAdditionalTheme(text); setTravelSources(null);
                    }}
                    onDuration={value => {setIdeas([]); setDuration(value as DurationRange);}} />
                    <TravelCameraPicker value={travelCamera} change={setTravelCamera} disabled={isStudioBusy} />
                  </>
                  : isAffiliate ? (
                    <div className="space-y-4">
                      <Input label={t('Nama produk atau merek', 'Product or brand name')} required
                        placeholder="Contoh: Kacamata Laris Acc" maxLength={160}
                        value={productBrandName} onChange={e => setProductBrandName(e.target.value)} />
                      <Textarea label={t('Deskripsi produk', 'Product description')} required rows={5}
                        value={additionalTheme} onChange={e => setAdditionalTheme(e.target.value)}
                        placeholder={t('Tempel deskripsi dari TikTok Shop atau Shopee, termasuk bahan, fitur, dan spesifikasi.', 'Paste your store listing with materials, features and specifications.')}
                        helperText={t('AI memilih poin yang sesuai durasi dan mengubahnya menjadi dialog saat produk diperagakan.', 'AI selects details that fit the duration and matches the dialogue to the demonstration.')} />
                      {!hasVisualBundleAccess && <GuardedNavLink to="/pricing" className="text-sm underline">
                        {t('Foto produk wajib. Lihat paket yang mendukung unggahan foto.', 'Product photo required. See plans with photo uploads.')}
                      </GuardedNavLink>}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <CreativeBrief key={activeCategory.id} id={activeCategory.id} draft={draft} change={setDraft}
                        topics={activeCategory.subcategories} topic={validSubcatId} select={setSelectedSubcatId}
                        text={additionalTheme} episodes={effectiveTotalEpisodes} setEpisodes={n=>{
                          setSelectedStoryFormat(n>1?'mini_series':'microdrama');
                          setSelectedEpisodeCountMode('manual');
                          setSelectedEpisodeCount(n as EpisodeCountPreset);
                        }}/>
                      {activeCategory.id !== 'product-story' && draft.mode !== 'own' && (
                        <CategoryTemplatePicker
                          categoryId={activeCategory.id}
                          selectedId={selectedTemplateId}
                          onSelect={(id) => setSelectedTemplateId(id)}
                          disabled={isStudioBusy}
                        />
                      )}
                    </div>
                  )}
                  {mediaRule.supportsUpload && hasVisualBundleAccess && (
                    <details className="space-y-2 rounded-xl border border-paper-line p-3" open={isAffiliate || Boolean(activeProductImgDataUrl || activeModelImgDataUrl || activeCoStarImgDataUrl)}>
                      <summary className="cursor-pointer text-sm font-semibold text-ink">
                        <ImageIcon className="inline mr-2 w-4 h-4 text-cinema-accent" />
                        <span>{isTravel ? 'Foto host (opsional)' : isAffiliate ? t('Foto referensi', 'Reference photos') : t('Foto referensi (opsional)', 'Reference photos (optional)')}</span>
                      </summary>
                      <div
                        className={`grid grid-cols-1 ${
                          isTravel ? '' : mediaRule.supportsCoStarUpload && mediaRule.supportsProductUpload
                            ? 'sm:grid-cols-2 lg:grid-cols-3'
                            : mediaRule.supportsProductUpload || mediaRule.supportsCoStarUpload
                            ? 'sm:grid-cols-2'
                            : ''
                        } gap-2.5`}
                      >
                        {!isTravel && mediaRule.supportsProductUpload && (
                          <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                            <div className="text-xs font-semibold text-ink">{isAffiliate ? t('Foto produk (wajib)', 'Product photo (required)') : mediaRule.productSlotLabel}</div>
                            {uploadedProductImage ? (
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedProductImage)}
                                  className="flex items-center gap-2 min-w-0 text-left cursor-zoom-in"
                                >
                                  <img src={uploadedProductImage.dataUrl} alt="Preview referensi" className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0" />
                                  <span className="text-[11px] text-ink truncate">{uploadedProductImage.name}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMinimalReferenceRemove('product')}
                                  className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                                  aria-label={t('Hapus foto referensi', 'Remove reference photo')}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                                <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                                <span>{t('Pilih foto', 'Choose photo')}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!f) return;
                                    await handleMinimalReferenceUpload(f, 'product');
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        )}

                        {mediaRule.supportsModelUpload && (
                          <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                            <div className="text-xs font-semibold text-ink">{isTravel ? 'Gunakan foto wajah yang jelas agar host tetap konsisten.' : isAffiliate ? t('Foto model (opsional)', 'Model photo (optional)') : mediaRule.modelSlotLabel}</div>
                            {uploadedModelImage ? (
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedModelImage)}
                                  className="flex items-center gap-2 min-w-0 text-left cursor-zoom-in"
                                >
                                  <img src={uploadedModelImage.dataUrl} alt="Preview model" className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0" />
                                  <span className="text-[11px] text-ink truncate">{uploadedModelImage.name}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMinimalReferenceRemove('model')}
                                  className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                                  aria-label={t('Hapus foto model', 'Remove model photo')}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                                <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                                <span>{t('Pilih foto', 'Choose photo')}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!f) return;
                                    await handleMinimalReferenceUpload(f, 'model');
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        )}

                        {!isTravel && mediaRule.supportsCoStarUpload && (
                          <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                            <div className="text-xs font-semibold text-ink">{mediaRule.coStarSlotLabel}</div>
                            {uploadedCoStarImage ? (
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setZoomPreviewAsset(uploadedCoStarImage)}
                                  className="flex items-center gap-2 min-w-0 text-left cursor-zoom-in"
                                >
                                  <img src={uploadedCoStarImage.dataUrl} alt="Preview karakter kedua" className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0" />
                                  <span className="text-[11px] text-ink truncate">{uploadedCoStarImage.name}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMinimalReferenceRemove('coStar')}
                                  className="p-1.5 rounded-md bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer shrink-0"
                                  aria-label={t('Hapus foto karakter kedua', 'Remove second character photo')}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-lg border border-dashed border-[#c7bfb0] hover:border-cinema-accent text-xs text-ink-secondary hover:text-ink cursor-pointer transition-colors">
                                <Upload className="w-3.5 h-3.5 text-cinema-accent" />
                                <span>{t('Pilih foto', 'Choose photo')}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!f) return;
                                    await handleMinimalReferenceUpload(f, 'coStar');
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        )}
                      </div>
                    </details>
                  )}

                  {(activeCategory.id === 'affiliate-marketing' || activeCategory.id === 'product-story') && (
                    <Select
                      label={t('Durasi video', 'Video duration')}
                      value={duration}
                      onChange={(event) => setDuration(event.target.value as DurationRange)}
                      options={STUDIO_STANDARD_DURATIONS.map(value => ({
                        value,
                        label: parseInt(value, 10) + t(' detik', ' seconds'),
                      }))}
                    />
                  )}

                  {isAffiliate ? (
                    <>
                      <details className="rounded-xl border border-paper-line p-3">
                        <summary className="cursor-pointer text-sm font-semibold">{t('Pengaturan lanjutan', 'Advanced settings')}</summary>
                        <div className="mt-4 space-y-3">
                          <label className="block text-sm font-semibold">
                            {t('Gaya visual', 'Visual style')}
                            <select className="mt-2 block w-full rounded-xl border border-paper-line bg-white p-3 font-normal"
                              value={affiliateStyle} onChange={e => setAffiliateStyle(e.target.value)}>
                              {affiliateStyles.map(({id,label}) => (
                                <option key={id} value={id}>{label}{id === 'vlog' ? t(' (Bawaan)', ' (Default)') : ''}</option>
                              ))}
                              <optgroup label={t('Gaya visual lainnya', 'Other visual styles')}>
                                {VISUAL_STYLES.filter(s => s.id !== 'ugc_handheld').map(s =>
                                  <option key={s.id} value={s.id}>{s.name}</option>)}
                              </optgroup>
                            </select>
                          </label>
                          <figure className="flex flex-wrap items-center gap-4 rounded-xl bg-paper-subtle p-3">
                            <img className="w-32 rounded-lg" src={affiliatePreview} alt={affiliateLabel} loading="lazy" />
                            <figcaption className="min-w-0 flex-1 basis-40 text-sm">
                              <strong>{affiliateLabel}</strong>
                              <p className="mt-1">{affiliateStyle === 'mirror'
                                ? t('Kreator merekam pantulannya di cermin sambil memperlihatkan produk. Ponsel berada di sisi wajah agar produk terlihat jelas.',
                                    'The creator films their reflection with the phone beside their face, keeping the product in view.')
                                : affiliateLook?.description || t('Rekaman ponsel dengan cahaya alami, gerak tangan ringan, dan detail produk yang jelas.',
                                    'Handheld phone footage with natural light, subtle motion and clear product details.')}</p>
                            </figcaption>
                          </figure>
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <Select label={t('Rasio', 'Aspect ratio')} value={platform}
                            onChange={e => setPlatform(e.target.value as Platform)}
                            options={[{value:'tiktok',label:'9:16'}, {value:'multi_platform',label:'16:9'}, {value:'facebook_reels',label:'1:1'}]} />
                          <Select label={t('Bahasa', 'Language')} value={dialogLanguage === 'none' ? 'indonesian' : dialogLanguage}
                            onChange={e => setDialogLanguage(e.target.value as DialogLanguage)}
                            options={[{value:'indonesian',label:'Indonesia'}, {value:'english',label:'English'}, {value:'javanese',label:'Jawa'}, {value:'sundanese',label:'Sunda'}, {value:'mixed',label:'Indonesia + English'}]} />
                          <Select label={t('Suara', 'Audio')} value={dialogLanguage === 'none' ? 'none' : dialogueMode}
                            onChange={e => {
                              if (dialogLanguage === 'none') setDialogLanguage('indonesian');
                              setDialogueMode(e.target.value as DialogueMode);
                            }}
                            options={[{value:'narration',label:'Voiceover'}, {value:'auto',label:t('Kreator bicara langsung','Creator speaking')}, {value:'none',label:t('Musik dan efek suara','Music and sound effects')}]} />
                          <Input label={t('Ajakan beli (opsional)', 'Call to action (optional)')} value={affiliateCta}
                            placeholder={t('Contoh: Cek keranjang kuning', 'Example: Check the basket')}
                            maxLength={200} onChange={e => setAffiliateCta(e.target.value)} />
                        </div>
                      </details>
                      <div className="flex flex-wrap justify-end items-center gap-3">
                        {!affiliateReady && <span className="text-xs text-ink-secondary">
                          {t('Isi nama, deskripsi, dan unggah foto produk.', 'Enter a name, description and product photo.')}
                        </span>}
                        <Button variant="ink" size="lg" loading={isGenerating && generationPhase === 'storyboard'}
                          disabled={!affiliateReady || isStudioBusy} onClick={handleDevelopManualIdea}>
                          {t('Buat Storyboard', 'Create Storyboard')} ({affiliateBundleCost} {t('Kredit','Credits')})
                        </Button>
                      </div>
                    </>
                  ) : <>
                  {isAdOrAffiliateCategory && (
                    <Input
                      label={t('Nama produk / brand (opsional)', 'Product / brand name (optional)')}
                      placeholder={t('Contoh: Kopi Senja', 'Example: Kopi Senja')}
                      value={productBrandName}
                      onChange={(e) => setProductBrandName(e.target.value)}
                    />
                  )}

                  {!automatic && !isTravel && <>
                  <div ref={ideaInputSectionRef} className="space-y-2">
                    <label className="text-xs font-semibold text-ink">
                      {activeCategory.id === 'affiliate-marketing'
                        ? t('Detail produk dan fokus promosi', 'Product details and promotion focus')
                        : t('Ide atau topik', 'Idea or topic')}
                    </label>
                    <Textarea
                      rows={4}
                      helperText={['stickman','what-if','relatable-animated'].includes(activeCategory.id)
                        ? t('Untuk mempertahankan teks asli, pilih Narasi dan awali baris suara dengan “VO:”. Tulis arahan gambar di baris “Visual:” terpisah.', 'Choose Narration and start spoken lines with “VO:” to keep the exact words. Use separate “Visual:” lines for directions.')
                        : undefined}
                      placeholder={
                        activeCategory.id === 'affiliate-marketing'
                          ? t('Tulis detail produk dan fokus promosi...', 'Write product details and promotion focus...')
                          : t('Tulis ide atau topik Anda di sini...', 'Write your idea or topic here...')
                      }
                      value={additionalTheme}
                      onChange={(e) => {
                        const nextText = e.target.value;
                        if (!enhanceVariations.some((v) => v.text.trim() === nextText.trim())) {
                          setEnhanceOriginalSeed('');
                          setEnhanceVariations([]);
                        }
                        setAdditionalTheme(nextText);
                      }}
                    />
                  </div>
                  </>}
                  {gallery}
                  {isTravel ? <>
                    <aside className="rounded-xl bg-paper-subtle p-4 text-sm space-y-2 break-words">
                      <strong>{moment?.label || (travelTopic ? travelLabel(travelTopic) : 'Pilih peristiwa atau tulis sendiri')}</strong>
                      {travelTopic && <p>{moment ? [moment.place,moment.era,moment.peak].join(' · ') : travelTopic}</p>}
                      <p>9 panel · {duration} · {travelSpectacleMode ? 'Puncak peristiwa di panel 7' : 'Puncak di panel 7'} · {travelCameras.find(([id])=>id===travelCamera)?.[1]}</p>
                      {travelSpectacleMode && <p>Peristiwa intens · awal kejadian, puncak visual dan dampak · reaksi host mengikuti kejadian.</p>}
                      {travelReading}
                      {hasVisualBundleAccess ? <><p className="font-bold">Total storyboard · {activeStoryboardCost} kredit</p><p>Generate gambar storyboard tersedia terpisah setelah naskah siap · 15 kredit.</p></>
                        : <GuardedNavLink to="/pricing" className="underline">Lihat paket yang mendukung render gambar</GuardedNavLink>}
                    </aside>
                    <div className="flex flex-wrap gap-3 items-center">
                      <Button variant="ink" size="lg" disabled={!travelReady || isStudioBusy}
                        loading={isGenerating && generationPhase==='storyboard'} onClick={handleDevelopManualIdea}>
                        Buat Storyboard {hasVisualBundleAccess && `(${activeStoryboardCost} kredit)`}
                      </Button>
                      <button type="button" className="text-sm underline" aria-expanded={showAdvancedParams}
                        onClick={()=>setShowAdvancedParams(v=>!v)}>Pengaturan lanjutan</button>
                    </div>
                    {showAdvancedParams && <div className="flex gap-4 flex-wrap text-sm">
                      <label>Rasio <select className="p-2 border rounded-lg" value={platform} onChange={e=>setPlatform(e.target.value as typeof platform)}>
                        <option value="tiktok">9:16</option><option value="multi_platform">16:9</option><option value="facebook_reels">1:1</option></select></label>
                      <label>Destinasi lainnya <select disabled={isStudioBusy} className="block max-w-full w-64 p-2 border rounded-lg" value={effectiveTimeTravelLocationId || ''}
                        onChange={e=>{setIdeas([]);setTravelSources(null);setAdditionalTheme('');setSelectedTimeTravelLocationId(e.target.value);}}>
                        <option value="">Pilih tempat dan era</option>
                        {[...TIME_TRAVEL_LOCATIONS,...allCustomTimeTravelLocations].map(loc=><option key={loc.id} value={loc.id}>{loc.titleId} · {loc.eraBadge}</option>)}
                      </select></label>
                    </div>}
                  </> : <>
                  {hasVisualBundleAccess && !uploadedModelImage && !uploadedProductImage && !uploadedCoStarImage && (
                    <label className="inline-flex gap-2 items-center text-sm font-semibold cursor-pointer">
                      <input type="checkbox" checked={activeReferenceBundleMode} disabled={isStudioBusy}
                        onChange={e => setIsReferenceBundleEnabled(e.target.checked)} />
                      Sertakan gambar storyboard (total 15 kredit)
                    </label>
                  )}
                  <aside className="rounded-xl bg-paper-subtle p-4 text-sm space-y-2 break-words">
                    <strong>Ringkasan · tanpa kredit</strong>
                    <p>{activeCategory.name} · {activeSubcatObj?.name || 'Tema otomatis'} · {duration}
                      {isMicrodramaCategory && ' · '+effectiveTotalEpisodes+' episode'}</p>
                    {activeTimeTravelPreset && <p>{activeTimeTravelPreset.titleId}</p>}
                    {productBrandName && <p>{productBrandName}</p>}
                    {!automatic && additionalTheme && <p className="whitespace-pre-line">{additionalTheme}</p>}
                    {brief.summary && <p className="whitespace-pre-line">{brief.summary}</p>}
                    {isAdOrAffiliateCategory && <p>Gunakan fakta yang dapat dibuktikan. Lengkapi harga dan klaim sebelum publikasi.</p>}
                    <p className="text-xs">Ubah isian di atas untuk memperbarui ringkasan.</p>
                  </aside>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAdvancedParams((v) => !v)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-paper-line bg-white hover:bg-paper-subtle text-xs font-semibold text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{t('Pengaturan lanjutan', 'Advanced settings')}</span>
                        {showAdvancedParams ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <Button
                      variant="ink"
                      size="lg"
                      loading={isGenerating && generationPhase === 'storyboard'}
                      disabled={isStudioBusy || (draft.mode==='own' && !additionalTheme.trim())}
                      icon={<ArrowRight className="w-4 h-4 text-paper" />}
                      onClick={handleDevelopManualIdea}
                      className="w-full sm:w-auto font-semibold"
                    >
                      {activeCategory.id === 'affiliate-marketing'
                        ? activeReferenceBundleMode
                          ? `Susun Image-to-Video + Gambar (${activeStoryboardCost} Kredit)`
                          : `Susun Image-to-Video (${activeStoryboardCost} Kredit)`
                        : activeReferenceBundleMode
                        ? effectiveTotalEpisodes > 1
                          ? `Susun Ep 1/${effectiveTotalEpisodes} + Gambar (${activeStoryboardCost} Kredit)`
                          : `Buat Storyboard + Gambar (${activeStoryboardCost} Kredit)`
                        : effectiveTotalEpisodes > 1
                        ? `Susun Storyboard Ep 1/${effectiveTotalEpisodes} (${activeStoryboardCost} Kredit)`
                        : `Susun Storyboard (${activeStoryboardCost} Kredit)`}
                    </Button>
                  </div>

                  {showAdvancedParams && (
                    <div className="pt-4 border-t border-paper-line space-y-4">
                      <div className="sm:w-64">
                        <Select
                          label={t('Bahasa dialog', 'Dialogue language')}
                          value={dialogLanguage}
                          onChange={(e) => handleDialogLanguageChange(e.target.value as DialogLanguage)}
                          options={[
                            { value: 'indonesian', label: t('Bahasa Indonesia', 'Indonesian') },
                            { value: 'english', label: 'English' },
                            { value: 'javanese', label: 'Bahasa Jawa' },
                            { value: 'sundanese', label: 'Bahasa Sunda' },
                            { value: 'mixed', label: 'Campuran ID + EN' },
                          ].filter(({ value }) => resolveCategoryDialogueLanguage(activeCategory.id, value) === value)}
                        />
                      </div>
                    </div>
                  )}
                  </>}
                  </>}
                  </>}
                </BentoTile>
              </section>
            </>
          )}

      {/* Animated processing infographic — stages follow real application milestones. */}
      {processingOverlayVisible && (
        <StudioProcessingOverlay
          kind={processingOverlayKind}
          completed={processingOverlayCompleted}
          storyboardStage={storyboardProgressStage}
          renderExpected={storyboardRenderExpected}
        />
      )}

      {/* Unified Storyboard Image + Copy-Paste JSON Output Section (Visible only for active matching category) */}
      <div ref={storyboardResultRef}>
        {showStoryboardResultPanel && isTravel && travelTopic && (
          <aside className="mb-3 rounded-xl bg-paper-subtle p-4 text-sm space-y-2 break-words">
            <strong>{moment?.label || travelLabel(travelTopic)}</strong>
            <p>{moment ? [moment.place, moment.era, moment.peak].join(' · ') : travelTopic}</p>
            {travelReading}
          </aside>
        )}
        {showStoryboardResultPanel && (
          <StoryboardResultPanel
            onRegenerated={setActiveSessionStoryboardId}
            isVisualBundleEnabled={activeReferenceBundleMode}
            onStartNewTopic={() =>
              resetTopicInSameCategory({
                showNotice: true,
                scrollToInput: true,
              })
            }
            onEditParameters={handleEditStoryboardParameters}
          />
        )}
      </div>

      {/* 4. Generated Ideas Results Section */}
      {!showStoryboardResultPanel && ideas.length > 0 && (
        <section ref={ideasResultRef} className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cinema-accent" />
                <span>
                  {t(
                    `Hasil Eksplorasi: ${ideas.length} ${resultPresentation.noun}`,
                    `Exploration Results: ${ideas.length} ${resultPresentation.noun}`
                  )}
                </span>
              </h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                {activeCategory.id === 'affiliate-marketing'
                  ? <>Naskah promosi di bawah ditulis agar mudah dibacakan dan tetap berfokus pada produk. Klik <strong>Buat Image-to-Video</strong> untuk melanjutkan.</>
                  : activeCategory.id === 'product-story'
                    ? <>Pilih ide yang menonjolkan produk. Naskah VO dibuat natural, sedangkan arahan visual dan kalimat yang diucapkan ditampilkan terpisah. Klaim produk mengikuti informasi yang tersedia.</>
                    : <>{resultPresentation.intro} Semua ringkasan dan pratinjau ditulis dalam Bahasa Indonesia. Detail teknis untuk aplikasi AI disiapkan saat ide dikembangkan.</>}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {ideas.map((idea, idx) => (
              <BentoTile
                key={idea.id}
                className="p-4 sm:p-6 hover:border-ink/35 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 font-mono text-xs px-2 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-bold">
                      #{idx + 1}
                    </span>
                    <h4 className="font-display text-base font-bold text-ink">{idea.title}</h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="ink"
                      size="sm"
                      loading={developingIdeaId === idea.id}
                      icon={<ArrowRight className="w-4 h-4 text-paper" />}
                      onClick={() => handleDevelopIdea(idea)}
                      title={t(
                        activeReferenceBundleMode
                          ? `Susun adegan video dan buat gambar pendukung (-${activeStoryboardCost} Kredit)`
                          : `Susun urutan adegan dan petunjuk untuk aplikasi video AI (-${activeStoryboardCost} Kredit)`,
                        activeReferenceBundleMode
                          ? `Build video scenes and supporting images (-${activeStoryboardCost} credits)`
                          : `Build the scene sequence and instructions for an AI video app (-${activeStoryboardCost} credits)`
                      )}
                    >
                      {idea.categoryId === 'affiliate-marketing'
                        ? activeReferenceBundleMode
                          ? t(
                              `Buat Image-to-Video + Gambar (${activeStoryboardCost} Kredit)`,
                              `Create Image-to-Video + Image (${activeStoryboardCost} Credits)`
                            )
                          : t(
                              `Buat Image-to-Video (${activeStoryboardCost} Kredit)`,
                              `Create Image-to-Video (${activeStoryboardCost} Credits)`
                            )
                        : idea.seriesBible && idea.seriesBible.totalEpisodes > 1
                        ? activeReferenceBundleMode
                          ? t(
                              `Susun Episode 1/${idea.seriesBible.totalEpisodes} + Gambar (${activeStoryboardCost} Kredit)`,
                              `Build Episode 1/${idea.seriesBible.totalEpisodes} + Image (${activeStoryboardCost} Credits)`
                            )
                          : t(
                              `Susun Episode 1/${idea.seriesBible.totalEpisodes} (${activeStoryboardCost} Kredit)`,
                              `Build Episode 1/${idea.seriesBible.totalEpisodes} (${activeStoryboardCost} Credits)`
                            )
                        : activeReferenceBundleMode
                        ? t(
                            `${resultPresentation.actionLabel} + Gambar (${activeStoryboardCost} Kredit)`,
                            `${resultPresentation.actionLabel} + Image (${activeStoryboardCost} Credits)`
                          )
                        : t(
                            `${resultPresentation.actionLabel} (${activeStoryboardCost} Kredit)`,
                            `${resultPresentation.actionLabel} (${activeStoryboardCost} Credits)`
                          )}
                    </Button>
                  </div>
                </div>

                {/* Hook Callout Box */}
                <div className="p-3 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 text-xs">
                  <span className="font-bold text-cinema-accent block mb-0.5">
                    {resultPresentation.hookLabel}
                  </span>
                  <p className="text-ink leading-relaxed">{idea.hook}</p>
                </div>

                {/* Full spoken script for affiliate and voiced product-story ads */}
                {idea.categoryId === 'affiliate-marketing' ||
                (idea.categoryId === 'product-story' && dialogLanguage !== 'none' && dialogueMode !== 'none') ? (
                  (idea.synopsis || idea.premise) && (
                    <div className="p-3.5 rounded-xl bg-white border border-paper-line space-y-2 text-xs leading-relaxed">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-ink font-bold">
                          {idea.categoryId === 'product-story'
                            ? 'Naskah Voiceover Iklan (Siap Dibacakan):'
                            : t('Naskah Voiceover Utuh (Siap Baca):', 'Full Affiliate Voiceover Script:')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const fullVoText = (idea.synopsis || idea.premise || '').trim();
                            if (!fullVoText) return;
                            void navigator.clipboard.writeText(fullVoText);
                            showToast({
                              type: 'success',
                              title: 'Naskah Voiceover Disalin',
                              message: idea.categoryId === 'product-story'
                                ? 'Naskah voiceover iklan siap ditempel ke TTS atau dibacakan kreator.'
                                : 'Naskah voiceover promosi affiliate siap tempel ke TTS atau catatan rekaman.',
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-medium text-ink cursor-pointer"
                        >
                          <Copy className="w-3 h-3 text-cinema-accent" />
                          <span>Salin Naskah VO</span>
                        </button>
                      </div>
                      <p className="text-ink leading-relaxed font-medium">
                        &ldquo;{idea.synopsis || idea.premise}&rdquo;
                      </p>
                      {idea.premise && idea.synopsis && !idea.synopsis.includes(idea.premise.trim()) && (
                        <p className="text-[11px] text-ink-secondary pt-1 border-t border-paper-line/70">
                          <strong className="text-ink">{idea.categoryId === 'product-story' ? 'Sudut Iklan:' : 'Poin Unggulan:'}</strong> {idea.premise}
                        </p>
                      )}
                    </div>
                  )
                ) : (
                  (idea.premise || idea.synopsis) && (
                    <div className="text-xs leading-relaxed">
                      <span className="text-ink font-semibold">
                        {resultPresentation.summaryLabel}: 
                      </span>
                      <span className="text-ink-secondary">
                        {idea.premise && idea.synopsis && idea.synopsis.includes(idea.premise.trim())
                          ? idea.synopsis
                          : [idea.premise?.trim(), idea.synopsis?.trim()].filter(Boolean).join(' ')}
                      </span>
                    </div>
                  )
                )}

                <details className="group rounded-xl border border-paper-line bg-white">
                  <summary className="flex items-center justify-between gap-3 p-3 text-xs font-semibold text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span>
                      {resultPresentation.detailsLabel}
                      <span className="ml-2 font-normal text-ink-secondary">
                        {idea.seriesBible && idea.seriesBible.totalEpisodes > 1
                          ? `· ${idea.seriesBible.totalEpisodes} episode`
                          : ''}
                        {idea.storyBeats?.length ? ` · ${idea.storyBeats.length} bagian` : ''}
                      </span>
                    </span>
                    <ChevronDown className="w-4 h-4 shrink-0 text-ink-secondary transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-3 pb-3 pt-1 space-y-4">
                {/* Rencana cerita bersambung, bila kategori dan format mendukungnya */}
                {idea.seriesBible && idea.seriesBible.totalEpisodes > 1 && (
                  <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 space-y-2.5 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Layers className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                        <span className="font-bold text-ink">
                          {idea.categoryId === 'microdrama' && idea.episodicConfig?.storyFormat !== 'mini_series' ? 'Rencana Microdrama Bersambung' : 'Rencana Mini Series'} ({idea.seriesBible.totalEpisodes} episode):{' '}
                          {idea.seriesBible.seriesTitle}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-cinema-accent">
                        Benda Penting: {idea.seriesBible.signatureProp}
                      </span>
                    </div>

                    {idea.seriesBible.castSummary?.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-ink-secondary">
                        {idea.seriesBible.castSummary.map((cast, cIdx) => (
                          <span
                            key={cIdx}
                            className="px-2 py-0.5 rounded-md bg-white border border-paper-line text-ink"
                          >
                            <strong>{cast.name}</strong> ({cast.role})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {idea.seriesBible.episodesOutline.map((ep) => (
                        <div
                          key={ep.episodeNumber}
                          className="p-2.5 rounded-lg bg-white border border-paper-line space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-cinema-accent">
                              Episode {ep.episodeNumber}/{idea.seriesBible?.totalEpisodes}
                            </span>
                            <span className="text-xs font-bold text-ink truncate">{ep.title}</span>
                          </div>
                          <p className="text-[11px] text-ink-secondary leading-snug">
                            <strong className="text-ink">Pembuka:</strong> {ep.hook0to3s}
                          </p>
                          <p className="text-[11px] text-ink-secondary leading-snug">
                            <strong className="text-ink">Kejutan di tengah:</strong> {ep.midTwist}
                          </p>
                          <p className="text-[11px] text-emerald-900 leading-snug">
                            <strong>
                              {ep.episodeNumber < (idea.seriesBible?.totalEpisodes || 1)
                                ? 'Akhir Episode:'
                                : 'Penyelesaian:'}
                            </strong>{' '}
                            {ep.endingCliffhanger}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Story Beats — Voiceover Segments Only for Affiliate, Panel Sequence for Other Categories */}
                <div className="space-y-2 pt-2.5 border-t border-paper-line">
                  <div>
                    <span className="text-xs font-semibold text-ink">
                      {resultPresentation.sequenceLabel} ({idea.storyBeats.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {idea.storyBeats.map((beat, bIdx) => {
                      const dramaBeat = idea.categoryId === 'microdrama';
                      const parsedBeat = dramaBeat
                        ? { timeBadge: '', ...parseDramaBeat(beat) }
                        : parseStoryBeatForDisplay(beat, resultPresentation.family === 'time_travel');
                      if (idea.categoryId === 'affiliate-marketing') {
                        const cleanVoLine =
                          parsedBeat.spokenLine ||
                          parsedBeat.visualDesc ||
                          beat.replace(/^\[[^\]]+\]\s*:?\s*/, '').replace(/^["“]|["”]$/g, '');
                        return (
                          <div
                            key={bIdx}
                            className="flex flex-col gap-1 p-2.5 rounded-lg bg-paper border border-paper-line text-xs leading-relaxed"
                          >
                            <span className="inline-flex w-fit px-1.5 py-0.5 rounded bg-white border border-paper-line font-mono text-[11px] font-bold text-cinema-accent tabular-nums">
                              {(parsedBeat.timeBadge || `Segmen ${bIdx + 1}`).replace(/(\d)\s*d\b/gi, '$1 detik')}
                            </span>
                            <p className="text-ink/95 font-medium leading-snug">
                              &ldquo;{cleanVoLine}&rdquo;
                            </p>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={bIdx}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg bg-paper border border-paper-line text-ink-secondary text-xs leading-relaxed"
                        >
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-white border border-paper-line font-mono text-[11px] font-bold text-cinema-accent tabular-nums">
                            Adegan {bIdx + 1}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <span className="text-ink/90">
                              {dramaBeat ? parsedBeat.visualDesc : parsedBeat.visualDesc || beat.replace(/^Panel\s*\d+\s*/i, '')}
                            </span>
                            {parsedBeat.spokenLine && (
                              <p className="text-[11px] text-cinema-accent font-medium leading-snug pt-0.5 border-t border-paper-line/70">
                                {parsedBeat.speakerLabel && (
                                  <span className="font-semibold text-ink">
                                    {parsedBeat.speakerLabel}{dramaBeat ? ' — ' : ': '}
                                  </span>
                                )}
                                &ldquo;{parsedBeat.spokenLine}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                  </div>
                </details>
              </BentoTile>
            ))}
          </div>
        </section>
      )}
        </>
      )}

      {/* Modal Galeri Referensi Gaya Visual AI */}
      <Modal
        isOpen={isVisualGalleryOpen}
        onClose={() => setIsVisualGalleryOpen(false)}
        title="Galeri Referensi Gaya Visual AI"
        subtitle={`${VISUAL_STYLES.length} pilihan estetika visual untuk storyboard video Anda. Klik salah satu untuk memilih langsung.`}
        maxWidth="2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[70vh] overflow-y-auto p-1 pr-2">
          {VISUAL_STYLES.map((style) => {
            const isSelected = visualStyle === style.id;
            const isCategoryCurated =
              style.id === styleRecommendation.styleId ||
              styleRecommendation.alternatives?.includes(style.id as VisualStyle);
            return (
              <div
                key={style.id}
                onClick={() => {
                  handleVisualStyleChange(style.id as VisualStyle);
                  setIsVisualGalleryOpen(false);
                }}
                className={`group p-3 rounded-xl border text-left cursor-pointer transition-colors duration-150 flex flex-col justify-between ${
                  isSelected
                    ? 'bg-white border-ink ring-2 ring-ink/12'
                    : 'bg-white border-paper-line hover:border-ink/35 hover:bg-[#fdfcfa]'
                }`}
              >
                <div className="space-y-2">
                  <div className="relative aspect-video rounded-lg overflow-hidden border border-paper-line bg-paper-subtle">
                    <img
                      src={style.sampleImageUrl}
                      alt={style.name}
                      className={`w-full h-full group-hover:scale-105 transition-transform duration-200 ${
                        style.id === 'motion_explainer' ? 'object-contain bg-[#c8e4f8]' : 'object-cover'
                      }`}
                    />
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-ink/85 text-paper border border-white/15">
                      {style.category}
                    </span>
                    {isCategoryCurated && (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-700 text-white">
                        {style.id === styleRecommendation.styleId ? 'Rekomendasi' : 'Cocok'}
                      </span>
                    )}
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-cinema-accent text-white">
                        <Check className="w-3 h-3 stroke-3" />
                      </span>
                    )}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-ink line-clamp-1">{style.name}</h5>
                    <p className="text-xs text-ink-secondary line-clamp-2 mt-1 leading-relaxed">
                      {style.description}
                    </p>
                  </div>
                </div>
                <div className="pt-2 mt-2 border-t border-paper-line flex items-center justify-between text-[11px]">
                  <span className="text-ink-muted font-mono truncate max-w-32.5">
                    {style.promptKeywords.split(',')[0]}
                  </span>
                  <span className={`font-semibold ${isSelected ? 'text-cinema-accent' : 'text-ink-secondary group-hover:text-ink'}`}>
                    {isSelected ? 'Terpilih ✓' : 'Pilih Gaya'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Modal Konfirmasi Pindah Kategori (Ringkas & Sederhana) */}
      <Modal
        isOpen={Boolean(pendingCategorySwitch)}
        onClose={() => setPendingCategorySwitch(null)}
        title={t('Ganti Kategori?', 'Switch Category?')}
        maxWidth="sm"
      >
        {pendingCategorySwitch && (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              {t(
                `Isian pada "${activeCategory.name}" tetap tersimpan di sesi ini saat pindah ke "${pendingCategorySwitch.targetCategoryName}".`,
                `Your inputs in "${activeCategory.name}" will stay in this session when switching to "${pendingCategorySwitch.targetCategoryName}".`
              )}
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-paper-line">
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5 text-red-700" />}
                onClick={() => {
                  const target = pendingCategorySwitch;
                  setPendingCategorySwitch(null);
                  applyCategorySwitchAndReset(
                    target.targetCategoryId,
                    target.targetSubcatId,
                    target.targetCategoryName,
                    true
                  );
                }}
                className="w-full whitespace-normal text-center text-red-700 hover:bg-red-50 border-red-200"
              >
                {t('Simpan & Ganti', 'Keep & Switch')}
              </Button>
              <Button
                variant="ink"
                size="sm"
                icon={<CheckCircle2 className="w-3.5 h-3.5 text-paper" />}
                onClick={() => {
                  setPendingCategorySwitch(null);
                  enterCategoryParametersView();
                }}
                className="w-full whitespace-normal text-center"
              >
                {t('Lanjutkan', 'Stay')}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Perbesar Foto Model / Produk yang Diupload */}
      <Modal
        isOpen={Boolean(zoomPreviewAsset)}
        onClose={() => setZoomPreviewAsset(null)}
        title={`Pratinjau Foto Referensi — ${zoomPreviewAsset?.name || ''}`}
        subtitle={isTravel
          ? 'Wajah host dikunci dari foto ini saat Generate Gambar Storyboard (15 kredit). Pakaian menyesuaikan zaman dan kondisi peristiwa, bukan disalin dari foto.'
          : 'Foto referensi ini otomatis dikunci saat Anda klik Buat Storyboard + Gambar (0 Kredit Ekstra).'}
        maxWidth="2xl"
      >
        {zoomPreviewAsset && (
          <div className="space-y-3">
            <div className="rounded-xl overflow-hidden bg-paper border border-paper-line flex items-center justify-center p-2">
              <img
                src={zoomPreviewAsset.dataUrl}
                alt={zoomPreviewAsset.name}
                className="max-h-[72vh] w-auto object-contain mx-auto rounded-lg"
              />
            </div>
            <div className="flex justify-end">
              <Button variant="ink" size="sm" onClick={() => setZoomPreviewAsset(null)}>
                Tutup Pratinjau
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
