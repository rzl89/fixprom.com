import React from 'react';
import clsx from 'clsx';

interface BentoTileProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glow?: 'none' | 'amber' | 'emerald';
  interactive?: boolean;
}

/**
 * Single-elevation studio surface (Impeccable craft-floor compliant:
 * declares elevation once via crisp 1px border, zero neon halo shadows).
 */
export const BentoTile: React.FC<BentoTileProps> = ({
  children,
  className,
  glow = 'none',
  interactive = false,
  ...props
}) => {
  return (
    <div
      className={clsx(
        'relative rounded-xl bg-[#131316] border border-white/[0.08]',
        'transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)]',
        glow === 'amber' && 'border-[#e59a23]/35 bg-[#161412]',
        glow === 'emerald' && 'border-emerald-500/35 bg-[#111615]',
        interactive && 'hover:border-[#e59a23]/50 hover:bg-[#17171b] active:scale-[0.99] cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
