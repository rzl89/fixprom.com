import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useSurface, type UiSurface } from './surface-context';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  surface?: UiSurface;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'lg',
  surface,
}) => {
  const resolvedSurface = useSurface(surface);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const isLight = resolvedSurface === 'light';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-ink/45 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={clsx(
          'w-full rounded-2xl border overflow-hidden animate-modal-in origin-center',
          isLight
            ? 'bg-paper text-ink border-paper-line shadow-[0_24px_60px_-15px_rgba(20,20,19,0.24)]'
            : 'bg-card text-zinc-100 border-white/12 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]',
          maxWidth === 'sm' && 'max-w-sm',
          maxWidth === 'md' && 'max-w-md',
          maxWidth === 'lg' && 'max-w-lg',
          maxWidth === 'xl' && 'max-w-xl',
          maxWidth === '2xl' && 'max-w-2xl',
          maxWidth === '3xl' && 'max-w-3xl',
          maxWidth === '4xl' && 'max-w-4xl'
        )}
      >
        <div
          className={clsx(
            'flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b',
            isLight ? 'border-paper-line bg-white' : 'border-white/8 bg-card-alt'
          )}
        >
          <div className="min-w-0">
            <h3
              className={clsx(
                'text-sm sm:text-base font-bold leading-snug break-words font-display',
                isLight ? 'text-ink' : 'text-zinc-100'
              )}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={clsx(
                  'text-xs mt-1 leading-relaxed break-words',
                  isLight ? 'text-ink-secondary' : 'text-zinc-400'
                )}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={clsx(
              'p-2 -mr-1 rounded-lg transition-colors duration-150 active:scale-[0.95] shrink-0 cursor-pointer',
              isLight
                ? 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/6'
            )}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 max-h-[82vh] sm:max-h-[85vh] overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
};
