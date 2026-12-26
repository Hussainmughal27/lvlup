import { mark } from '../config/brand';
import React from 'react';
import { t } from '../i18n';

interface BrandHeroProps {
  className?: string;
}

/**
 * The Atrova mark (an A with a V cut into it) over soft rings and a glow in the
 * accent colour, with an XP bar under it. Pure SVG: tiny, sharp, no licence issues.
 */
export const BrandHero: React.FC<BrandHeroProps> = ({ className = '' }) => (
  <svg viewBox="0 0 320 300" role="img" aria-label={t('welcome.heroAlt')} className={className}>
    <defs>
      <radialGradient id="hero-glow" cx="50%" cy="46%" r="50%">
        <stop offset="0%" className="[stop-color:var(--color-accent)]" stopOpacity="0.32" />
        <stop offset="70%" className="[stop-color:var(--color-accent)]" stopOpacity="0.05" />
        <stop offset="100%" className="[stop-color:var(--color-accent)]" stopOpacity="0" />
      </radialGradient>
    </defs>

    <circle cx="160" cy="135" r="140" fill="url(#hero-glow)" />
    <circle cx="160" cy="135" r="104" className="fill-none stroke-line" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" />
    <circle cx="160" cy="135" r="74" className="fill-none stroke-line" strokeWidth="1.5" />

    <path d={mark} transform="translate(108 106.5) scale(.68)" fill="#FFB339" />

    {/* XP bar */}
    <rect x="80" y="252" width="160" height="12" rx="6" className="fill-elevated" />
    <rect x="80" y="252" width="104" height="12" rx="6" className="anim-xp fill-accent" />
  </svg>
);
