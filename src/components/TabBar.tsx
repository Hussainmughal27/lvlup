import React from 'react';
import { Dumbbell, House, UserRound } from 'lucide-react';
import { t } from '../i18n';
import { navigate, RoutePath } from '../router';

const TABS: {
  path: RoutePath;
  labelKey: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { path: '/', labelKey: 'nav.home', Icon: House },
  { path: '/train', labelKey: 'nav.train', Icon: Dumbbell },
  { path: '/profile', labelKey: 'nav.profile', Icon: UserRound },
];

export const TAB_PATHS = TABS.map((tab) => tab.path);

/**
 * Floating glass bar. A highlight pill slides under the active tab, and
 * every colour comes from the theme tokens, so it follows light/dark and the accent.
 */
export const TabBar: React.FC<{ current: RoutePath }> = ({ current }) => {
  const index = Math.max(0, TAB_PATHS.indexOf(current));
  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 px-4 pb-[calc(env(safe-area-inset-bottom)+10px)]"
    >
      <div className="glass-bar pointer-events-auto relative grid grid-cols-3 rounded-[20px] p-1.5">
        {/* sliding highlight */}
        <span
          aria-hidden="true"
          className="tab-pill absolute top-1.5 bottom-1.5 left-1.5 rounded-[14px]"
          style={{
            width: 'calc((100% - 12px) / 3)',
            transform: `translateX(${index * 100}%)`,
          }}
        />
        {TABS.map(({ path, labelKey, Icon }) => {
          const active = current === path;
          return (
            <button
              key={path}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path)}
              className="relative z-10 flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-[14px]"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 h-[3px] w-6 rounded-full bg-accent transition-opacity duration-300 ${
                  active ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <Icon
                strokeWidth={active ? 2.25 : 1.75}
                className={`h-6 w-6 transition-colors duration-300 ease-out ${active ? 'text-accent' : 'text-muted'}`}
              />
              <span
                className={`text-[12px] leading-none font-bold transition-colors duration-300 ${
                  active ? 'text-accent' : 'text-muted'
                }`}
              >
                {t(labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
