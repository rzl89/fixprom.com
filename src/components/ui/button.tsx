import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'emerald'
    | 'ghost'
    | 'danger'
    | 'ink'
    | 'editorial-secondary'
    | 'editorial-ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  disabled,
  ...props
}) => {
  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center font-medium rounded-xl select-none cursor-pointer whitespace-nowrap',
        'transition-[transform,background-color,border-color,color,opacity] duration-150 ease-[var(--ease-out)]',
        'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none',
        // Sizes
        size === 'sm' && 'px-3 py-1.5 text-xs gap-1.5',
        size === 'md' && 'px-4 py-2 text-sm gap-2',
        size === 'lg' && 'px-5 py-2.5 text-sm gap-2',
        // Matte Cinema Darkroom Variants
        variant === 'primary' &&
          'bg-[#e59a23] hover:bg-[#f0a832] text-[#111110] font-semibold border border-[#f3b34c]/40',
        variant === 'secondary' &&
          'bg-[#18181c] hover:bg-[#222228] text-zinc-100 border border-white/10 hover:border-white/20',
        variant === 'emerald' &&
          'bg-[#10b981] hover:bg-[#34d399] text-[#052e16] font-semibold',
        variant === 'ghost' &&
          'bg-transparent hover:bg-white/[0.06] text-zinc-300 hover:text-white',
        variant === 'danger' &&
          'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25',
        // Editorial Light Paper Variants
        variant === 'ink' &&
          'bg-[#141413] hover:bg-[#292826] text-[#f6f4ee] font-semibold',
        variant === 'editorial-secondary' &&
          'bg-white hover:bg-[#ece8de] text-[#141413] font-medium border border-[#d6cfc2]',
        variant === 'editorial-ghost' &&
          'bg-transparent hover:bg-[#ece8de]/80 text-[#57534e] hover:text-[#141413]',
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
