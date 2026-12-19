import React from 'react';
import { AtrovaMark } from './ui/Icons';
import { APP_CONFIG } from '../config/app';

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
