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

/** Compact, edge-aligned navigation: solid surface, clear active state, no floating pill. */
export const TabBar: React.FC<{ current: RoutePath }> = ({ current }) => (
  <nav
    aria-label="Primary"
    className="nav-bar fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
  >
    <div className="grid grid-cols-3">
      {TABS.map(({ path, labelKey, Icon }) => {
        const active = current === path;
        return (
          <button
            key={path}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(path)}
            className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-3 pt-1 transition-colors ${
              active ? 'text-accent' : 'text-muted hover:text-ink'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 h-[2px] w-7 -translate-x-1/2 rounded-full bg-accent"
              />
            )}
            <Icon
              strokeWidth={active ? 2.2 : 1.75}
              className="h-5 w-5"
            />
            <span className="text-[11px] leading-none font-semibold">
              {t(labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
