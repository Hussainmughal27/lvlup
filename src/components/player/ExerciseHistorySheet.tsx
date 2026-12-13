import React from 'react';
import { History, X } from 'lucide-react';
import { sessionName } from '../../utils/sessionName';
import { t } from '../../i18n';
import { ExerciseHistoryEntry, LoadType, WeightUnit } from '../../types/fitness';
import { formatShortDate, formatWeight } from '../../utils/planHelpers';

interface ExerciseHistorySheetProps {
  open: boolean;
  name: string;
  loadType: LoadType;
  weightUnit: WeightUnit;
  entries: ExerciseHistoryEntry[];
  onClose: () => void;
}

export const ExerciseHistorySheet: React.FC<ExerciseHistorySheetProps> = ({
  open,
  name,
  loadType,
  weightUnit,
  entries,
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
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <History className="h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                {t('player.historyTitle')}
              </p>
              <h2 className="truncate text-lg font-extrabold">{name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('player.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {entries.length === 0 ? (
            <p className="rounded-2xl border border-line bg-bg p-4 text-center text-sm text-muted">
              {t('player.historyEmpty')}
            </p>
          ) : (
            entries.map((entry, idx) => {
              const entryLoad = entry.loadType ?? loadType;
              return (
                <div
                  key={`${entry.date}-${idx}`}
                  className="rounded-2xl border border-line bg-bg p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-ink">
                      {formatShortDate(entry.date)}
                    </span>
                    <span className="font-semibold text-muted">
                      {sessionName(entry)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entry.sets.map((s, sIdx) => (
                      <span
                        key={sIdx}
                        className="rounded-lg bg-surface px-2.5 py-1 font-mono text-xs font-bold text-ink"
                      >
                        {s.setType && s.setType !== 'working'
                          ? `${s.setType[0].toUpperCase()} · `
                          : ''}
                        {entryLoad === 'time'
                          ? `${s.reps}s`
                          : entryLoad === 'bodyweight'
                            ? `${s.reps} reps`
                            : `${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`}
                      </span>
                    ))}
                  </div>
                  {entry.note && (
                    <p className="mt-2 text-xs text-accent">{entry.note}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
