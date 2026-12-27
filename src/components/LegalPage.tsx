import React, { useState } from 'react';
import { foodCredits, foodLicences } from '../data/foodPhotos';
import { APP_CONFIG } from '../config/app';
import { HEALTH, LEGAL_UPDATED, LegalSection, PRIVACY, TERMS } from '../data/legal';

const TABS = [
  { id: 'privacy', label: 'Privacy', sections: PRIVACY },
  { id: 'terms', label: 'Terms', sections: TERMS },
  { id: 'health', label: 'Health', sections: HEALTH },
] as const;

export type LegalTab = (typeof TABS)[number]['id'];

const Sections: React.FC<{ sections: LegalSection[] }> = ({ sections }) => (
  <div className="space-y-5">
    {sections.map((s) => (
      <section key={s.title} className="space-y-1.5">
        <h3 className="text-sm font-extrabold">{s.title}</h3>
        {s.body.map((p) => (
          <p key={p} className="text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
            {p}
          </p>
        ))}
      </section>
    ))}
  </div>
);

function FoodCredits() {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-4 border-y border-line" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer py-4 text-sm font-bold">Food photo credits</summary>
      {open && <>
        <p className="text-sm text-muted">
          Photos from Wikimedia Commons and Pexels, cropped and converted to WebP.
          Each crop keeps the original licence. Select a food for the source photo.
        </p>
        <ul className="mt-2 divide-y divide-line">
          {Object.entries(foodCredits).map(([name, [, author, licence, url]]) => (
            <li key={name} className="flex items-center justify-between gap-3 py-1 text-sm">
              <a className="py-2 font-semibold text-accent" href={url} target="_blank" rel="noreferrer">
                {name}<span className="block text-xs font-normal text-muted [overflow-wrap:anywhere]">{author}</span>
              </a>
              <a className="shrink-0 py-3 text-xs font-semibold underline" href={foodLicences[licence]} target="_blank" rel="noreferrer">{licence}</a>
            </li>
          ))}
        </ul>
      </>}
    </details>
  );
}

/** Privacy policy, terms and health notice, with three tabs. */
export const LegalPage: React.FC<{ initial?: LegalTab }> = ({ initial = 'privacy' }) => {
  const [tab, setTab] = useState<LegalTab>(initial);
  const current = TABS.find((x) => x.id === tab) ?? TABS[0];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1" role="tablist">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={`min-h-11 rounded-xl text-sm font-semibold ${
              tab === x.id ? 'bg-accent text-accent-ink' : 'text-muted'
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <p className="text-xs font-semibold text-muted">Last updated {LEGAL_UPDATED}</p>
      <div key={tab} className="anim-page">
        <Sections sections={current.sections} />
        {tab === 'terms' && <FoodCredits />}
      </div>
      {APP_CONFIG.contactEmail && (
        <p className="text-sm text-muted">
          Questions? Write to <span className="font-bold text-ink">{APP_CONFIG.contactEmail}</span>
        </p>
      )}
    </div>
  );
};
