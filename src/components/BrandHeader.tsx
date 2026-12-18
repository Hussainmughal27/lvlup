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

/** Top of Home: the ATROVA mark and name, with the streak and level at the right. */
export const BrandHeader: React.FC<{ right?: React.ReactNode }> = ({ right }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex min-w-0 items-center gap-2.5 text-ink">
      <AtrovaMark className="h-9 w-10 shrink-0" />
      <span className="font-display text-[30px] leading-none font-extrabold tracking-[0.14em]">{APP_CONFIG.name}</span>
    </div>
    <div className="flex items-center gap-4">{right}</div>
  </div>
);
