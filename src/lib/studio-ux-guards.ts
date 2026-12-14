import type { ContentIdea, Project } from '@/types';

export interface StudioCategoryDraftSnapshot {
  currentCategoryId: string;
  nextCategoryId: string;
  additionalTheme: string;
  productBrandName: string;
  hasUploadedModelImage: boolean;
  hasUploadedProductImage: boolean;
  hasTransferredCoverAsset: boolean;
  selectedTimeTravelLocationId: string;
  ideas: ContentIdea[];
  isReferenceBundleEnabled?: boolean;
  language?: 'id' | 'en';
}

export interface CategorySwitchGuardEvaluation {
  isSameCategory: boolean;
  isDirty: boolean;
  shouldConfirm: boolean;
  dirtyItems: string[];
}

/**
 * Evaluates whether switching from `currentCategoryId` to `nextCategoryId` in Content Idea Studio
 * requires user confirmation ("Cancel & Reset Previous Category" vs "Continue Current Category").
 *
 * If the current category is completely empty (no typed idea/brand, no uploaded photos, no selected
 * historical/future location preset, and no generated ideas), switching is instant without a popup.
 */
export function evaluateCategorySwitchGuard(
  snapshot: StudioCategoryDraftSnapshot
): CategorySwitchGuardEvaluation {
  const isEn = snapshot.language === 'en';
  if (!snapshot.nextCategoryId || snapshot.nextCategoryId === snapshot.currentCategoryId) {
    return {
      isSameCategory: true,
      isDirty: false,
      shouldConfirm: false,
      dirtyItems: [],
    };
  }

  const dirtyItems: string[] = [];

  if (snapshot.additionalTheme.trim().length > 0) {
    dirtyItems.push(
      isEn ? 'Typed idea / topic draft' : 'Teks ide / topik yang sudah diketik'
    );
  }

  if (snapshot.productBrandName.trim().length > 0) {
    dirtyItems.push(
      isEn ? 'Product / brand name' : 'Nama produk / merek'
    );
  }

  if (snapshot.hasUploadedModelImage) {
    dirtyItems.push(
      isEn ? 'Uploaded model reference photo (IMAGE_A)' : 'Foto referensi model (IMAGE_A)'
    );
  }

  if (snapshot.hasUploadedProductImage) {
    dirtyItems.push(
      isEn ? 'Uploaded product reference photo' : 'Foto referensi produk'
    );
  }

  if (snapshot.hasTransferredCoverAsset) {
    dirtyItems.push(
      isEn ? 'Concept visual from AI Image Tools' : 'Visual konsep dari AI Image Tools'
    );
  }

  if (
    snapshot.currentCategoryId === 'time-travel' &&
    snapshot.selectedTimeTravelLocationId.trim().length > 0
  ) {
    dirtyItems.push(
      isEn
        ? 'Selected historical / future destination'
        : 'Pilihan lokasi sejarah / masa depan'
    );
  }

  if (Array.isArray(snapshot.ideas) && snapshot.ideas.length > 0) {
    dirtyItems.push(
      isEn
        ? `${snapshot.ideas.length} generated content ideas`
        : `${snapshot.ideas.length} kartu ide konten yang sudah di-generate`
    );
  }

  if (snapshot.isReferenceBundleEnabled && !snapshot.hasUploadedModelImage && !snapshot.hasUploadedProductImage) {
    dirtyItems.push(
      isEn
        ? 'Reference + Model visual mode enabled'
        : 'Mode Foto Referensi + Model aktif'
    );
  }

  const isDirty = dirtyItems.length > 0;
  return {
    isSameCategory: false,
    isDirty,
    shouldConfirm: isDirty,
    dirtyItems,
  };
}

/**
 * Checks whether the current URL query explicitly asks to inspect a saved storyboard result
 * opened from the "Proyek Saya" (My Projects) page (`/studio?view=result`).
 */
export function isExplicitProjectResultRoute(search?: string): boolean {
  return Boolean(search && search.includes('view=result'));
}

/**
 * Determines whether editing a topic input in the same category should automatically archive
 * the previously rendered storyboard result from the Studio screen (while keeping it saved in Proyek Saya).
 */
export function shouldAutoArchiveStoryboardOnTopicChange(params: {
  hasActiveStoryboardResult: boolean;
  previousValue: string;
  nextValue: string;
}): boolean {
  if (!params.hasActiveStoryboardResult) return false;
  return params.previousValue !== params.nextValue;
}

/**
 * Determines whether the bottom `<StoryboardResultPanel />` should be visible inside Content Idea Studio.
 * Hides previous storyboards unless the project belongs to the active Studio generation session
 * (or was explicitly opened from `Proyek Saya`), and matches `selectedCategoryId`.
 */
export function shouldShowStudioStoryboardResult(params: {
  currentProject: Project | null;
  selectedCategoryId: string;
  dismissedProjectId: string | null;
  activeSessionProjectId?: string | null;
}): boolean {
  const { currentProject, selectedCategoryId, dismissedProjectId, activeSessionProjectId } = params;
  if (!currentProject || !Array.isArray(currentProject.scenes) || currentProject.scenes.length === 0) {
    return false;
  }
  if (activeSessionProjectId !== undefined && currentProject.id !== activeSessionProjectId) {
    return false;
  }
  if (dismissedProjectId && currentProject.id === dismissedProjectId) {
    return false;
  }
  if (currentProject.categoryId && currentProject.categoryId !== selectedCategoryId) {
    return false;
  }
  return true;
}

/**
 * Determines whether the top header `Proyek: <Name>` pill should be shown on the current route.
 * Only shown on storyboard-centric routes (`/studio`, `/projects`, `/byok`) when an actual project exists
 * and matches the active context, avoiding confusion on standalone menus like AI Image Tools or Settings.
 */
export function shouldShowHeaderProjectBadge(params: {
  pathname: string;
  currentProject: Project | null;
}): boolean {
  const { pathname, currentProject } = params;
  if (!currentProject) return false;

  const cleanPath = (pathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  const relevantRoutes = new Set(['/studio', '/projects', '/byok']);
  if (!relevantRoutes.has(cleanPath)) {
    return false;
  }

  // On /studio, only display the active project badge if it actually has storyboard scenes or custom user work
  if (cleanPath === '/studio') {
    const hasScenes = Array.isArray(currentProject.scenes) && currentProject.scenes.length > 0;
    const hasSelectedIdea = Boolean(currentProject.selectedIdea);
    return hasScenes || hasSelectedIdea;
  }

  return true;
}

/**
 * Resolves the unified storyboard credit mode across ALL 31 categories based on the optional
 * "Upload Foto Referensi + Model" toggle:
 *  - Toggle ON (Creator Pro / Studio Business / Active 24h Free Trial with credits): 15 Credits (Reference + Model Lock + Simultaneous Storyboard Image Render)
 *  - Toggle OFF: 3 Credits across ALL categories (Fast Storyboard JSON Prompt only)
 */
export function resolveStoryboardCreditMode(params: {
  isReferenceBundleEnabled: boolean;
  isPaid: boolean;
  canAccessVisualBundle?: boolean;
}): {
  activeBundleMode: boolean;
  storyboardAction: 'generate_storyboard_bundle' | 'generate_storyboard';
  creditCost: 15 | 3;
  bundleImageRender: boolean;
} {
  const canUseBundle = params.canAccessVisualBundle ?? params.isPaid;
  const activeBundleMode = Boolean(canUseBundle && params.isReferenceBundleEnabled);
  return {
    activeBundleMode,
    storyboardAction: activeBundleMode ? 'generate_storyboard_bundle' : 'generate_storyboard',
    creditCost: activeBundleMode ? 15 : 3,
    bundleImageRender: activeBundleMode,
  };
}

const PUBLIC_OR_AUTH_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/auth/confirm',
  '/demo',
  '/fitur',
  '/kategori',
  '/harga',
]);

/**
 * Resolves the post-login destination route, guaranteeing `/studio` (Content Idea Studio)
 * whenever no protected studio sub-route was originally requested.
 */
export function resolvePostLoginDestination(fromPathname?: string | null): string {
  const clean = (fromPathname || '').trim().split('?')[0].replace(/\/+$/, '') || '/';
  if (!clean.startsWith('/') || PUBLIC_OR_AUTH_PATHS.has(clean)) {
    return '/studio';
  }
  return clean;
}

/**
 * Determines whether an authenticated user opening `/` (`LandingPage`) should be redirected
 * automatically to `/studio`, while still allowing explicit logo clicks (`/?home=1`).
 */
export function shouldRedirectAuthenticatedLanding(params: {
  isAuthenticated: boolean;
  initialized: boolean;
  search?: string;
  scrollToSection?: string;
  allowLandingState?: boolean;
}): boolean {
  if (!params.initialized || !params.isAuthenticated) return false;
  if (params.scrollToSection) return false;
  if (params.allowLandingState) return false;
  const qs = params.search || '';
  if (qs.includes('home=1')) return false;
  return true;
}

/**
 * Determines the initial view step inside `Content Idea Studio`:
 *  - `'configure_params'` when deep-linked from Trend Radar (`routeState.categoryId`) or Proyek Saya (`?view=result`)
 *  - `'select_category'` by default so the user picks one of 31 categories and immediately enters Parameter Configuration
 */
export function resolveInitialStudioStep(params: {
  hasRouteCategoryId: boolean;
  search?: string;
}): 'select_category' | 'configure_params' {
  const qs = params.search || '';
  if (params.hasRouteCategoryId || qs.includes('view=result') || qs.includes('step=params')) {
    return 'configure_params';
  }
  return 'select_category';
}

export const CATEGORY_IDEA_PLACEHOLDERS: Readonly<Record<string, { id: string; en: string }>> = {
  'time-travel': {
    id: 'Contoh: VLOG jalan pagi di Pasar Majapahit tahun 1350 pegang kamera selfie sambil ngobrol & menawar jajanan kuno ke pedagang lokal, atau POV menyapa prajurit di Sunda Kelapa 1527',
    en: 'Example: Historical selfie VLOG strolling through 1350 Majapahit market chatting with local vendors, or interactive first-person POV in 1527 Sunda Kelapa',
  },
  stickman: {
    id: 'Contoh: Dua karakter stickman minimalis di papan tulis putih memperagakan bedanya kerja sibuk vs kerja fokus dengan ilustrasi baterai energi yang terkuras lucu',
    en: 'Example: Two minimalist stickman figures on a clean whiteboard demonstrating busy work vs deep focus with a funny draining battery meter',
  },
  'pov-experience': {
    id: 'Contoh: POV hari pertama kerja jadi barista di kafe ramai pagi hari — tangan menyeduh espresso sambil menghadapi pelanggan terburu-buru yang memberi tip mengejutkan',
    en: 'Example: First-person POV of a rookie barista’s chaotic morning rush — pouring latte art for an impatient regular who leaves an unexpected note',
  },
  'relatable-animated': {
    id: 'Contoh: Animasi curhat lucu malam Minggu: niat awal tidur jam 9 malam supaya produktif, eh berujung marathon scroll HP sampai jam 3 pagi dengan mata panda',
    en: 'Example: Relatable animated comedy: swearing you will sleep at 9 PM sharp, only to fall down a 3 AM phone rabbit hole with giant dark circles',
  },
  microdrama: {
    id: 'Contoh: Anak sulung yang diremehkan saat pembagian warisan keluarga ternyata diam-diam melunasi seluruh cicilan rumah orang tua — bukti lunas jatuh di meja makan tepat sebelum diusir',
    en: 'Example: An underestimated eldest sibling blamed at a family dinner quietly paid off the parents’ entire mortgage — the stamped bank deed drops onto the table right before eviction',
  },
  'what-if': {
    id: 'Contoh: Bagaimana jika seluruh listrik dan internet di kota besar mati total selama 72 jam — apa yang terjadi pada transaksi, pasokan air & komunikasi warga?',
    en: 'Example: What if a major city lost all power and internet for 72 hours — what physically happens to payments, water pressure, and daily logistics?',
  },
  'ai-transformation': {
    id: 'Contoh: Metamorfosis visual sudut teras rumah sempit berdinding kusam berevolusi tahap demi tahap menjadi taman kopi tropis modern dengan cahaya senja hangat',
    en: 'Example: Smooth architectural evolution of a narrow weathered concrete patio transforming step-by-step into a lush tropical courtyard cafe at golden hour',
  },
  'miniature-giant': {
    id: 'Contoh: Dunia miniatur petugas konstruksi mungil setinggi biji kopi sedang mengaspal retakan biskuit di atas meja makan raksasa dengan ekskavator seukuran koin',
    en: 'Example: Tilt-shift world of tiny coffee-bean-sized road workers paving a giant cracked biscuit on a breakfast table using coin-sized excavators',
  },
  'fantasy-mythology': {
    id: 'Contoh: Kemunculan Garuda raksasa penjaga puncak gunung berkabut saat batu pusaka kuno diletakkan di altar kabut Nusantara ketika gerhana matahari',
    en: 'Example: Awakening of a colossal mythical Garuda above misty archipelago peaks as an ancient glowing talisman touches the stone altar during an eclipse',
  },
  'satisfying-restoration': {
    id: 'Contoh: Restorasi kompor gas tua berkarat milik warung kaki lima hingga kerak hitam terkelupas bersih mengilap dan menyala api biru kembali',
    en: 'Example: Full mechanical restoration of a heavily rusted street-vendor stove back to spotless brushed steel and a crisp blue flame',
  },
  'scenic-aesthetic': {
    id: 'Contoh: Hujan senja tenang membasahi jendela kayu kabin pegunungan — kepulan teh hangat di meja jati, cahaya lampu temaram & rintik air lambat untuk relaksasi',
    en: 'Example: Serene dusk rain trickling down a warm wooden mountain cabin window beside a steaming ceramic mug and soft amber desk lamp',
  },
  'kids-animation': {
    id: 'Contoh: Animasi 3D ceria — Kiko si kelinci kecil dan Bebi si anak bebek bekerja sama menghitung buah mangga warna-warni serta belajar berbagi bekal di kebun matahari',
    en: 'Example: Cheerful 3D kids story — little rabbit Kiko and duckling Bebi count colorful mangoes together and learn to share snacks in a sunny garden',
  },
  'educational-facts': {
    id: 'Contoh: Fakta ilmiah mengapa kulit jari tangan otomatis keriput saat lama berendam air — sistem saraf mengatur cengkeraman alami bak tapak ban basah',
    en: 'Example: The real evolutionary neuroscience behind why fingers prune in water — autonomic nerve vasoconstriction creating natural wet-grip treads',
  },
  'mystery-horror': {
    id: 'Contoh: Penjelasan ilmiah & kisah malam di balik fenomena kelumpuhan tidur (tindihan) pukul 3 pagi beserta suara dengung infrasonik di kamar tua sunyi',
    en: 'Example: Real neurology and eerie nocturnal atmosphere behind 3 AM sleep paralysis episodes accompanied by subtle room infrasound acoustics',
  },
  'animal-pet': {
    id: 'Contoh: VLOG kucing kampung oren bernama Oyen yang bersikap layaknya mandor kos — menginspeksi mangkuk makan kosong sambil menatap sinis ke kamera',
    en: 'Example: Talking pet vlog starring ginger tabby cat Oyen inspecting his empty kibble bowl like a strict landlord glaring at the camera',
  },
  'comedy-meme': {
    id: 'Contoh: Ekspektasi tampil rapi seperti CEO muda di meeting Zoom vs realita cuma pakai kemeja atas doang sementara bawahan celana tidur dan sendal jepit',
    en: 'Example: Looking crisp like a startup executive from the waist up on Zoom vs wearing pajama shorts and flip-flops underneath',
  },
  'social-relationship': {
    id: 'Contoh: Ayah yang selalu bilang "udah makan" lewat telepon ternyata hanya makan nasi hangat dengan kecap agar uang saku anaknya di rantau tetap utuh bulan ini',
    en: 'Example: A quiet father who insists he already ate well on the phone is actually eating plain rice with soy sauce to wire full allowance to his child',
  },
  'challenges-journey': {
    id: 'Contoh: Tantangan jujur Hari ke-1 sampai Hari ke-30 latihan menggambar perspektif 15 menit tiap pagi — dari sketsa berantakan hingga gambar arsitektur bersih',
    en: 'Example: Honest 30-day daily sketching challenge (15 minutes each morning) progressing from shaky Day-1 boxes to crisp architectural ink scenes',
  },
  'food-imagination': {
    id: 'Contoh: Close-up makro adonan martabak manis bersarang sempurna — mentega meleleh perlahan di atas permukaan panas, taburan cokelat-keju renyah & uap hangat menggiurkan',
    en: 'Example: Mouthwatering macro close-up of honeycomb sweet martabak bubbling on cast iron as golden butter melts into crisp chocolate-cheese layers',
  },
  'product-story': {
    id: 'Contoh: Pekerja komuter kulit kusam kehujanan → demo serum vitamin C 10 detik di cermin pagi → wajah tampak segar cerah tanpa efek lengket + CTA akhir',
    en: 'Example: Tired morning commuter with dull skin → 10-second vit-C serum glow demo in bathroom mirror → non-sticky natural finish + clean brand lock',
  },
  'affiliate-marketing': {
    id: 'Contoh: Gamis brokat abu elegan — detail brokat rapi, bahan adem jatuh manis di badan, nyaman dipakai seharian & ajakan cek keranjang kuning',
    en: 'Example: Elegant brocade dress review — intricate lace detail, breathable flowy drape, all-day comfort & direct yellow-basket checkout cue',
  },
  'howto-cooking': {
    id: 'Contoh: Cara masak nasi goreng tek-tek abang gerobak dengan wajan panas tinggi agar smoky wangi tanpa lengket dan bumbu meresap sempurna dalam 5 menit',
    en: 'Example: Street-cart wok-hei fried rice technique at high flame using properly seasoned carbon steel so grains sear cleanly in 5 minutes',
  },
  'howto-diy': {
    id: 'Contoh: Cara merakit rak buku sudut minimalis dari kayu pinus sisa palet hanya pakai bor tangan, lem kayu PVA dan amplas halus agar kuat menahan beban berat',
    en: 'Example: Building a sturdy minimalist floating corner shelf from reclaimed pine slats using basic wood glue joints, pocket screws, and fine sanding',
  },
  'howto-survival': {
    id: 'Contoh: Teknik menyaring air sungai keruh saat berkemah darurat memakai botol bekas, arang kayu, pasir halus & kain bersih sebelum direbus mendidih',
    en: 'Example: Emergency backcountry gravity water filter using a cut bottle layered with clean cloth, crushed charcoal, and fine sand prior to boiling',
  },
  'howto-repair': {
    id: 'Contoh: Cara memperbaiki resleting tas ransel yang macet atau menganga hanya dengan tang tumpul, lilin parafin dan pelumas kering tanpa perlu ganti satu set',
    en: 'Example: Fixing a separating backpack zipper track using gentle needle-nose pliers tensioning and paraffin wax lubrication in under 2 minutes',
  },
  'howto-home-hacks': {
    id: 'Contoh: Trik menghilangkan bau apek di lemari pakaian & sepatu lembap memakai soda kue aktif dan ampas kopi kering tanpa pewangi kimia menyengat',
    en: 'Example: Deodorizing damp closet shoes overnight using breathable pouches of baking soda and thoroughly dried used coffee grounds',
  },
  'howto-gardening': {
    id: 'Contoh: Cara membuat kompos dapur bebas bau di balkon apartemen sempit memakai ember berlubang, serbuk gergaji kering & sisa sayur dalam 7 hari',
    en: 'Example: Making odor-free apartment balcony compost in 7 days by balancing damp kitchen scraps with dry carbon-rich sawdust in an aerated bucket',
  },
  'howto-outdoor': {
    id: 'Contoh: Panduan aman membaca arah mata angin & jejak embun saat mendaki jalur berkabut menggunakan kompas bidik dan pengamatan bayangan matahari',
    en: 'Example: Practical trail navigation in mountain mist using a baseplate compass, topographic contour checks, and solar shadow bearings',
  },
  'howto-science': {
    id: 'Contoh: Eksperimen fisika tekanan udara di meja belajar: mengapa bola pingpong bisa melayang stabil di atas corong hairdryer tanpa jatuh meski dimiringkan',
    en: 'Example: Tabletop Bernoulli & Coanda fluid-dynamics demonstration suspending a ping-pong ball steadily inside an angled airflow stream',
  },
  'howto-art': {
    id: 'Contoh: Teknik shading arsir silang (cross-hatching) memakai pulpen tinta gel agar gambar sketsa wajah langsung berdimensi dramatis dalam 3 tahap sederhana',
    en: 'Example: Three-stage contour cross-hatching technique with a fine-liner pen to build realistic cheekbone depth and rim light on portrait sketches',
  },
  'howto-productivity': {
    id: 'Contoh: Metode aturan 2-menit & blok fokus 25 menit untuk mengatasi menumpuknya tugas kuliah tanpa begadang dan tanpa aplikasi rumit',
    en: 'Example: Combining the 2-minute friction rule with 25-minute single-tab focus sprints to clear a backlog of assignments without late-night burnout',
  },
};

export function getCategoryIdeaPlaceholder(
  categoryId: string,
  groupName: string,
  mode: 'ai_generate' | 'manual_input',
  lang: string
): string {
  const isEn = lang === 'en';
  const entry = CATEGORY_IDEA_PLACEHOLDERS[categoryId];
  if (entry) {
    const baseText = isEn ? entry.en : entry.id;
    if (mode === 'manual_input') {
      return isEn
        ? `Write your own concept/scene flow independently. ${baseText}`
        : `Tulis ide cerita atau urutan adegan versi Anda sendiri. ${baseText}`;
    }
    return baseText;
  }

  const byGroup: Record<string, { id: string; en: string }> = {
    'Storytelling & Entertainment': CATEGORY_IDEA_PLACEHOLDERS['social-relationship'],
    'Visual & AI Creativity': CATEGORY_IDEA_PLACEHOLDERS['ai-transformation'],
    'Education, Facts & Mystery': CATEGORY_IDEA_PLACEHOLDERS['educational-facts'],
    'Social & Short-form Formats': CATEGORY_IDEA_PLACEHOLDERS['animal-pet'],
    'How-To & Viral Knowledge': CATEGORY_IDEA_PLACEHOLDERS['howto-gardening'],
  };

  const fallback = byGroup[groupName] || CATEGORY_IDEA_PLACEHOLDERS.microdrama;
  const fallbackText = isEn ? fallback.en : fallback.id;
  if (mode === 'manual_input') {
    return isEn
      ? `Write your own concept/scene flow independently. ${fallbackText}`
      : `Tulis ide cerita atau urutan adegan versi Anda sendiri. ${fallbackText}`;
  }
  return fallbackText;
}


