import React from 'react';
import { AtrovaMark } from './ui/Icons';
import { APP_CONFIG } from '../config/app';

/** Top of Home: the ATROVA mark and name, with the streak and level at the right. */
export const BrandHeader: React.FC<{ right?: React.ReactNode }> = ({ right }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex min-w-0 items-center gap-1.5 text-ink">
      <AtrovaMark className="h-6 w-6 shrink-0 text-accent" />
      <span className="font-display text-[22px] leading-none font-extrabold tracking-[0.05em]">{APP_CONFIG.name}</span>
    </div>
    <div className="flex items-center gap-3">{right}</div>
  </div>
);
