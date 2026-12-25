import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { PillButton } from '../components/ui/PillButton';
import { CATEGORIES, GUIDES, Guide, GuideCategory } from '../data/guides';
import { trainPhoto } from '../utils/routines';
import { navigate } from '../router';

/** A new guide is featured each day, so the page does not look the same all week. */
const featuredToday = (): Guide => {
  const day = Math.floor(Date.now() / 86400000);
  return GUIDES[day % GUIDES.length];
};

const Article: React.FC<{ guide: Guide; onBack: () => void }> = ({ guide, onBack }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [guide.id]);
  return (
    <article className="anim-page tab-page">
      <div className="relative h-56 overflow-hidden">
        <img src={trainPhoto(guide.photo)} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 30%' }} />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-bg via-black/40 to-black/30" />
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Discover"
          className="absolute top-4 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white active:opacity-70"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      </div>
      <div className="-mt-14 space-y-5 px-4">
        <header className="relative">
          <p className="section-label">
            {guide.category} · {guide.minutes} min
          </p>
          <h1 className="title mt-1.5">{guide.title}</h1>
        </header>
        {guide.body.map((b, i) =>
          'h' in b ? (
            <h2 key={i} className="heading pt-1">
              {b.h}
            </h2>
          ) : 'p' in b ? (
            <p key={i} className="text-[15px] leading-relaxed text-ink/90">
              {b.p}
            </p>
          ) : (
            <ul key={i} className="space-y-2.5">
              {b.ul.map((li) => (
                <li key={li} className="flex gap-3 text-[15px] leading-relaxed text-ink/90">
                  <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{li}</span>
                </li>
              ))}
            </ul>
          ),
        )}
        {guide.cta && (
          <div className="pt-2">
            <PillButton onClick={() => navigate(guide.cta!.path)}>{guide.cta.label}</PillButton>
          </div>
        )}
        <p className="pt-2 text-xs leading-relaxed text-muted">General information, not medical advice. If something hurts or you have a health condition, talk to a doctor first.</p>
      </div>
    </article>
  );
};

const Row: React.FC<{ guide: Guide; onOpen: () => void }> = ({ guide, onOpen }) => (
  <button type="button" onClick={onOpen} className="flex min-h-[88px] w-full items-center gap-3.5 px-3.5 py-3 text-left active:bg-elevated">
    <img src={trainPhoto(guide.photo)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 text-[15px] leading-snug font-bold">{guide.title}</span>
      <span className="mt-1 block text-xs text-muted">
        {guide.category} · {guide.minutes} min
      </span>
    </span>
    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
  </button>
);

export const Discover: React.FC = () => {
  const [filter, setFilter] = useState<'all' | GuideCategory>('all');
  const [open, setOpen] = useState<Guide | null>(null);
  const featured = useMemo(featuredToday, []);

  if (open) return <Article guide={open} onBack={() => setOpen(null)} />;

  const list = GUIDES.filter((g) => (filter === 'all' || g.category === filter) && !(filter === 'all' && g.id === featured.id));

  return (
    <div className="space-y-5 px-4 pt-4 tab-page">
      <PageHeader title="Discover" back="/" />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold ${
              filter === c ? 'border-accent bg-accent text-accent-ink' : 'soft-glass text-muted'
            }`}
          >
            {c === 'all' ? 'All' : c}
          </button>
        ))}
      </div>

      {filter === 'all' && (
        <button
          type="button"
          onClick={() => setOpen(featured)}
          className="glass-photo relative flex min-h-[220px] w-full flex-col justify-end overflow-hidden rounded-3xl text-left active:scale-[0.99]"
          style={{ transition: 'transform 0.15s' }}
        >
          <img src={trainPhoto(featured.photo)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-85" style={{ objectPosition: '50% 30%' }} />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15" />
          <span className="relative block p-5 text-white">
            <span className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">Today · {featured.category}</span>
            <span className="title mt-1 block text-white">{featured.title}</span>
            <span className="mt-1 block text-sm text-white/75">{featured.summary}</span>
          </span>
        </button>
      )}

      <div className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
        {list.map((g) => (
          <Row key={g.id} guide={g} onOpen={() => setOpen(g)} />
        ))}
      </div>
    </div>
  );
};
