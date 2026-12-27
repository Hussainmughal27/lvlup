import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ExerciseThumbnail } from '../ExerciseAnimation';
import { Portal } from '../ui/Portal';
import { t } from '../../i18n';
import { Exercise, MuscleGroup } from '../../types/fitness';
import { EXERCISES } from '../../utils/planHelpers';

interface ExercisePickerModalProps {
  open: boolean;
  mode: 'swap' | 'add';
  defaultMuscle?: MuscleGroup;
  excludeIds?: string[];
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  open,
  mode,
  defaultMuscle,
  excludeIds = [],
  onPick,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [sameMuscle, setSameMuscle] = useState(mode === 'swap' && !!defaultMuscle);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (excludeIds.includes(ex.id)) return false;
      if (sameMuscle && defaultMuscle && ex.muscle !== defaultMuscle) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q)
      );
    });
  }, [query, sameMuscle, defaultMuscle, excludeIds]);

  if (!open) return null;

  return (
    <Portal>
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="anim-sheet flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">
            {mode === 'swap' ? t('player.swapTitle') : t('player.addExerciseTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('player.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center liquid-ctl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('player.searchExercises')}
            className="min-h-11 w-full rounded-2xl border border-line bg-bg pr-4 pl-10 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        {defaultMuscle && (
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => setSameMuscle(true)}
              className={`min-h-11 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                sameMuscle
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-line bg-bg text-muted'
              }`}
            >
              {t('player.sameMuscleOnly', { muscle: t(`muscles.${defaultMuscle}`) })}
            </button>
            <button
              type="button"
              onClick={() => setSameMuscle(false)}
              className={`min-h-11 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                !sameMuscle
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-line bg-bg text-muted'
              }`}
            >
              {t('player.allMuscles')}
            </button>
          </div>
        )}

        <ul className="mt-3 flex-1 divide-y divide-line overflow-y-auto">
          {list.length === 0 ? (
            <li className="py-6 text-center text-sm text-muted">
              {t('exercises.noResults')}
            </li>
          ) : (
            list.map((ex) => (
              <li key={ex.id}>
                <button
                  type="button"
                  onClick={() => onPick(ex)}
                  className="flex w-full items-center gap-3 py-2 text-left active:bg-elevated"
                >
                  <span className="size-14 shrink-0 overflow-hidden rounded-lg bg-elevated">
                    <ExerciseThumbnail src={ex.media?.frames?.[0]} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold [overflow-wrap:anywhere] text-ink">{ex.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {t(`muscles.${ex.muscle}`)} · {t(`equipment.${ex.equipment}`)}
                    </p>
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
    </Portal>
  );
};
