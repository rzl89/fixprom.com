import React from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import { useSurface, type UiSurface } from './surface-context';

interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  options: SelectOption[];
  icon?: React.ReactNode;
  surface?: UiSurface;
}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  options,
  icon,
  surface,
  className,
  id,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const isLight = useSurface(surface) === 'light';

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className={clsx(
            'block text-xs font-semibold',
            isLight ? 'text-ink' : 'text-zinc-200'
          )}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div
            className={clsx(
              'absolute left-3.5 pointer-events-none',
              isLight ? 'text-ink-muted' : 'text-zinc-400'
            )}
          >
            {icon}
          </div>
        )}
        <select
          id={selectId}
          className={clsx(
            'w-full appearance-none rounded-xl border text-base sm:text-sm cursor-pointer',
            'transition-[border-color,background-color] duration-150 ease-out',
            'focus:outline-none',
            isLight
              ? 'bg-white text-ink border-paper-line hover:border-[#b8b0a2] focus:border-ink'
              : 'bg-field text-zinc-100 border-white/10 hover:border-white/20 focus:border-[#e59a23]',
            icon ? 'pl-10 pr-10 py-2.5' : 'pl-3.5 pr-10 py-2.5',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className={isLight ? 'bg-white text-ink py-1' : 'bg-card text-zinc-100 py-1'}
            >
              {opt.label}
            </option>
          ))}
        </select>
        <div
          className={clsx(
            'absolute right-3.5 pointer-events-none',
            isLight ? 'text-ink-secondary' : 'text-zinc-400'
          )}
        >
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>
      {helperText && (
        <p className={clsx('text-xs', isLight ? 'text-ink-secondary' : 'text-zinc-400')}>
          {helperText}
        </p>
      )}
    </div>
  );
};
