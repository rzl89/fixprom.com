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
        'flex items-center gap-1 p-1 bg-[#09090b] border border-white/[0.08] rounded-xl overflow-x-auto scrollbar-none max-w-full',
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
              'transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98]',
              isActive
                ? 'bg-[#18181c] text-white border border-white/15 font-semibold'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent'
            )}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'px-1.5 py-0.5 rounded text-xs font-semibold tabular-nums',
                  isActive
                    ? 'bg-[#e59a23] text-[#111110]'
                    : 'bg-zinc-800/90 text-zinc-300'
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
