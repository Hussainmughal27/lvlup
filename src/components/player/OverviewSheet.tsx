import React from 'react';
import { Check, X } from 'lucide-react';
import { t } from '../../i18n';

export interface OverviewItem {
  name: string;
  done: number;
  total: number;
}

interface OverviewSheetProps {
  open: boolean;
  items: OverviewItem[];
  currentIdx: number;
  onSelect: (index: number) => void;
  onAddExercise: () => void;
  onClose: () => void;
}

export const OverviewSheet: React.FC<OverviewSheetProps> = ({
  open,
  items,
  currentIdx,
  onSelect,
  onAddExercise,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{t('player.overview')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('player.close')}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {items.map((it, i) => {
            const complete = it.done === it.total && it.total > 0;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left ${
                    i === currentIdx
                      ? 'border-accent bg-elevated'
                      : 'border-line bg-bg active:bg-elevated'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        complete ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'
                      }`}
                    >
                      {complete ? <Check className="h-4 w-4 stroke-[3]" /> : i + 1}
                    </span>
                    <span className="truncate text-sm font-bold">{it.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted">
                    {t('player.setsDoneShort', { done: it.done, total: it.total })}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={onAddExercise}
          className="mt-4 min-h-12 w-full rounded-2xl border border-dashed border-accent/50 bg-accent/10 text-sm font-extrabold text-accent active:bg-accent/20"
        >
          {t('player.addExerciseBtn')}
        </button>
      </div>
    </div>
  );
};
