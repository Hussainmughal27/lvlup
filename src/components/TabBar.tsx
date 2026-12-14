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

/** Flat bottom bar: opaque, full width, one lime tab. Colours come from theme tokens. */
export const TabBar: React.FC<{ current: RoutePath }> = ({ current }) => (
  <nav
    aria-label="Primary"
    className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]"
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
            className="relative flex min-h-[60px] flex-col items-center justify-center gap-1 active:bg-surface"
          >
            <span
              aria-hidden="true"
              className={`absolute top-0 h-0.5 w-8 rounded-full bg-accent transition-opacity duration-200 ${active ? 'opacity-100' : 'opacity-0'}`}
            />
            <Icon
              strokeWidth={active ? 2.25 : 1.75}
              className={`h-[22px] w-[22px] transition-colors duration-200 ${active ? 'text-accent' : 'text-muted'}`}
            />
            <span className={`text-[11px] leading-none font-semibold transition-colors duration-200 ${active ? 'text-accent' : 'text-muted'}`}>
              {t(labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
