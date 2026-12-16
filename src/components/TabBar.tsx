import React from 'react';
import { ChartNoAxesCombined, Dumbbell, House, UserRound } from 'lucide-react';
import { t } from '../i18n';
import { navigate, RoutePath } from '../router';

const TABS: {
  path: RoutePath;
  labelKey: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { path: '/', labelKey: 'nav.home', Icon: House },
  { path: '/train', labelKey: 'nav.train', Icon: Dumbbell },
  { path: '/analytics', labelKey: 'nav.analytics', Icon: ChartNoAxesCombined },
  { path: '/profile', labelKey: 'nav.profile', Icon: UserRound },
];

export const TAB_PATHS = TABS.map((tab) => tab.path);

/**
 * Bottom bar. Matte: flat and opaque with a lime active tab. Liquid: a floating pill
 * with a glass lens that slides to the active tab. Styles live in index.css.
 */
export const TabBar: React.FC<{ current: RoutePath }> = ({ current: route }) => {
  const current: RoutePath =
    route === '/discover' || route === '/music'
      ? '/'
      : route === '/routines' || route === '/build' || route === '/plan' || route === '/exercises'
        ? '/train'
        : route;
  const index = Math.max(0, TAB_PATHS.indexOf(current));
  return (
    <nav
      aria-label="Primary"
      className="tabbar fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="glass-bar grid grid-cols-4">
        <span aria-hidden="true" className="tab-pill" style={{ transform: `translateX(${index * 100}%)` }} />
        {TABS.map(({ path, labelKey, Icon }) => {
          const active = current === path;
          return (
            <button
              key={path}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path)}
              className="relative z-10 flex min-h-[60px] flex-col items-center justify-center gap-1"
            >
              <span
                aria-hidden="true"
                className={`tab-ind absolute top-0 h-0.5 w-8 rounded-full bg-accent ${active ? 'opacity-100' : 'opacity-0'}`}
              />
              <Icon
                strokeWidth={active ? 2.25 : 1.75}
                className={`h-[22px] w-[22px] transition-colors duration-200 ${active ? 'tab-active-icon text-accent' : 'text-muted'}`}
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
};
