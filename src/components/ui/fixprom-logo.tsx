import React from 'react';
import clsx from 'clsx';

export interface FixpromLogoProps {
  /**
   * - `badge`: Rounded Carbon Ink (#141413) app-icon badge with Paper (#F6F4EE) stem/viewfinder & Studio Amber (#E59A23) storyboard blocks.
   * - `editorial`: Primary transparent monogram for Paper surfaces — Carbon Ink (#141413) stem/top-frame/viewfinder & Terracotta (#B85D14) lower frame.
   */
  variant?: 'badge' | 'editorial';
  className?: string;
  title?: string;
}

export const FixpromLogo: React.FC<FixpromLogoProps> = ({
  variant = 'badge',
  className = 'w-8 h-8',
  title = 'Fixprom',
}) => {
  if (variant === 'editorial') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 360 360"
        fill="none"
        role="img"
        aria-label={title}
        className={clsx('shrink-0 select-none', className)}
      >
        <title>{title}</title>
        {/* Vertical Stem */}
        <rect x="48" y="20" width="76" height="320" rx="12" fill="#141413" />
        {/* Top Storyboard Frame */}
        <rect x="142" y="20" width="170" height="92" rx="12" fill="#141413" />
        {/* Director's Viewfinder Corner Bracket */}
        <path
          d="M142 132H196C198.209 132 200 133.791 200 136V146C200 148.209 198.209 150 196 150H160V186C160 188.209 158.209 190 156 190H146C143.791 190 142 188.209 142 186V132Z"
          fill="#141413"
        />
        {/* Lower Storyboard Frame (Terracotta Accent) */}
        <rect x="142" y="208" width="170" height="92" rx="12" fill="#B85D14" />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      role="img"
      aria-label={title}
      className={clsx('shrink-0 select-none rounded-lg', className)}
    >
      <title>{title}</title>
      <rect width="512" height="512" rx="108" fill="#141413" />
      {/* Vertical Stem */}
      <rect x="124" y="86" width="82" height="340" rx="12" fill="#F6F4EE" />
      {/* Top Storyboard Frame */}
      <rect x="224" y="86" width="164" height="96" rx="12" fill="#E59A23" />
      {/* Director's Viewfinder Corner Bracket */}
      <path
        d="M224 202H276C278.209 202 280 203.791 280 206V216C280 218.209 278.209 220 276 220H242V254C242 256.209 240.209 258 238 258H228C225.791 258 224 256.209 224 254V202Z"
        fill="#F6F4EE"
      />
      {/* Lower Storyboard Frame */}
      <rect x="224" y="276" width="164" height="96" rx="12" fill="#E59A23" />
    </svg>
  );
};
