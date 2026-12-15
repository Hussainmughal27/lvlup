import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SoonTab, SoonTabs } from '../components/BrandHeader';
import { navigate } from '../router';

const COPY: Record<SoonTab, { title: string; line: string }> = {
  discover: { title: 'Discover', line: 'Training ideas and guides, picked for you.' },
  music: { title: 'Music', line: 'Playlists that keep your sets moving.' },
};

/** Hourglass drawn in SVG, in theme colours, so it sits quietly behind the text. */
const Hourglass: React.FC = () => (
  <svg viewBox="0 0 200 320" className="h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="hg-wood" x1="0" x2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
        <stop offset="0.5" stopColor="currentColor" stopOpacity="0.14" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0.26" />
      </linearGradient>
      <linearGradient id="hg-glass" x1="0" x2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
        <stop offset="0.4" stopColor="currentColor" stopOpacity="0.04" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0.1" />
      </linearGradient>
      <clipPath id="hg-top"><path d="M52 52 H148 C148 110 112 140 106 160 H94 C88 140 52 110 52 52Z" /></clipPath>
      <clipPath id="hg-bottom"><path d="M94 160 H106 C112 180 148 210 148 268 H52 C52 210 88 180 94 160Z" /></clipPath>
    </defs>
    {/* posts */}
    <rect x="40" y="40" width="9" height="240" rx="4.5" fill="url(#hg-wood)" />
    <rect x="151" y="40" width="9" height="240" rx="4.5" fill="url(#hg-wood)" />
    {/* glass */}
    <path d="M52 52 H148 C148 110 112 140 106 160 C112 180 148 210 148 268 H52 C52 210 88 180 94 160 C88 140 52 110 52 52Z" fill="url(#hg-glass)" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
    {/* sand: top drains, bottom fills */}
    <g clipPath="url(#hg-top)">
      <rect x="40" y="96" width="120" height="70" fill="var(--color-accent)" fillOpacity="0.4" className="sand-top" />
    </g>
    <g clipPath="url(#hg-bottom)">
      <rect x="40" y="224" width="120" height="50" fill="var(--color-accent)" fillOpacity="0.45" className="sand-bottom" />
    </g>
    <line x1="100" y1="158" x2="100" y2="240" stroke="var(--color-accent)" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="2 4" className="sand-stream" />
    {/* caps */}
    <rect x="30" y="26" width="140" height="18" rx="9" fill="url(#hg-wood)" stroke="currentColor" strokeOpacity="0.25" />
    <rect x="30" y="276" width="140" height="18" rx="9" fill="url(#hg-wood)" stroke="currentColor" strokeOpacity="0.25" />
  </svg>
);

/** Discover and Music for now: a quiet "coming soon" page. */
export const ComingSoon: React.FC<{ tab: SoonTab }> = ({ tab }) => {
  const c = COPY[tab];
  return (
    <div className="relative min-h-[100dvh] overflow-hidden px-4 pt-5 pb-28">
      <div className="relative z-10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back to Home"
          className="btn-glass flex h-10 w-10 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <SoonTabs active={tab} />
      </div>

      {/* hourglass: centred, a little wider than the text column */}
      <div className="pointer-events-none absolute bottom-24 left-1/2 z-0 h-[50dvh] max-h-[420px] w-[78%] max-w-[330px] -translate-x-1/2 text-ink">
        <div className="hourglass-float h-full w-full">
          <Hourglass />
        </div>
      </div>

      <div className="relative z-10 mt-10 text-center">
        <h1 className="font-display text-[64px] leading-none font-extrabold tracking-[0.12em] uppercase">{c.title}</h1>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-[11px] font-bold tracking-[0.18em] text-accent uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Coming soon
        </p>
        <p className="mx-auto mt-4 max-w-[260px] text-sm text-muted">{c.line}</p>
      </div>
    </div>
  );
};
