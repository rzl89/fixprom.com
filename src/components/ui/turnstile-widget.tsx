import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { TURNSTILE_SITE_KEY } from '@/lib/turnstile';

export interface TurnstileWidgetRef {
  reset: () => void;
}

interface TurnstileWidgetProps {
  siteKey?: string;
  action?: string;
  onVerify: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
  className?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'flexible' | 'compact';
          callback?: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
    onTurnstileLoaded?: () => void;
  }
}

let scriptLoadingPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptLoadingPromise) return scriptLoadingPromise;

  scriptLoadingPromise = new Promise<void>((resolve, reject) => {
    // Check if script element already exists
    const existing = document.querySelector('script[src*="turnstile/v0/api.js"]');
    if (existing) {
      if (window.turnstile) {
        resolve();
      } else {
        const check = setInterval(() => {
          if (window.turnstile) {
            clearInterval(check);
            resolve();
          }
        }, 50);
        setTimeout(() => {
          clearInterval(check);
          resolve();
        }, 5000);
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = (err) => reject(err);
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

export const TurnstileWidget = forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>(
  (
    {
      siteKey = TURNSTILE_SITE_KEY,
      action = 'submit',
      onVerify,
      onError,
      onExpire,
      className = '',
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (window.turnstile && widgetIdRef.current) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch {
            // ignore
          }
        }
      },
    }));

    useEffect(() => {
      let isMounted = true;

      loadTurnstileScript()
        .then(() => {
          if (!isMounted || !containerRef.current || !window.turnstile) return;

          // Clean up previous widget if exists
          if (widgetIdRef.current) {
            try {
              window.turnstile.remove(widgetIdRef.current);
            } catch {
              // ignore
            }
          }

          containerRef.current.innerHTML = '';

          try {
            const id = window.turnstile.render(containerRef.current, {
              sitekey: siteKey,
              action,
              theme: 'dark',
              size: 'flexible',
              callback: (token: string) => {
                if (isMounted) onVerify(token);
              },
              'error-callback': () => {
                if (isMounted && onError) onError();
              },
              'expired-callback': () => {
                if (isMounted && onExpire) onExpire();
              },
            });
            widgetIdRef.current = id;
          } catch (renderErr) {
            console.warn('Failed to render Cloudflare Turnstile widget:', renderErr);
          }
        })
        .catch((err) => {
          console.warn('Could not load Cloudflare Turnstile script:', err);
        });

      return () => {
        isMounted = false;
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
        }
      };
    }, [siteKey, action, onVerify, onError, onExpire]);

    return (
      <div className={`my-2 flex justify-center overflow-hidden rounded-xl ${className}`}>
        <div ref={containerRef} className="min-h-[65px] min-w-[300px]" />
      </div>
    );
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';
