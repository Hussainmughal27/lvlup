import React from 'react';
import { Compass, Music2 } from 'lucide-react';
import { AtrovaMark } from './ui/Icons';
import { APP_CONFIG } from '../config/app';
import { navigate, RoutePath } from '../router';

export type SoonTab = 'discover' | 'music';

const SOON: { id: SoonTab; label: string; path: RoutePath; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'discover', label: 'Discover', path: '/discover', Icon: Compass },
  { id: 'music', label: 'Music', path: '/music', Icon: Music2 },
];

/** Small dim Discover / Music tabs. The open one gets a thin line under it; tapping it again goes home. */
export const SoonTabs: React.FC<{ active?: SoonTab | null }> = ({ active = null }) => (
  <nav aria-label="More" className="flex items-center gap-5">
    {SOON.map(({ id, label, path, Icon }) => {
      const on = active === id;
      return (
        <button
          key={id}
          type="button"
          aria-current={on ? 'page' : undefined}
          onClick={() => navigate(on ? '/' : path)}
          className={`relative flex min-h-10 items-center gap-1.5 font-display text-[15px] font-semibold tracking-[0.14em] uppercase transition-colors ${
            on ? 'text-ink' : 'text-muted'
          }`}
        >
          <Icon className="h-4 w-4" />
          {label}
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 bottom-0 h-px origin-left bg-ink transition-transform duration-300 ${
              on ? 'scale-x-100' : 'scale-x-0'
            }`}
          />
        </button>
      );
    })}
  </nav>
);

/** Top of Home: Discover and Music with the streak and level at the right, then the big ATROVA mark. */
export const BrandHeader: React.FC<{ right?: React.ReactNode }> = ({ right }) => (
  <div>
    <div className="flex items-center justify-between gap-3">
      <SoonTabs />
      <div className="flex items-center gap-4">{right}</div>
    </div>
    <div className="mt-1 flex items-center gap-3 text-ink">
      <AtrovaMark className="h-11 w-12" />
      <span className="font-display text-[40px] leading-none font-extrabold tracking-[0.14em]">{APP_CONFIG.name}</span>
    </div>
  </div>
);
