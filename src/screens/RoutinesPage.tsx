import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { RoutineSheet } from '../components/RoutineSheet';
import { Goal, Routine, UserSettings } from '../types/fitness';
import { goalLabel } from '../utils/planGenerator';
import { ROUTINES, routineCover, routineIsFree } from '../utils/routines';
import { openPaywall } from '../utils/paywall';

const GOAL_ORDER: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];

const countExercises = (r: Routine) => r.days.reduce((n, d) => n + d.exercises.length, 0);

interface Props {
  settings: UserSettings;
  onStartRoutine: (routine: Routine, dayIndex: number) => void;
  onUseAsProgram: (routine: Routine) => void;
}

const Card: React.FC<{ routine: Routine; locked: boolean; onOpen: () => void }> = ({ routine, locked, onOpen }) => {
  const cover = routineCover(routine);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-photo relative block aspect-[4/5] w-full overflow-hidden rounded-2xl text-left active:scale-[0.98]"
      style={{ transition: 'transform 0.15s' }}
    >
      {cover && (
        <img
          src={cover}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover ${locked ? 'opacity-60' : 'opacity-80'}`}
        />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/30" aria-hidden="true" />
      {locked && (
        <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white">
          <Lock className="h-4 w-4" strokeWidth={2.4} />
          <span className="sr-only">Pro</span>
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 block p-3.5 text-white">
        <span className="block font-display text-xl leading-[1.05] font-extrabold tracking-wide uppercase">{routine.name}</span>
        <span className="mt-1.5 block text-[11px] font-semibold text-white/75">
          {routine.level} · {routine.daysPerWeek} days · {countExercises(routine)} ex
        </span>
      </span>
    </button>
  );
};

/** Ready made routines as a photo grid. The first few are free, the rest open the Pro sheet. */
export const RoutinesPage: React.FC<Props> = ({ settings, onStartRoutine, onUseAsProgram }) => {
  const [filter, setFilter] = useState<'all' | Goal>('all');
  const [opened, setOpened] = useState<Routine | null>(null);

  const list = useMemo(() => {
    const matches = ROUTINES.filter((r) => filter === 'all' || r.focus === filter);
    // Free ones first, then the person's own goal
    return [...matches].sort(
      (a, b) =>
        Number(routineIsFree(b.id)) - Number(routineIsFree(a.id)) ||
        Number(b.focus === settings.goal) - Number(a.focus === settings.goal),
    );
  }, [filter, settings.goal]);

  return (
    <div className="space-y-4 px-4 pt-4 tab-page">
      <PageHeader title="Routines" back="/train" />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', ...GOAL_ORDER] as const).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={filter === g}
            onClick={() => setFilter(g)}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold ${
              filter === g ? 'border-accent bg-accent text-accent-ink' : 'soft-glass text-muted'
            }`}
          >
            {g === 'all' ? 'All' : goalLabel(g, settings.sex)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {list.map((r) => {
          const locked = !settings.isPro && !routineIsFree(r.id);
          return (
            <Card
              key={r.id}
              routine={r}
              locked={locked}
              onOpen={() => (locked ? openPaywall(`${r.name} routine`) : setOpened(r))}
            />
          );
        })}
      </div>
      {list.length === 0 && <p className="text-sm text-muted">No routines for this goal yet.</p>}

      {opened && (
        <RoutineSheet
          routine={opened}
          restSeconds={settings.restSeconds}
          unavailable={settings.unavailableExercises}
          onStart={(routine, dayIndex) => {
            setOpened(null);
            onStartRoutine(routine, dayIndex);
          }}
          onClose={() => setOpened(null)}
          onUseAsProgram={(routine) => {
            setOpened(null);
            if (!settings.isPro) {
              openPaywall('Weekly plan');
              return;
            }
            onUseAsProgram(routine);
          }}
        />
      )}
    </div>
  );
};
