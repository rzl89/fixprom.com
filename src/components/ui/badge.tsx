import React from 'react';
import clsx from 'clsx';
import { useSurface, type UiSurface } from './surface-context';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'amber' | 'emerald' | 'blue' | 'purple' | 'zinc' | 'red' | 'editorial';
  size?: 'sm' | 'md';
  surface?: UiSurface;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'zinc',
  size = 'sm',
  surface,
  className,
  ...props
}) => {
  const isLight = useSurface(surface) === 'light';

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-md border tabular-nums',
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-xs',
        isLight ? [
          variant === 'amber' && 'bg-cinema-accent/10 text-cinema-accent border-cinema-accent/25 font-semibold',
          variant === 'emerald' && 'bg-emerald-50 text-emerald-800 border-emerald-200',
          variant === 'blue' && 'bg-paper-subtle text-ink-secondary border-paper-line',
          variant === 'purple' && 'bg-paper-subtle text-ink border-paper-line',
          variant === 'zinc' && 'bg-paper-subtle text-ink-secondary border-paper-line',
          variant === 'red' && 'bg-red-50 text-red-700 border-red-200',
          variant === 'editorial' && 'bg-paper-subtle text-ink border-paper-line',
        ] : [
          variant === 'amber' && 'bg-[#e59a23]/12 text-[#f0a832] border-[#e59a23]/28',
          variant === 'emerald' && 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
          variant === 'blue' && 'bg-zinc-800 text-zinc-200 border-white/10',
          variant === 'purple' && 'bg-zinc-800 text-zinc-200 border-white/10',
          variant === 'zinc' && 'bg-white/5 text-zinc-300 border-white/10',
          variant === 'red' && 'bg-red-500/12 text-red-400 border-red-500/25',
          variant === 'editorial' && 'bg-paper-subtle text-ink border-paper-line',
        ],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
