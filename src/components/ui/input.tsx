import React from 'react';
import clsx from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  icon?: React.ReactNode;
  rightAction?: React.ReactNode;
  surface?: 'dark' | 'light';
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  icon,
  rightAction,
  surface = 'dark',
  className,
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const isLight = surface === 'light';

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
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
        <input
          id={inputId}
          className={clsx(
            // 16px on mobile prevents iOS Safari forced viewport zoom on focus
            'w-full rounded-xl border text-base sm:text-sm',
            'transition-[border-color,background-color] duration-150 ease-[var(--ease-out)]',
            'focus:outline-none',
            isLight
              ? 'bg-white text-[#141413] placeholder:text-[#a8a29e] focus:border-[#141413]'
              : 'bg-[#09090b] text-zinc-100 placeholder:text-zinc-500 focus:border-[#e59a23]',
            icon ? 'pl-10' : 'pl-3.5',
            rightAction ? 'pr-10' : 'pr-3.5',
            'py-2.5',
            error
              ? 'border-red-500/70 focus:border-red-500'
              : isLight
              ? 'border-[#d6cfc2] hover:border-[#a8a29e]'
              : 'border-white/10 hover:border-white/20',
            className
          )}
          {...props}
        />
        {rightAction && (
          <div className="absolute right-3.5 flex items-center">
            {rightAction}
          </div>
        )}
      </div>
      {error ? (
        <p className={clsx('text-xs font-medium', isLight ? 'text-red-600' : 'text-red-400')}>
          {error}
        </p>
      ) : helperText ? (
        <p className={clsx('text-xs', isLight ? 'text-[#57534e]' : 'text-zinc-400')}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  surface?: 'dark' | 'light';
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  surface = 'dark',
  className,
  id,
  rows = 3,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const isLight = surface === 'light';

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className={clsx(
            'block text-xs font-semibold',
            isLight ? 'text-[#292524]' : 'text-zinc-200'
          )}
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={clsx(
          'w-full rounded-xl border p-3.5 text-base sm:text-sm leading-relaxed',
          'transition-[border-color,background-color] duration-150 ease-[var(--ease-out)]',
          'focus:outline-none',
          isLight
            ? 'bg-white text-[#141413] placeholder:text-[#a8a29e] focus:border-[#141413]'
            : 'bg-[#09090b] text-zinc-100 placeholder:text-zinc-500 focus:border-[#e59a23]',
          error
            ? 'border-red-500/70 focus:border-red-500'
            : isLight
            ? 'border-[#d6cfc2] hover:border-[#a8a29e]'
            : 'border-white/10 hover:border-white/20',
          className
        )}
        {...props}
      />
      {error ? (
        <p className={clsx('text-xs font-medium', isLight ? 'text-red-600' : 'text-red-400')}>
          {error}
        </p>
      ) : helperText ? (
        <p className={clsx('text-xs', isLight ? 'text-[#57534e]' : 'text-zinc-400')}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
};
