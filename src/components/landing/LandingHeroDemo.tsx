import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, Image as ImageIcon, Loader2, Pause, Play, RefreshCw } from 'lucide-react';
import type { PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { getPublicToolsForCategory } from '@/lib/ai-image-tools-public';
import { HERO_AUTOPLAY_MS, advanceLandingHeroAutoplay, type LandingHeroAutoState } from '@/lib/landing-hero-autoplay';

interface DemoCategory {
  id: string;
  name: string;
  description?: string;
}

interface LandingHeroDemoProps {
  categories: DemoCategory[];
  tools: PublicAiImageTool[];
  visibilityStatus: 'loading' | 'ready' | 'error';
  lang: 'id' | 'en';
  onOpenTool: (tool: PublicAiImageTool) => void;
  onShowAll: (categoryId: string) => void;
  onRetryVisibility: () => void;
}

const SWIPE_THRESHOLD_PX = 36;

function prefersReducedMotionNow(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isDesktopViewportNow(): boolean {
  return typeof window === 'undefined' || typeof window.matchMedia !== 'function'
    ? true
    : window.matchMedia('(min-width: 640px)').matches;
}

/**
 * Interactive landing hero stage backed by the active public catalog.
 * Autoplay slides every 4 seconds; after three tool steps it advances to the next visible
 * category in Admin order. Any direct manipulation stops autoplay until Play is pressed again.
 */
export const LandingHeroDemo: React.FC<LandingHeroDemoProps> = ({
  categories,
  tools,
  visibilityStatus,
  lang,
  onOpenTool,
  onShowAll,
  onRetryVisibility,
}) => {
  const [autoState, setAutoState] = useState<LandingHeroAutoState>({ categoryId: null, step: 0 });
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotionNow());
  const [isDesktop, setIsDesktop] = useState<boolean>(isDesktopViewportNow);
  const dragStartX = useRef<number | null>(null);
  const dragDistance = useRef(0);
  const suppressClick = useRef(false);
  const suppressTimer = useRef<number | null>(null);

  const activeCategory = categories.find((category) => category.id === autoState.categoryId) || categories[0];
  const orderedTools = useMemo(() => {
    if (!activeCategory) return [];
    const mapped = getPublicToolsForCategory(tools, activeCategory.id);
    return [...mapped].sort((a, b) => Number(b.kind === 'flagship') - Number(a.kind === 'flagship'));
  }, [tools, activeCategory]);

  const toolCount = orderedTools.length;
  const visibleCount = isDesktop ? 3 : 1;
  const activeOffset = toolCount > 0 ? ((autoState.step % toolCount) + toolCount) % toolCount : 0;
  const slides = useMemo(
    () => (toolCount > 0 ? [...orderedTools, ...orderedTools.slice(0, visibleCount)] : []),
    [orderedTools, toolCount, visibleCount]
  );

  // Autoplay: 4s slide cadence, three tool steps per category, then next category in Admin order.
  useEffect(() => {
    if (!isPlaying || visibilityStatus !== 'ready' || categories.length === 0) return;
    const timer = window.setInterval(() => {
      setAutoState((previous) => advanceLandingHeroAutoplay(previous, categories, tools));
    }, HERO_AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, visibilityStatus, categories, tools]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 640px)');
    const onChange = () => setIsDesktop(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onReduceChange = () => {
      if (reduceQuery.matches) setIsPlaying(false);
    };
    reduceQuery.addEventListener('change', onReduceChange);
    return () => {
      reduceQuery.removeEventListener('change', onReduceChange);
      if (suppressTimer.current !== null) window.clearTimeout(suppressTimer.current);
    };
  }, []);

  const stopAutoplay = () => setIsPlaying(false);

  const selectCategory = (categoryId: string) => {
    stopAutoplay();
    setAutoState({ categoryId, step: 0 });
  };

  const goToOffset = (requestedOffset: number) => {
    if (toolCount === 0 || !activeCategory) return;
    stopAutoplay();
    const nextOffset = ((requestedOffset % toolCount) + toolCount) % toolCount;
    setAutoState({ categoryId: activeCategory.id, step: nextOffset });
  };

  const goPrevious = () => goToOffset(activeOffset - 1);
  const goNext = () => goToOffset(activeOffset + 1);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragStartX.current = event.clientX;
    dragDistance.current = 0;
    stopAutoplay();
  };
  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    dragDistance.current = event.clientX - dragStartX.current;
  };
  const finishSwipe = () => {
    if (dragStartX.current === null) return;
    const distance = dragDistance.current;
    dragStartX.current = null;
    dragDistance.current = 0;
    if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) {
      suppressClick.current = true;
      if (suppressTimer.current !== null) window.clearTimeout(suppressTimer.current);
      suppressTimer.current = window.setTimeout(() => { suppressClick.current = false; }, 80);
      if (distance < 0) goNext();
      else goPrevious();
    }
  };
  const cancelSwipe = () => {
    dragStartX.current = null;
    dragDistance.current = 0;
  };

  const openToolFromCard = (tool: PublicAiImageTool) => {
    if (suppressClick.current) return;
    stopAutoplay();
    onOpenTool(tool);
  };

  const progressLabel = lang === 'en' ? `Position ${activeOffset + 1} of ${toolCount}` : `Posisi ${activeOffset + 1} dari ${toolCount}`;
  const pauseLabel = isPlaying
    ? lang === 'en' ? 'Pause automatic movement' : 'Jeda gerakan otomatis'
    : lang === 'en' ? 'Play automatic movement' : 'Mulai gerakan otomatis';

  return (
    <div className="rounded-2xl bg-white border border-paper-line overflow-hidden shadow-[0_18px_45px_-30px_rgba(20,20,19,0.45)]">
      <div className="px-4 sm:px-5 py-3.5 bg-[#EFECE4] border-b border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-paper" aria-hidden="true">
            <ImageIcon className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="font-semibold text-ink">{lang === 'en' ? 'Live Tool Matcher' : 'Pencocok Tool Langsung'}</div>
            <div className="text-[11px] text-ink-secondary">{lang === 'en' ? 'Real categories, real tools from the active catalog.' : 'Kategori nyata, tool nyata dari katalog yang aktif.'}</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-md border border-paper-line bg-white px-2.5 py-1 text-[11px] font-mono text-ink-secondary tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-cinema-accent" aria-hidden="true" />
          {tools.length} {lang === 'en' ? 'active tools' : 'tool aktif'}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {visibilityStatus !== 'ready' ? (
          visibilityStatus === 'loading' ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center" role="status" aria-live="polite">
              <Loader2 className="h-5 w-5 animate-spin text-cinema-accent" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">{lang === 'en' ? 'Loading the active tool catalog...' : 'Memuat katalog tool aktif...'}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center" role="alert">
              <AlertTriangle className="h-5 w-5 text-cinema-accent" aria-hidden="true" />
              <p className="max-w-md text-sm text-ink-secondary">
                {lang === 'en'
                  ? 'Tool availability could not be verified, so unverified tools are not shown.'
                  : 'Status tool belum diverifikasi, jadi tool yang belum terverifikasi tidak ditampilkan.'}
              </p>
              <button
                type="button"
                onClick={onRetryVisibility}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {lang === 'en' ? 'Try Again' : 'Coba Lagi'}
              </button>
            </div>
          )
        ) : !activeCategory ? (
          <p className="py-12 text-center text-sm text-ink-secondary">{lang === 'en' ? 'No categories are currently published.' : 'Belum ada kategori yang ditampilkan di web.'}</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cinema-accent">{lang === 'en' ? 'Step 1 · Choose a category' : 'Langkah 1 · Pilih kategori'}</div>
                <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                  {lang === 'en' ? 'Pick a category, see the tools that actually fit.' : 'Pilih kategori, lihat tool yang benar-benar cocok.'}
                </h2>
              </div>
              <label className="shrink-0 sm:w-56">
                <span className="sr-only">{lang === 'en' ? 'Choose a content category' : 'Pilih kategori konten'}</span>
                <select
                  value={activeCategory.id}
                  onChange={(event) => selectCategory(event.target.value)}
                  aria-label={lang === 'en' ? 'Choose a content category' : 'Pilih kategori konten'}
                  className="w-full min-h-11 cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base sm:text-sm font-medium text-ink outline-none transition-colors focus:border-cinema-accent"
                >
                  {categories.map((category, index) => (
                    <option key={category.id} value={category.id}>{String(index + 1).padStart(2, '0')} · {category.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-paper-line bg-[#FAF8F1] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-ink">{activeCategory.name}</h3>
                <span className="rounded-md border border-[#E5DFD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-cinema-accent tabular-nums">
                  {toolCount} {lang === 'en' ? 'matched tools' : 'tool cocok'}
                </span>
              </div>
              {activeCategory.description && <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-2">{activeCategory.description}</p>}
            </div>

            {toolCount === 0 ? (
              <p className="rounded-xl border border-dashed border-paper-line p-8 text-center text-sm text-ink-secondary">
                {lang === 'en' ? 'No active tools are mapped to this category yet.' : 'Belum ada tool aktif yang dipetakan ke kategori ini.'}
              </p>
            ) : (
              <div className="space-y-3">
                <div
                  className="overflow-hidden -mx-1.5"
                  style={{ touchAction: 'pan-y' }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishSwipe}
                  onPointerCancel={cancelSwipe}
                  onPointerLeave={cancelSwipe}
                  data-hero-carousel
                  data-active-category={activeCategory.id}
                  data-active-tool={orderedTools[activeOffset]?.id || ''}
                  aria-roledescription={lang === 'en' ? 'carousel' : 'karusel'}
                  aria-label={lang === 'en' ? 'Matched tools carousel' : 'Karusel tool yang cocok'}
                >
                  <div
                    className="flex will-change-transform transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                    style={{ transform: `translateX(-${activeOffset * (100 / visibleCount)}%)` }}
                  >
                    {slides.map((tool, index) => (
                      <div key={`${tool.id}-${index}`} className="min-w-0 shrink-0 px-1.5" style={{ flexBasis: `${100 / visibleCount}%` }}>
                        <button
                          type="button"
                          onClick={() => openToolFromCard(tool)}
                          aria-label={(lang === 'en' ? 'Open tool ' : 'Buka tool ') + tool.title}
                          aria-hidden={index >= toolCount ? true : undefined}
                          tabIndex={index >= toolCount ? -1 : 0}
                          data-slide-tool={tool.id}
                          className="group h-full w-full min-w-0 overflow-hidden rounded-xl border border-paper-line bg-white text-left transition-colors hover:border-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-paper-subtle">
                            <img
                              src={tool.previewUrl}
                              alt=""
                              width={320}
                              height={200}
                              loading="eager"
                              draggable={false}
                              onError={(event) => {
                                if (event.currentTarget.dataset.fallbackApplied === 'true') return;
                                event.currentTarget.dataset.fallbackApplied = 'true';
                                event.currentTarget.src = tool.fallbackUrl;
                              }}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="p-2.5 space-y-1">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-cinema-accent line-clamp-1">{tool.badge}</div>
                            <div className="font-display text-sm font-bold text-ink leading-snug line-clamp-2">{tool.title}</div>
                            <div className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-ink-secondary group-hover:text-cinema-accent">
                              {lang === 'en' ? 'Open tool' : 'Buka tool'} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </div>
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-paper-line bg-paper px-2 py-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((playing) => !playing)}
                    aria-label={pauseLabel}
                    aria-pressed={!isPlaying}
                    data-autoplay-toggle
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-paper-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink transition-colors hover:border-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isPlaying ? (lang === 'en' ? 'Pause' : 'Jeda') : (lang === 'en' ? 'Play' : 'Lanjut')}
                  </button>

                  <div className="flex min-w-0 flex-1 items-center justify-center gap-2" aria-live="off">
                    {toolCount <= 8 ? (
                      <div className="flex items-center gap-1.5" role="tablist" aria-label={lang === 'en' ? 'Tool position indicator' : 'Indikator posisi tool'}>
                        {orderedTools.map((tool, index) => (
                          <button
                            key={tool.id}
                            type="button"
                            role="tab"
                            aria-selected={activeOffset === index}
                            aria-label={(lang === 'en' ? `Show tool ${index + 1}: ` : `Tampilkan tool ${index + 1}: `) + tool.title}
                            onClick={() => goToOffset(index)}
                            className={'h-2 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50 ' + (activeOffset === index ? 'w-5 bg-cinema-accent' : 'w-2 bg-[#C9C1B3] hover:bg-ink-secondary')}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="h-1.5 w-full max-w-32 overflow-hidden rounded-full bg-[#DDD6C9]" aria-hidden="true">
                        <div className="h-full rounded-full bg-cinema-accent transition-[width] duration-500" style={{ width: `${((activeOffset + 1) / toolCount) * 100}%` }} />
                      </div>
                    )}
                    <span className="shrink-0 text-[10px] font-mono tabular-nums text-ink-secondary" aria-label={progressLabel}>
                      {activeOffset + 1}/{toolCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={goPrevious}
                      aria-label={lang === 'en' ? 'Previous tool' : 'Tool sebelumnya'}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-paper-line bg-white text-ink transition-colors hover:border-cinema-accent hover:text-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={lang === 'en' ? 'Next tool' : 'Tool berikutnya'}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-paper-line bg-white text-ink transition-colors hover:border-cinema-accent hover:text-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {visibilityStatus === 'ready' && activeCategory && (
        <div className="px-4 sm:px-5 py-3 bg-paper border-t border-paper-line flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-secondary">
          <span>
            {lang === 'en'
              ? `Showing ${Math.min(visibleCount, toolCount)} of ${toolCount} tools mapped to ${activeCategory.name}.`
              : `Menampilkan ${Math.min(visibleCount, toolCount)} dari ${toolCount} tool yang dipetakan ke ${activeCategory.name}.`}
          </span>
          <button
            type="button"
            onClick={() => {
              stopAutoplay();
              onShowAll(activeCategory.id);
            }}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 self-start sm:self-auto font-semibold text-ink hover:text-cinema-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50 rounded-md"
          >
            {lang === 'en' ? 'See all tools for this category' : 'Lihat semua tool kategori ini'} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
