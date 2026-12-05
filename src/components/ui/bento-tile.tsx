import React from 'react';
import clsx from 'clsx';
import { useSurface, type UiSurface } from './surface-context';

interface BentoTileProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glow?: 'none' | 'amber' | 'emerald';
  interactive?: boolean;
  surface?: UiSurface;
}

/**
 * Single-elevation Editorial Studio Sheet surface (Impeccable craft-floor compliant:
 * declares elevation once via crisp 1px hairline border on Paper, zero neon halo shadows).
 */
export const BentoTile: React.FC<BentoTileProps> = ({
  children,
  className,
  glow = 'none',
  interactive = false,
  surface,
  ...props
}) => {
  const isLight = useSurface(surface) === 'light';
  const hasCustomBg = /\bbg-/.test(className || '');
  const hasCustomText = /\btext-/.test(className || '');

  return (
    <div
      className={clsx(
        'relative rounded-xl border',
        'transition-[transform,border-color,background-color] duration-150 ease-out',
        isLight ? [
          !hasCustomBg && (glow === 'amber' ? 'bg-[#fbf7f2]' : glow === 'emerald' ? 'bg-emerald-50/50' : 'bg-white'),
          !hasCustomText && 'text-ink',
          glow === 'amber'
            ? 'border-cinema-accent/35'
            : glow === 'emerald'
            ? 'border-emerald-600/30'
            : 'border-paper-line',
          interactive && 'hover:border-ink/35 hover:bg-[#fdfcfa] active:scale-[0.99] cursor-pointer',
        ] : [
          !hasCustomBg && 'bg-card',
          !hasCustomText && 'text-zinc-100',
          glow === 'amber'
            ? 'border-[#e59a23]/30'
            : glow === 'emerald'
            ? 'border-emerald-500/30'
            : 'border-white/8',
          interactive && 'hover:border-white/18 hover:bg-card-alt active:scale-[0.99] cursor-pointer',
        ],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
