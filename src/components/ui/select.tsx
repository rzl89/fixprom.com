import React from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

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
  surface?: 'dark' | 'light';
}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  options,
  icon,
  surface = 'dark',
  className,
  id,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const isLight = surface === 'light';

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className={clsx(
            'block text-xs font-semibold',
            isLight ? 'text-[#292524]' : 'text-zinc-200'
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
              isLight ? 'text-[#78716c]' : 'text-zinc-400'
            )}
          >
            {icon}
          </div>
        )}
        <select
          id={selectId}
          className={clsx(
            'w-full appearance-none rounded-xl border text-base sm:text-sm cursor-pointer',
            'transition-[border-color,background-color] duration-150 ease-[var(--ease-out)]',
            'focus:outline-none',
            isLight
              ? 'bg-white text-[#141413] border-[#d6cfc2] hover:border-[#a8a29e] focus:border-[#141413]'
              : 'bg-[#09090b] text-zinc-100 border-white/10 hover:border-white/20 focus:border-[#e59a23]',
            icon ? 'pl-10 pr-10 py-2.5' : 'pl-3.5 pr-10 py-2.5',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className={isLight ? 'bg-white text-[#141413] py-1' : 'bg-[#131316] text-zinc-100 py-1'}
            >
              {opt.label}
            </option>
          ))}
        </select>
        <div
          className={clsx(
            'absolute right-3.5 pointer-events-none',
            isLight ? 'text-[#57534e]' : 'text-zinc-400'
          )}
        >
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>
      {helperText && (
        <p className={clsx('text-xs', isLight ? 'text-[#57534e]' : 'text-zinc-400')}>
          {helperText}
        </p>
      )}
    </div>
  );
};
