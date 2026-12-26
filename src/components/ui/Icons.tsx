import React from 'react';

type IconProps = { className?: string };

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export const CalendarIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

export const RoutinesIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" />
    <circle cx="4.5" cy="12" r="1" />
    <circle cx="4.5" cy="18" r="1" />
  </svg>
);

export const FoodIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10" />
    <path d="M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17" />
  </svg>
);

export const BarbellIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10" />
  </svg>
);

export const ChartIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

export const GymIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M4 20V9l8-5 8 5v11" />
    <path d="M9 20v-6h6v6" />
  </svg>
);

/** Soft rings and a barbell. Original artwork for the Home hero, drawn in the accent colour. */
export const HeroArt: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="100" cy="100" r="98" fill="url(#hero-glow)" />
    <circle cx="100" cy="100" r="78" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
    <circle cx="100" cy="100" r="56" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
    <g stroke="currentColor" strokeWidth="7" strokeLinecap="round">
      <path d="M60 78v44M140 78v44M44 88v24M156 88v24" />
      <path d="M60 100h80" strokeWidth="5" />
    </g>
    <path d="M100 38l9 12h-18z" fill="currentColor" fillOpacity="0.7" />
  </svg>
);
