import React from 'react';
import { ChartNoAxesColumn, Dumbbell, House, UserRound } from 'lucide-react';
import { t } from '../i18n';
import { navigate, RoutePath } from '../router';

const TABS: {
  path: RoutePath;
  labelKey: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { path: '/', labelKey: 'nav.home', Icon: House },
  { path: '/train', labelKey: 'nav.train', Icon: Dumbbell },
  { path: '/analytics', labelKey: 'nav.analytics', Icon: ChartNoAxesColumn },
  { path: '/profile', labelKey: 'nav.profile', Icon: UserRound },
];

export const TAB_PATHS = TABS.map((tab) => tab.path);

export const TabBar: React.FC<{ current: RoutePath }> = ({ current: route }) => {
  const current: RoutePath =
    route === '/discover' || route === '/music'
      ? '/'
      : route === '/routines' || route === '/build' || route === '/plan' || route === '/exercises'
        ? '/train'
        : route;
  return (
    <nav
      aria-label="Primary"
      className="tabbar fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2"
    >
      <div className="glass-bar grid grid-cols-4">
        {TABS.map(({ path, labelKey, Icon }) => {
          const active = current === path;
          return (
            <button
              key={path}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path)}
              className="relative z-10 flex min-h-11 flex-col items-center justify-center gap-1"
            >
              <Icon
                strokeWidth={active ? 2 : 1.65}
                className={`h-5 w-5 ${active ? 'text-accent' : 'text-muted'}`}
              />
              <span className={`text-xs leading-none font-semibold ${active ? 'text-accent' : 'text-muted'}`}>
                {t(labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
