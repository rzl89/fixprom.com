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
} from '@/types';
import {
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
} from '@/lib/prompt-compiler';
import { getCategoryById } from '@/context-engine';
import { getVisualStyleById, getStyleNegativePrompt } from '@/lib/visual-styles-catalog';
import {
  buildPublishingPackFallback,
  PILOT_VIRAL_CATEGORY_IDS,
} from '@/lib/flowstoryboard/kids-animation-prompt.mjs';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { saveIdeasToSupabase, fetchRecentIdeasFromSupabase, supabase } from '@/lib/supabase';
import {
  getDiverseAngles,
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
  const currentLang = typeof window !== 'undefined' ? useLanguageStore.getState().language : 'id';
  const category = getCategoryById(config.categoryId, currentLang) || getCategoryById(config.categoryId);
  if (!category) {
    throw new Error(`Category not found: ${config.categoryId}`);
  }

  const subcat =
    category.subcategories.find((s) => s.id === config.subcategoryId) ||
    category.subcategories[0];

  const targetCount = config.ideaCount || 5;

  // 1. Retrieve historical idea memory to avoid repeating past ideas
  let recentIdeas: Array<{ title: string; hook: string; premise: string }> = [];
  try {
    recentIdeas = await fetchRecentIdeasFromSupabase(config.categoryId, 15);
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
          platform: config.platform,
          duration: config.duration,
          visualStyle: config.visualStyle,
          contextName: config.contextProfile.name,
          targetMarket: config.contextProfile.targetMarket,
          targetAudience: config.targetAudience,
          dialogLanguage: config.dialogLanguage || 'indonesian',
          trendApproach: config.trendApproach || 'trend_first',
          storyboardType: config.storyboardType || 'clip',
          productBrandName: config.productBrandName || '',
          additionalTheme: config.additionalTheme,
          topic: config.additionalTheme,
          count: targetCount,
          ideaMemory: { recentIdeas },
          assignedAngles: assignedAngles.map((a) => `${a.name} (${a.angleDescription})`),
          creativeEntropy: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          uiLanguage: currentLang,
          targetModel: config.targetModel || 'universal-neutral',
          creativeFramework: config.creativeFramework || category.creativeFramework,
          hookStyle: config.hookStyle || category.hookStyle,
          visualGuidance: category.visualGuidance,
          globalGuidance:
            config.globalGuidance ||
            (currentLang === 'en'
              ? category.globalGuidanceEn || category.globalGuidance
              : category.globalGuidance),
          customDirective: category.customDirective,
          productReferenceImages: config.productReferenceImages || [],
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const errMsg =
        errBody?.message ||
        errBody?.error ||
        `Server AI mengembalikan status ${res.status}.`;
      throw new Error(errMsg);
    }

    const data = await res.json();
    const rawList = Array.isArray(data.ideas) ? data.ideas : data.ideas ? [data.ideas] : [];
    if (!data.success || rawList.length === 0) {
      throw new Error(
        data?.message || 'Server AI tidak mengembalikan ide konten. Silakan coba lagi.'
      );
    }

    if (data.success && rawList.length > 0) {
        const candidateIdeas: ContentIdea[] = rawList.map((raw: any, idx: number): ContentIdea => ({
          id: `idea_ai_${Date.now()}_${idx + 1}_${Math.random().toString(36).substring(2, 6)}`,
          title: raw.title || `${category.name} #${idx + 1}`,
          hook: raw.hook || '[Detik 0-3] Hook pembuka dramatis',
          premise: raw.premise || category.description,
          synopsis: raw.synopsis || raw.premise || '',
          storyBeats: Array.isArray(raw.storyBeats) && raw.storyBeats.length > 0
            ? raw.storyBeats
            : ['Beat 1 (Hook)', 'Beat 2 (Eskalasi)', 'Beat 3 (Puncak)', 'Beat 4 (Twist)'],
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
            (currentLang === 'en'
              ? category.globalGuidanceEn || category.globalGuidance
              : category.globalGuidance),
          trendEvidence: config.trendApproach === 'trend_first'
            ? 'Format hook tervalidasi dari pola retensi tinggi short-form.'
            : undefined,
          categoryId: category.id,
          subcategoryId: subcat?.id,
          productReferenceImages: config.productReferenceImages,
          saved: false,
          createdAt: new Date().toISOString(),
        }));

        // Filter duplicates within this batch
        const diverseAccepted = filterDiverseBatch(candidateIdeas, targetCount, 0.65);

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
                'Beat 1 (Hook): Kejadian tak terduga langsung menghentikan scroll penonton.',
                'Beat 2 (Eskalasi): Situasi berkembang rumit dengan konflik atau misteri utama.',
                'Beat 3 (Puncak/Climax): Momen paling intens atau visual paling memukau.',
                'Beat 4 (Payoff/Twist): Penyelesaian cerdas atau twist yang memuaskan rasa ingin tahu.',
              ],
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
                (currentLang === 'en'
                  ? category.globalGuidanceEn || category.globalGuidance
                  : category.globalGuidance),
              categoryId: category.id,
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
    const subcatItem = category.subcategories[i % category.subcategories.length] || subcat;
    const setting = settingsPool[i % settingsPool.length];
    const topicHeading = config.additionalTheme ? `[${config.additionalTheme}] ` : '';

    const newIdea: ContentIdea = {
      id: `idea_fallback_${Date.now()}_${i + 1}_${Math.random().toString(36).substring(2, 6)}`,
      title: `${topicHeading}${category.name}: Sudut ${angle.name} #${i + 1}`,
      hook: `[Detik 0-3] "${angle.hookPattern}"`,
      premise: `Pendekatan ${angle.angleDescription.toLowerCase()} menguji ${angle.conflictType.toLowerCase()}`,
      synopsis: `Di ${setting.toLowerCase()}, tokoh utama terlibat dalam situasi tak terduga. ${category.creativeFramework.split('.')[0]}. Keadaan berkembang cepat menuju resolusi tak terduga yang memuaskan penonton.`,
      storyBeats: [
        `Beat 1 (Hook): ${angle.hookPattern}`,
        'Beat 2 (Eskalasi): Situasi berkembang rumit dan taruhan emosional meningkat.',
        'Beat 3 (Puncak/Climax): Momen konfrontasi atau pengungkapan visual paling intens.',
        'Beat 4 (Payoff/Twist): Twist tak terduga yang memberikan sudut pandang baru.',
      ],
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
      categoryId: category.id,
      subcategoryId: subcatItem.id,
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
  const isKidsAnimationCategory = idea.categoryId === 'kids-animation';
  const defaultSceneCount = isAdOrAffiliate ? 9 : 8;
  const effectiveCount = targetSceneCount && targetSceneCount >= 4 ? targetSceneCount : defaultSceneCount;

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
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: storyAuthHeaders,
      body: JSON.stringify({
        action: 'develop_story',
        customApiKey: admin?.openAiApiKey || undefined,
        payload: {
          model: admin?.defaultModel || 'gpt-6.1-terra',
          temperature: admin?.temperature || 0.7,
          idea,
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
          customTopic: options?.customTopic,
          productReferenceImages: idea?.productReferenceImages || [],
          creativeFramework: options?.creativeFramework || idea?.creativeFramework,
          hookStyle: options?.hookStyle || idea?.hookStyle,
          globalGuidance: options?.globalGuidance || idea?.globalGuidance,
          visualGuidance:
            getCategoryById(idea?.categoryId || '')?.visualGuidance,
          customDirective:
            getCategoryById(idea?.categoryId || '')?.customDirective,
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.package) {
        const pkg = data.package;
        const char = pkg.character || {};
        const wb = pkg.worldBible || {};
        const rawScenes = Array.isArray(pkg.scenes) ? pkg.scenes : [];

        const character: CharacterBible = {
          id: `char_${Date.now()}_1`,
          projectId,
          name: char.name || 'Rian Pratama',
          role: char.role || 'Protagonis Utama',
          appearance: char.appearance || 'Pria muda berpenampilan rapi dengan pandangan tajam.',
          clothing: char.clothing || 'Jaket katun gelap dengan kaos polos.',
          personality: char.personality || 'Tenang, analitis, dan adaptif.',
          voiceStyle: char.voiceStyle || 'Bicara pelan tapi tegas, nada rendah tenang.',
          consistencyAnchors: Array.isArray(char.consistencyAnchors)
            ? char.consistencyAnchors
            : ['Jaket katun gelap kanonis', 'Jam tangan kulit cokelat'],
        };

        const worldBible: WorldBible = {
          id: `wb_${Date.now()}`,
          projectId,
          name: wb.name || `${idea.title} Universe`,
          environmentType: wb.environmentType || 'mixed',
          description: wb.description || idea.synopsis,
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
          dialogue: s.dialogue,
          narration: s.narration,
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
          negativePrompt:
            s.negativePrompt ||
            'blurry, distorted facial features, low quality, watermark, extra limbs',
          locked: false,
          action: s.action || s.characterActions,
          reaction: s.reaction,
          timeHint: s.timeHint || s.time_hint,
          keyObject: s.keyObject || s.key_object,
          emotion: s.emotion,
          voiceoverLine: s.voiceoverLine || s.voiceover,
        }));

        // Mock project representation to compute or validate FlowStoryboard package
        const mockProject: Project = {
          id: projectId,
          userId: 'owner',
          name: idea.title,
          categoryId: idea.categoryId,
          contextProfile: {
            id: 'profile',
            name: 'Indonesia Natural',
            targetMarket: 'Indonesia',
            environment: 'urban',
            visualStyle: idea.visualStyle,
            dialogLanguage: 'indonesian',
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
          selectedIdea: idea,
          characters: [character],
          worldBible,
          scenes,
          status: 'draft',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const imagePromptJson: StoryboardImagePromptJSON =
          pkg.imagePromptJson && Array.isArray(pkg.imagePromptJson.panels)
            ? pkg.imagePromptJson
            : generateStoryboardImageJson(mockProject);

        const videoPromptJson: StoryboardVideoPromptJSON =
          pkg.videoPromptJson && Array.isArray(pkg.videoPromptJson.timeline)
            ? pkg.videoPromptJson
            : generateStoryboardVideoJson(mockProject, imagePromptJson);

        const validationReport: StoryboardValidationReport =
          pkg.validationReport || validateStoryboardPackage(imagePromptJson, videoPromptJson);

        const planSummary: string[] = Array.isArray(pkg.planSummary)
          ? pkg.planSummary
          : [
              `Visual Style: ${idea.visualStyle.replace(/_/g, ' ')} | Aspect Ratio: 16:9`,
              `Narrative Arc: 9-Panel cinematic contact sheet with high-retention hook`,
              `Typography: Minimal premium typography (max 3 placements)`,
              `Audio & VO: 10.0s total runtime, ~50% VO coverage (max 15 words total)`,
            ];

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
            characters: [character],
            worldBible,
            scenes,
            imagePromptJson,
            videoPromptJson,
            planSummary,
            validationReport,
            publishingPack,
          };
        }
      }
    }
  } catch (err) {
    console.info('Backend story develop proxy offline, utilizing Algorithmic Context Engine.', err);
  }

  // 2. Deterministic Algorithmic Fallback
  await new Promise((resolve) => setTimeout(resolve, 800));

  const isStickmanCategory = idea.categoryId === 'stickman';
  const characters: CharacterBible[] = isKidsAnimationCategory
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
          backstory: 'Anak gajah ceria yang selalu bertualang bersama Bebek Kecil.',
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
          backstory: 'Sahabat setia Gajah Kecil yang penuh kejutan lucu.',
          voiceStyle: 'Suara riang imut dengan kwek-kwek ceria dan efek ASMR bulu halus serta cipratan air.',
          consistencyAnchors: [
            'Fluffy soft yellow duckling feathers',
            'Small orange beak and tiny orange webbed feet',
            'Oversized expressive eyes',
          ],
        },
      ]
    : isStickmanCategory
      ? [
          {
            id: `char_${Date.now()}_1`,
            projectId,
            name: 'Stik (Hero Stickman)',
            age: 20,
            gender: 'Minimalist Stickman Figure',
            appearance:
              'Minimalist high-contrast white/black stickman figure with crisp uniform stroke weight, expressive round head, big comedic reaction eyes/brows when surprised, and dynamic stretch-and-squash limbs.',
            clothing: 'Minimalist stick silhouette (zero human clothes or photo textures).',
            personality: 'Ekspresif, impulsif, penuh energi komedi slapstick.',
            role: 'Protagonis Utama',
            backstory: 'Figur stickman ikonik yang selalu terjebak dalam situasi kacau penuh plot twist.',
            voiceStyle:
              'Dialog singkat tajam dipadu SFX kartun whoosh, boing, elastic snap, dan dramatic bass drop.',
            consistencyAnchors: [
              'Crisp uniform stickman stroke weight',
              'Clean high-contrast minimalist background',
              'Signature expressive posture & motion smear accents',
            ],
          },
        ]
      : [
        {
          id: `char_${Date.now()}_1`,
          projectId,
          name: 'Rian Adiputra',
          age: 26,
          gender: 'Laki-laki',
          appearance: 'Pria muda berambut rapi bergelombang, tatapan observatif, postur tegak atletis.',
          clothing: 'Jaket overshirt katun abu-abu tua di atas kaos hitam polos, celana chino gelap.',
          personality: 'Cerdas, tenang, mudah penasaran terhadap hal-hal ganjil di sekitarnya.',
          role: 'Protagonis Utama',
          backstory: 'Seorang profesional muda yang gemar mendokumentasikan fenomena visual unik.',
          voiceStyle:
            'Bicara pelan tapi tegas, nada rendah tenang. Jarang berteriak. Ketika penasaran, suaranya melembut dan lambat. Ketika terkejut, kalimatnya singkat dan tajam.',
          consistencyAnchors: [
            'Jaket overshirt abu-abu tua katun',
            'Jam tangan kulit cokelat tua di tangan kiri',
            'Gaya rambut undercut belah samping rapi',
          ],
        },
      ];

  const worldBible: WorldBible = {
    id: `wb_${Date.now()}`,
    projectId,
    name: `${idea.title} Universe`,
    environmentType: 'mixed',
    description: `Dunia visual sinematik dengan atmosfer mendalam yang mendukung premis: ${idea.premise}`,
    timeOfDay: 'Sore hari menjelang senja (Golden hour)',
    weather: 'Cerah dengan hembusan angin sejuk',
    props: ['Smartphone kamera pro', 'Notebook catatan kulit', 'Kunci kuno berukir'],
    rules: [
      'Pencahayaan naturalistik dengan kontras bayangan tajam.',
      'Karakter selalu mengenakan kostum kanonis yang sama antar-adegan.',
      'Gerakan kamera stabil dengan depth-of-field sinematik.',
    ],
    moodAndTone: 'Cinematic, suspenseful, grounded realism',
    colorPalette: ['#0A0A0E', '#F59E0B', '#27272A', '#E4E4E7'],
  };

  const beats = [
    { title: 'Opening Hook (0-2s)', purpose: 'Menghentikan scroll penonton dalam 2 detik pertama' },
    { title: 'The Problem Context', purpose: 'Menunjukkan detail dan kompleksitas situasi' },
    { title: 'The Subject Reveal', purpose: 'Pengungkapan elemen kunci dalam cerita' },
    { title: 'Core Interaction', purpose: 'Karakter berinteraksi dengan fokus cerita' },
    { title: 'Escalation & Mystery', purpose: 'Meningkatkan taruhan dan ketegangan' },
    { title: 'Key Action & Turning Point', purpose: 'Aksi dinamis menuju titik balik' },
    { title: 'The Climax Moment', purpose: 'Puncak ketegangan visual dan interaksi karakter' },
    { title: 'The Payoff / Twist', purpose: 'Resolusi akhir yang memuaskan dan berkesan' },
    { title: 'End Card & Lingering Payoff', purpose: 'Meninggalkan kesan mendalam dan dorongan interaksi' },
  ];

  const fallbackDialogues = [
    'Tunggu... ini bukan tempat yang seharusnya.',
    'Ada yang aneh di sini. Aku perlu waktu sebentar.',
    'Ini bukan kebetulan. Tidak mungkin.',
    'Ada petunjuk lain di balik ini semua.',
    'Semuanya mengarah pada satu kesimpulan.',
    'Aku sudah melihat ini sebelumnya — di waktu berbeda.',
    'Semuanya berubah mulai detik ini.',
    'Jadi ini yang sebenarnya terjadi selama ini.',
    'Kebenarannya baru saja dimulai.',
  ];

  const scenes: Scene[] = [];

  for (let s = 1; s <= effectiveCount; s++) {
    const beat = beats[(s - 1) % beats.length];

    const castDesc = isKidsAnimationCategory
      ? 'Cute Baby Elephant with soft blue-grey skin, pink inner ears, big expressive brown eyes and adorable fluffy yellow Baby Duck with small orange beak in a sunny enchanted meadow'
      : 'A 26-year-old protagonist named Rian wearing a dark grey cotton overshirt in a contemporary setting';

    scenes.push({
      id: `scene_${Date.now()}_${s}`,
      projectId,
      sceneNumber: s,
      beatTitle: `Scene ${s}: ${beat.title}`,
      purpose: beat.purpose,
      summary: `${isKidsAnimationCategory ? 'Gajah Kecil & Bebek Kecil' : 'Rian'} berada di adegan ke-${s}. ${idea.storyBeats?.[(s - 1) % (idea.storyBeats?.length || 1)] || 'Peristiwa penting berlangsung dengan intensitas emosional.'}`,
      location: {
        environmentType: isKidsAnimationCategory ? 'natural' : 'urban',
        description: isKidsAnimationCategory
          ? 'Lush colorful sunny forest clearing beside a sparkling shallow pond with soft moss and gentle wildflowers'
          : 'Modern architectural interior with wide floor-to-ceiling glass windows overlooking ambient landscape',
        timeOfDay: isKidsAnimationCategory ? 'Warm sunny golden morning' : s % 2 === 1 ? 'Golden hour evening light' : 'Twilight dusk ambient lighting',
        weather: 'Clear warm atmosphere',
      },
      characterActions: isKidsAnimationCategory
        ? 'Baby Elephant wiggles its cute trunk playfully while fluffy yellow Baby Duck hops happily, synchronized with gentle ASMR footsteps and water splashes.'
        : 'Rian inspects the surroundings carefully, turning his head towards camera with focused expression.',
      props: isKidsAnimationCategory ? ['Fresh green leaves', 'Sparkling water droplets'] : ['Smartphone with illuminated screen', 'Leather notebook'],
      dialogue: fallbackDialogues[(s - 1) % fallbackDialogues.length],
      narration: s === 2 ? (isKidsAnimationCategory ? 'Langkah kecil mereka membawa kejutan manis di tepi kolam.' : 'Setiap detik membawa petunjuk baru yang tak terduga.') : undefined,
      camera: {
        shot: s === 1 ? 'Medium Close-Up' : s === 7 ? 'Hero Close-Up' : 'Tracking Shot',
        angle: isKidsAnimationCategory ? 'Low-angle adorable character perspective' : 'Eye-level cinematic angle',
        movement: s === 1 ? 'Gentle push-in' : 'Smooth tracking shot',
        framing: 'Rule of thirds, strong subject separation from background',
      },
      lighting: 'Warm key light at 45 degrees, soft rim light along character silhouette',
      continuityAnchors: characters[0].consistencyAnchors,
      imagePrompt: `${resolvedStyleSpec.promptKeywords}. ${castDesc}. ${beat.title}. Rich tactile lighting, accurate anatomy.`,
      videoPrompt: `${resolvedStyleSpec.promptKeywords}. Smooth tracking shot featuring ${castDesc}. Accurate physics, natural expressive motion.`,
      negativePrompt: `${resolvedStyleNeg}, blurry, distorted facial features, extra limbs, watermark, bad anatomy${isKidsAnimationCategory ? ', adult human man, random human in grey jacket' : ''}`,
      locked: false,
    });
  }

  const fallbackProject: Project = {
    id: projectId,
    userId: 'owner',
    name: idea.title,
    categoryId: idea.categoryId,
    platform: options?.platform || idea.platform,
    contextProfile: {
      id: 'profile',
      name: 'Indonesia Natural',
      targetMarket: 'Indonesia',
      environment: 'urban',
      visualStyle: idea.visualStyle,
      dialogLanguage: 'indonesian',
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
    selectedIdea: idea,
    characters,
    worldBible,
    scenes,
    productReferenceImages: idea?.productReferenceImages,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const imagePromptJson = generateStoryboardImageJson(fallbackProject);
  const videoPromptJson = generateStoryboardVideoJson(fallbackProject, imagePromptJson);
  const validationReport = validateStoryboardPackage(imagePromptJson, videoPromptJson);

  return {
    characters,
    worldBible,
    scenes,
    imagePromptJson,
    videoPromptJson,
    planSummary: [
      `Visual Style: ${idea.visualStyle.replace(/_/g, ' ')} | Aspect Ratio: 16:9`,
      `Narrative Arc: 9-Panel cinematic contact sheet with high-retention hook`,
      `Typography: Minimal premium typography (max 3 placements)`,
      `Audio & VO: 10.0s total runtime, ~50% VO coverage (max 15 words total)`,
    ],
    validationReport,
    publishingPack: buildPublishingPackFallback(idea, scenes, dialogLanguage),
  };
}
