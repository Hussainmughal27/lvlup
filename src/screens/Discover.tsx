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
  <button type="button" onClick={onOpen} className="flex w-full items-center gap-3.5 py-3 text-left active:opacity-70">
    <img src={trainPhoto(guide.photo)} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-2xl object-cover" />
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 text-[15px] leading-snug font-bold">{guide.title}</span>
      <span className="mt-1 line-clamp-1 block text-xs text-muted">{guide.summary}</span>
      <span className="mt-1 block text-xs font-semibold text-accent">{guide.minutes} min read</span>
    </span>
  </button>
);

/** A photo card for the sideways row of a topic. */
const Tile: React.FC<{ guide: Guide; onOpen: () => void }> = ({ guide, onOpen }) => (
  <button type="button" onClick={onOpen} className="flex w-44 shrink-0 snap-start flex-col justify-start text-left active:opacity-70">
    <img src={trainPhoto(guide.photo)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
    <span className="mt-2 line-clamp-2 text-sm leading-snug font-bold">{guide.title}</span>
    <span className="mt-1 block text-xs text-muted">{guide.minutes} min read</span>
  </button>
);

export const Discover: React.FC = () => {
  const [filter, setFilter] = useState<'all' | GuideCategory>('all');
  const [open, setOpen] = useState<Guide | null>(null);
  const featured = useMemo(featuredToday, []);

  const choose = (next: 'all' | GuideCategory) => {
    setFilter(next);
    window.scrollTo(0, 0);
  };

  if (open) return <Article guide={open} onBack={() => setOpen(null)} />;

  return (
    <div className="space-y-5 px-4 pt-4 tab-page">
      <PageHeader title="Discover" back="/" />

      <div role="tablist" aria-label="Topic" className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto border-b border-line px-4">
        {(['all', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={filter === c}
            onClick={() => choose(c)}
            className={`-mb-px min-h-11 shrink-0 border-b-2 text-sm font-bold ${
              filter === c ? 'border-accent text-ink' : 'border-transparent text-muted'
            }`}
          >
            {c === 'all' ? 'For you' : c}
          </button>
        ))}
      </div>

      {filter === 'all' ? (
        <>
          <button type="button" onClick={() => setOpen(featured)} className="block w-full text-left active:opacity-80">
            <img src={trainPhoto(featured.photo)} alt="" className="aspect-[16/10] w-full rounded-3xl object-cover" style={{ objectPosition: '50% 30%' }} />
            <span className="section-label mt-3 block">Today's read · {featured.minutes} min</span>
            <span className="title mt-1 block">{featured.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">{featured.summary}</span>
          </button>

          {CATEGORIES.map((c) => (
            <section key={c} className="space-y-2.5 border-t border-line pt-4">
              <div className="flex items-center justify-between">
                <h2 className="heading">{c}</h2>
                <button type="button" onClick={() => choose(c)} aria-label={`See all ${c}`} className="flex min-h-9 items-center gap-0.5 text-sm font-bold text-accent">
                  See all
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4">
                {GUIDES.filter((g) => g.category === c && g.id !== featured.id).map((g) => (
                  <Tile key={g.id} guide={g} onOpen={() => setOpen(g)} />
                ))}
              </div>
            </section>
          ))}
        </>
      ) : (
        <div className="divide-y divide-line">
          {GUIDES.filter((g) => g.category === filter).map((g) => (
            <Row key={g.id} guide={g} onOpen={() => setOpen(g)} />
          ))}
        </div>
      )}
    </div>
  );
};
