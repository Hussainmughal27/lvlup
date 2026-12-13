import React from 'react';
import { Play, X } from 'lucide-react';
import { Portal } from './ui/Portal';
import { Routine } from '../types/fitness';
import { getExerciseById } from '../utils/planHelpers';

interface RoutineSheetProps {
  routine: Routine;
  restSeconds: number;
  unavailable: string[];
  onStart: (routine: Routine, dayIndex: number) => void;
  onClose: () => void;
  /** Shown for plans that are not saved yet. */
  onSave?: (routine: Routine) => void;
  /** Shown for the person's own routines. */
  onEdit?: (routine: Routine) => void;
  onDelete?: (routine: Routine) => void;
  /** Makes this routine the weekly program shown on Home and in the Program tab. */
  onUseAsProgram?: (routine: Routine) => void;
}

/** One routine: each training day with its exercises (pictures, sets and reps) and a Start button. */
export const RoutineSheet: React.FC<RoutineSheetProps> = ({
  routine,
  restSeconds,
  unavailable,
  onStart,
  onClose,
  onSave,
  onEdit,
  onDelete,
  onUseAsProgram,
}) => (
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
        <div className="flex shrink-0 items-start justify-between gap-3 px-5">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold">{routine.name}</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              {routine.level} · {routine.daysPerWeek} days a week · {routine.goal}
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
        {routine.description && (
          <p className="shrink-0 px-5 pt-3 text-sm leading-snug text-muted">{routine.description}</p>
        )}
        {onUseAsProgram && (
          <div className="shrink-0 px-5 pt-3">
            <button
              type="button"
              onClick={() => onUseAsProgram(routine)}
              className="min-h-11 w-full rounded-2xl bg-accent text-sm font-black text-accent-ink active:opacity-90"
            >
              Use as my program
            </button>
          </div>
        )}
        {(onSave || onEdit || onDelete) && (
          <div className="flex shrink-0 gap-2 px-5 pt-3">
            {onSave && (
              <button
                type="button"
                onClick={() => onSave(routine)}
                className="min-h-10 flex-1 rounded-xl border border-accent px-3 text-xs font-extrabold text-accent"
              >
                Save to My routines
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(routine)}
                className="min-h-10 flex-1 rounded-xl border border-line bg-bg px-3 text-xs font-extrabold"
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(routine)}
                className="min-h-10 flex-1 rounded-xl border border-line bg-bg px-3 text-xs font-extrabold text-danger"
              >
                Delete
              </button>
            )}
          </div>
        )}

        <div className="mt-4 flex-1 space-y-6 overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {routine.days.map((day, dayIndex) => {
            const sets = day.exercises.reduce((n, e) => n + e.sets, 0);
            const minutes = Math.round((sets * (45 + restSeconds)) / 60);
            const missing = day.exercises.filter((e) => unavailable.includes(e.exerciseId)).length;
            const startable = day.exercises.length - missing;
            return (
              <section key={day.name} className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-black">{day.name}</h3>
                    <p className="text-[11px] font-semibold text-muted">
                      {day.exercises.length} exercises · {sets} sets · about {minutes} min
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={startable === 0}
                    onClick={() => onStart(routine, dayIndex)}
                    className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-accent px-4 text-sm font-extrabold text-accent-ink disabled:opacity-40"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Start
                  </button>
                </div>
                {missing > 0 && (
                  <p className="text-[11px] font-semibold text-muted">
                    {missing} {missing === 1 ? 'exercise is' : 'exercises are'} not at your gym and will be left out.
                  </p>
                )}
                <div className="space-y-1.5">
                  {day.exercises.map((e) => {
                    const meta = getExerciseById(e.exerciseId);
                    const off = unavailable.includes(e.exerciseId);
                    const pic = meta?.media?.frames?.[0];
                    return (
                      <div
                        key={e.exerciseId}
                        className={`flex items-center gap-3 rounded-2xl border border-line bg-bg p-2 ${
                          off ? 'opacity-45' : ''
                        }`}
                      >
                        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-elevated">
                          {pic && (
                            <img
                              src={pic}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{meta?.name ?? e.exerciseId}</p>
                          <p className="text-[11px] text-muted capitalize">{meta?.muscle}</p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-surface px-2.5 py-1 font-mono text-[11px] font-bold">
                          {e.sets} × {e.reps}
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
