import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  getQuarksMotionPreset,
  shouldEnableQuarksWebGL,
  type QuarksMotionVariant,
} from '@/lib/quarks-motion-presets';
import type { QuarksMotionSceneHandle } from './QuarksMotionScene';

const LazyQuarksMotionScene = React.lazy(() => import('./QuarksMotionScene'));

interface QuarksMotionCanvasProps {
  variant: QuarksMotionVariant;
  interactive?: boolean;
  showControls?: boolean;
  className?: string;
}

function QuarksStaticFallback({ variant }: { variant: QuarksMotionVariant }) {
  const isLight = variant === 'editorial_hero';
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-hidden"
    >
      <div
        className={
          isLight
            ? 'absolute -top-24 right-[-6%] w-[420px] h-[420px] rounded-full opacity-20 blur-3xl'
            : 'absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full opacity-35 blur-2xl'
        }
        style={{
          background:
            'radial-gradient(circle, rgba(245,158,11,0.55) 0%, rgba(217,119,6,0.18) 55%, transparent 75%)',
        }}
      />
      <div
        className={
          isLight
            ? 'absolute bottom-[-90px] left-[8%] w-[340px] h-[340px] rounded-full opacity-15 blur-3xl'
            : 'absolute top-1/2 right-1/4 -translate-y-1/2 w-40 h-40 rounded-full opacity-30 blur-2xl'
        }
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.55) 0%, rgba(5,150,105,0.18) 55%, transparent 75%)',
        }}
      />
    </div>
  );
}

export function QuarksMotionCanvas({
  variant,
  interactive = false,
  showControls = false,
  className = '',
}: QuarksMotionCanvasProps) {
  const preset = getQuarksMotionPreset(variant);
  const sceneRef = useRef<QuarksMotionSceneHandle | null>(null);
  const [canRunWebGL, setCanRunWebGL] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    setCanRunWebGL(shouldEnableQuarksWebGL());
  }, []);

  if (variant === 'editorial_hero') {
    return (
      <div
        className={`relative overflow-hidden ${className}`}
        aria-hidden="true"
      >
        <QuarksStaticFallback variant={variant} />
        {canRunWebGL && !webglFailed && (
          <Suspense fallback={null}>
            <div className="absolute inset-0">
              <LazyQuarksMotionScene
                ref={sceneRef}
                variant={variant}
                interactive={false}
                onWebGLError={() => setWebglFailed(true)}
              />
            </div>
          </Suspense>
        )}
      </div>
    );
  }

  // Style #21 Interactive Preview Card
  return (
    <div
      className={`relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-inner ${className}`}
      data-testid="quarks-style21-preview"
    >
      <QuarksStaticFallback variant={variant} />

      <div className="relative h-36 sm:h-40 w-full">
        {canRunWebGL && !webglFailed ? (
          <Suspense fallback={null}>
            <LazyQuarksMotionScene
              ref={sceneRef}
              variant={variant}
              interactive={interactive}
              onWebGLError={() => setWebglFailed(true)}
            />
          </Suspense>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
            <span className="text-[11px] font-mono text-amber-200/80">
              Mode hemat-gerak aktif — pratinjau gradien Amber & Zamrud
            </span>
          </div>
        )}

        {/* Overlay HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-3 py-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {preset.badge} · Amber-Zamrud
          </span>
          {showControls && canRunWebGL && !webglFailed && (
            <button
              type="button"
              onClick={() => sceneRef.current?.triggerBurst()}
              className="pointer-events-auto rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 px-2 py-0.5 text-[10px] font-medium text-amber-200 transition-colors cursor-pointer"
            >
              Trigger Burst VFX
            </button>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent px-3 py-2 flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-300 leading-tight truncate">
            {preset.subtitle}
          </p>
          {interactive && (
            <span className="shrink-0 text-[10px] font-mono text-emerald-300/90">
              Klik area = Burst
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default QuarksMotionCanvas;
