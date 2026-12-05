import React from 'react';
import clsx from 'clsx';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'amber' | 'emerald' | 'blue' | 'purple' | 'zinc' | 'red' | 'editorial';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'zinc',
  size = 'sm',
  className,
  ...props
}) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-md border tabular-nums',
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-xs',
        variant === 'amber' && 'bg-[#e59a23]/12 text-[#f6c467] border-[#e59a23]/30',
        variant === 'emerald' && 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
        variant === 'blue' && 'bg-sky-500/12 text-sky-300 border-sky-500/30',
        variant === 'purple' && 'bg-purple-500/12 text-purple-300 border-purple-500/30',
        variant === 'zinc' && 'bg-[#1c1c21] text-zinc-300 border-white/10',
        variant === 'red' && 'bg-red-500/12 text-red-300 border-red-500/30',
        variant === 'editorial' && 'bg-[#ece8de] text-[#141413] border-[#d6cfc2]',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
