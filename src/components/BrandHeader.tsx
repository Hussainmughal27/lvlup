import React from 'react';
import { letters, mark } from '../config/brand';
import { APP_CONFIG } from '../config/app';

/** Top of Home: the ATROVA mark and name, with the streak and level at the right. */
export const BrandHeader: React.FC<{ right?: React.ReactNode }> = ({ right }) => (
  <div className="flex items-center justify-between gap-3">
    <svg role="img" aria-label={APP_CONFIG.name} viewBox="0 0 640 100" className="h-6 w-32 min-w-0 fill-current text-ink">
      <path d={mark} transform="translate(8 8)" fill="#FFB339" />
      <g transform="translate(190 12) scale(.95)">
        {letters.map(({ x, path }) => <path key={x} transform={`translate(${x} 0)`} d={path} fillRule="evenodd" />)}
      </g>
    </svg>
    <div className="flex items-center gap-3">{right}</div>
  </div>
);
