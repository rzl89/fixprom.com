import React from 'react';
import clsx from 'clsx';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
}) => {
  return (
    <div
      className={clsx(
        'flex items-center gap-1 p-1 bg-paper-subtle border border-paper-line rounded-xl overflow-x-auto scrollbar-none max-w-full',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={clsx(
              'flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer shrink-0',
              'transition-[transform,background-color,color,border-color] duration-150 ease-out active:scale-[0.98]',
              isActive
                ? 'bg-white text-ink border border-paper-line font-semibold shadow-2xs'
                : 'text-ink-secondary hover:text-ink hover:bg-white/60 border border-transparent'
            )}
          >
            {tab.icon && <span className={clsx('shrink-0', isActive ? 'text-cinema-accent' : 'text-ink-muted')}>{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'px-1.5 py-0.5 rounded text-xs font-mono font-semibold tabular-nums',
                  isActive
                    ? 'bg-ink text-paper'
                    : 'bg-white/80 text-ink-secondary border border-paper-line'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
