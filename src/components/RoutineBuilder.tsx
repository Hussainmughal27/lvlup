import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Portal } from './ui/Portal';
import { ExercisePickerModal } from './player/ExercisePickerModal';
import { Exercise, Routine } from '../types/fitness';
import { generateId } from '../storage';
import { getExerciseById, getExerciseLoadType } from '../utils/planHelpers';

type Item = { exerciseId: string; sets: number; reps: string };

interface RoutineBuilderProps {
  /** Set when editing a saved routine. */
  initial?: Routine;
  /** Exercise ids the gym does not have. */
  unavailable: string[];
  onSave: (routine: Routine) => void;
  onStartNow: (routine: Routine) => void;
  onClose: () => void;
  /** Heading, for example when editing one day of the program. */
  title?: string;
  /** Hide the Start now button (editing the program does not start a workout). */
  hideStart?: boolean;
  saveLabel?: string;
}

const defaultReps = (ex: Exercise) =>
  getExerciseLoadType(ex) === 'time' ? '30-45s' : '8-12';

/** Pick your own exercises, set sets and reps, then save it or start it right away. */
export const RoutineBuilder: React.FC<RoutineBuilderProps> = ({
  initial,
  unavailable,
  onSave,
  onStartNow,
  onClose,
  title,
  hideStart = false,
  saveLabel = 'Save routine',
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [items, setItems] = useState<Item[]>(initial?.days[0]?.exercises ?? []);
  const [picking, setPicking] = useState(false);

  const update = (index: number, patch: Partial<Item>) =>
    setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const remove = (index: number) => setItems((list) => list.filter((_, i) => i !== index));

  const build = (): Routine => ({
    id: initial?.id ?? `custom-${generateId()}`,
    name: name.trim() || 'My workout',
    level: initial?.level ?? 'Beginner',
    daysPerWeek: '1',
    goal: 'My routine',
    description: initial?.description ?? '',
    days: [
      {
        name: 'Workout',
        exercises: items.map((it) => ({
          exerciseId: it.exerciseId,
          sets: it.sets,
          reps: /\d/.test(it.reps) ? it.reps.trim() : '8-12',
        })),
      },
    ],
  });

  const ready = items.length > 0;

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
          <div className="flex shrink-0 items-start justify-between gap-3 px-5">
            <div>
              <h2 className="text-xl font-extrabold">{title ?? (initial ? 'Edit routine' : 'Build your workout')}</h2>
              <p className="mt-1 text-xs text-muted">Choose exercises, set sets and reps.</p>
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

          <div className="shrink-0 px-5 pt-4">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Workout name, for example Leg day"
              className="min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base font-bold outline-none focus:border-accent"
            />
          </div>

          <div className="mt-4 flex-1 space-y-2 overflow-y-auto px-5">
            {items.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                No exercises yet. Tap Add exercise.
              </p>
            )}
            {items.map((it, i) => {
              const meta = getExerciseById(it.exerciseId);
              const pic = meta?.media?.frames?.[0];
              return (
                <div key={`${it.exerciseId}-${i}`} className="rounded-2xl border border-line bg-bg p-2.5">
                  <div className="flex items-center gap-3">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-elevated">
                      {pic && <img src={pic} alt="" loading="lazy" className="h-full w-full object-cover" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{meta?.name ?? it.exerciseId}</p>
                      <p className="text-[11px] text-muted capitalize">{meta?.muscle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      aria-label="Remove exercise"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted active:bg-elevated"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex flex-1 items-center justify-between rounded-xl bg-surface px-1">
                      <button
                        type="button"
                        aria-label="Fewer sets"
                        onClick={() => update(i, { sets: Math.max(1, it.sets - 1) })}
                        className="h-10 w-10 text-lg font-black"
                      >
                        −
                      </button>
                      <span className="font-mono text-sm font-bold">{it.sets} sets</span>
                      <button
                        type="button"
                        aria-label="More sets"
                        onClick={() => update(i, { sets: Math.min(10, it.sets + 1) })}
                        className="h-10 w-10 text-lg font-black"
                      >
                        +
                      </button>
                    </div>
                    <label className="flex flex-1 items-center gap-2 rounded-xl bg-surface px-3">
                      <span className="text-xs font-bold text-muted">Reps</span>
                      <input
                        value={it.reps}
                        onChange={(e) => update(i, { reps: e.target.value })}
                        maxLength={10}
                        className="min-h-10 w-full bg-transparent font-mono text-sm font-bold outline-none"
                      />
                    </label>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setPicking(true)}
              className="min-h-12 w-full rounded-2xl border border-dashed border-accent text-sm font-extrabold text-accent active:bg-elevated"
            >
              + Add exercise
            </button>
          </div>

          <div
            className={`grid shrink-0 gap-2 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${
              hideStart ? 'grid-cols-1' : 'grid-cols-2'
            }`}
          >
            <button
              type="button"
              disabled={!ready}
              onClick={() => onSave(build())}
              className={`min-h-12 rounded-2xl text-sm font-extrabold disabled:opacity-40 ${
                hideStart ? 'bg-accent text-accent-ink' : 'border border-line bg-bg'
              }`}
            >
              {saveLabel}
            </button>
            {!hideStart && (
              <button
                type="button"
                disabled={!ready}
                onClick={() => onStartNow(build())}
                className="min-h-12 rounded-2xl bg-accent text-sm font-extrabold text-accent-ink disabled:opacity-40"
              >
                Start now
              </button>
            )}
          </div>
        </div>
      </div>

      <ExercisePickerModal
        open={picking}
        mode="add"
        excludeIds={[...items.map((it) => it.exerciseId), ...unavailable]}
        onPick={(ex) => {
          setItems((list) => [...list, { exerciseId: ex.id, sets: 3, reps: defaultReps(ex) }]);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </Portal>
  );
};
