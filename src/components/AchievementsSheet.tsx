import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { AchievementState } from '../types/fitness';
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES } from '../utils/achievements';
import { AchievementIcon } from './AchievementIcon';
import { Portal } from './ui/Portal';

interface AchievementsSheetProps {
  unlocked: AchievementState[];
  onClose: () => void;
}

type Filter = 'all' | 'unlocked' | 'locked';

function shortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Full list of achievements, grouped by category, with a filter. */
export const AchievementsSheet: React.FC<AchievementsSheetProps> = ({ unlocked, onClose }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const when = new Map(unlocked.map((a) => [a.id, a.unlockedAt]));
  const total = ACHIEVEMENTS.length;
  const done = ACHIEVEMENTS.filter((a) => when.has(a.id)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: `All ${total}` },
    { id: 'unlocked', label: `Unlocked ${done}` },
    { id: 'locked', label: `Locked ${total - done}` },
  ];

  return (
    <Portal>
<div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet flex h-[92dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border-t border-line bg-surface pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-line" />

        <div className="shrink-0 space-y-4 px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">Achievements</h2>
              <p className="mt-0.5 text-xs font-semibold text-muted">
                {done} of {total} unlocked
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-bg"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
            aria-label="Achievements unlocked"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-10 rounded-xl border text-xs font-bold ${
                  filter === f.id
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-line bg-bg text-muted'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex-1 space-y-6 overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {ACHIEVEMENT_CATEGORIES.map((cat) => {
            const all = ACHIEVEMENTS.filter((a) => a.category === cat);
            const items = all.filter((a) => {
              const on = when.has(a.id);
              return filter === 'all' || (filter === 'unlocked' ? on : !on);
            });
            if (items.length === 0) return null;
            const catDone = all.filter((a) => when.has(a.id)).length;
            return (
              <section key={cat} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold tracking-wider text-muted uppercase">{cat}</h3>
                  <span className="font-mono text-xs font-bold text-muted">
                    {catDone}/{all.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((a) => {
                    const at = when.get(a.id);
                    const on = at !== undefined;
                    return (
                      <div
                        key={a.id}
                        className={`anim-rise flex items-center gap-3 rounded-2xl border p-3 ${
                          on ? 'border-accent/40 bg-accent/10' : 'border-line bg-bg'
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                            on ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'
                          }`}
                        >
                          {on ? <AchievementIcon name={a.icon} /> : <Lock className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm leading-tight font-black ${on ? '' : 'text-muted'}`}>
                            {a.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-muted">{a.description}</p>
                        </div>
                        <span className="shrink-0 text-[10px] font-bold text-muted">
                          {on ? shortDate(at) : 'Locked'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
    </Portal>
  );
};
