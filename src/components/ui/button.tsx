import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';
import { useSurface, type UiSurface } from './surface-context';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'emerald'
    | 'ghost'
    | 'danger'
    | 'ink'
    | 'terracotta'
    | 'editorial-secondary'
    | 'editorial-ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  surface?: UiSurface;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  surface,
  className,
  disabled,
  ...props
}) => {
  const isLight = useSurface(surface) === 'light';

  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center max-w-full font-medium rounded-xl select-none cursor-pointer',
        !className?.includes('whitespace-') && 'whitespace-nowrap',
        'transition-[transform,background-color,border-color,color,opacity] duration-150 ease-out',
        'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none',
        // Sizes
        size === 'sm' && 'px-3 py-1.5 text-xs gap-1.5',
        size === 'md' && 'px-4 py-2 text-sm gap-2',
        size === 'lg' && 'px-5 py-2.5 text-sm gap-2',
        // Unified Warm Editorial Variants (with dark context support for Admin Panel)
        variant === 'ink' &&
          'bg-ink hover:bg-[#292826] text-paper font-semibold border border-ink',
        variant === 'terracotta' &&
          'bg-cinema-accent hover:bg-[#9e4e0f] text-white font-semibold border border-cinema-accent',
        variant === 'primary' &&
          (isLight
            ? 'bg-ink hover:bg-[#292826] text-paper font-semibold border border-ink'
            : 'bg-[#e59a23] hover:bg-[#f0a832] text-obsidian font-semibold border border-[#e59a23]'),
        (variant === 'secondary' || variant === 'editorial-secondary') &&
          (isLight || variant === 'editorial-secondary'
            ? 'bg-white hover:bg-paper-subtle text-ink font-medium border border-paper-line hover:border-[#cfc7b8]'
            : 'bg-card-alt hover:bg-[#1e1e23] text-zinc-100 border border-white/10 hover:border-white/18'),
        variant === 'emerald' &&
          (isLight
            ? 'bg-emerald-700 hover:bg-emerald-800 text-white font-semibold border border-emerald-700'
            : 'bg-emerald-600 hover:bg-emerald-500 text-white font-semibold border border-emerald-500/40'),
        (variant === 'ghost' || variant === 'editorial-ghost') &&
          (isLight || variant === 'editorial-ghost'
            ? 'bg-transparent hover:bg-paper-subtle text-ink-secondary hover:text-ink'
            : 'bg-transparent hover:bg-white/6 text-zinc-300 hover:text-white'),
        variant === 'danger' &&
          (isLight
            ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
            : 'bg-red-500/10 text-red-400 border border-red-500/25 hover:bg-red-500/20'),
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        icon && <span className="shrink-0">{icon}</span>
      )}
      <span>{children}</span>
    </button>
  );
};
