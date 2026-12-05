import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  surface?: 'dark' | 'light';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'lg',
  surface = 'dark',
}) => {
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

  const isLight = surface === 'light';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={clsx(
          'w-full rounded-2xl border overflow-hidden animate-[var(--animate-modal-in)] origin-center',
          isLight
            ? 'bg-[#f6f4ee] text-[#141413] border-[#d6cfc2] shadow-[0_24px_60px_-15px_rgba(20,20,19,0.28)]'
            : 'bg-[#131316] text-zinc-100 border-white/12 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]',
          maxWidth === 'sm' && 'max-w-sm',
          maxWidth === 'md' && 'max-w-md',
          maxWidth === 'lg' && 'max-w-lg',
          maxWidth === 'xl' && 'max-w-xl',
          maxWidth === '2xl' && 'max-w-2xl'
        )}
      >
        <div
          className={clsx(
            'flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b',
            isLight ? 'border-[#ddd6c9] bg-white' : 'border-white/[0.08] bg-[#18181c]'
          )}
        >
          <div className="min-w-0">
            <h3
              className={clsx(
                'text-sm sm:text-base font-bold truncate font-display',
                isLight ? 'text-[#141413]' : 'text-zinc-100'
              )}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={clsx(
                  'text-xs mt-0.5 line-clamp-2',
                  isLight ? 'text-[#57534e]' : 'text-zinc-400'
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
                ? 'text-[#57534e] hover:text-[#141413] hover:bg-[#ece8de]'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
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
