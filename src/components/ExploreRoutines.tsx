import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from './ui/Button';
import { RoutineSheet } from './RoutineSheet';
import { RoutineBuilder } from './RoutineBuilder';
import routineData from '../data/routines.json';
import { Experience, Goal, Routine, Sex } from '../types/fitness';
import { PLAN_DAYS_OPTIONS, generatePlan, goalLabel } from '../utils/planGenerator';

const ROUTINES = routineData as unknown as Routine[];

const GOAL_ORDER: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];

const LEVEL_STYLE: Record<Routine['level'], string> = {
  Beginner: 'text-accent',
  Intermediate: 'text-ink',
  Advanced: 'text-danger',
};

/** Which weekdays (Mon first) a routine trains on, spread out so rest days fall between. */
const PATTERNS: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

type Opened = { routine: Routine; kind: 'ready' | 'generated' | 'custom' };

interface ExploreRoutinesProps {
  goal: Goal;
  restSeconds: number;
  unavailable: string[];
  customRoutines: Routine[];
  onStart: (routine: Routine, dayIndex: number) => void;
  onChangeCustom: (list: Routine[]) => void;
  onUseAsProgram: (routine: Routine) => void;
  sex: Sex | null;
  experience: Experience;
}

const Chip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className="soft-glass min-h-10 shrink-0 rounded-full border px-4 text-xs font-bold text-ink"
  >
    {children}
  </button>
);

const RoutineCard: React.FC<{ routine: Routine; onOpen: () => void }> = ({ routine: r, onOpen }) => {
  const exerciseCount = r.days.reduce((n, d) => n + d.exercises.length, 0);
  const days = Math.min(7, Math.max(1, Number(r.daysPerWeek) || r.days.length));
  const on = new Set(PATTERNS[days]);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="anim-rise soft-glass flex min-h-[150px] flex-col justify-between rounded-2xl border p-3.5 text-left active:scale-[0.98]"
    >
      <div className="flex h-7 items-end gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <span
            key={d}
            className={`flex-1 rounded-[3px] ${on.has(d) ? 'h-full bg-accent' : 'h-2 bg-elevated'}`}
          />
        ))}
      </div>
      <div>
        <p className="heading leading-tight">{r.name}</p>
        <p className={`mt-1 text-[11px] font-bold ${LEVEL_STYLE[r.level]}`}>{r.level}</p>
      </div>
      <p className="font-mono text-[11px] font-semibold text-muted">
        {days} {days === 1 ? 'day' : 'days'} · {exerciseCount} ex
      </p>
    </button>
  );
};

export const ExploreRoutines: React.FC<ExploreRoutinesProps> = ({
  goal,
  restSeconds,
  unavailable,
  customRoutines,
  onStart,
  onChangeCustom,
  onUseAsProgram,
  sex,
  experience,
}) => {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [building, setBuilding] = useState<{ initial?: Routine } | null>(null);
  const [planGoal, setPlanGoal] = useState<Goal>(goal);
  const [planDays, setPlanDays] = useState<number>(3);
  const [planError, setPlanError] = useState(false);
  const [filter, setFilter] = useState<'all' | Goal>('all');

  const list = useMemo(() => {
    const matches = ROUTINES.filter((r) => filter === 'all' || r.focus === filter);
    // Routines for the person's own goal come first
    return [...matches].sort((a, b) => Number(b.focus === goal) - Number(a.focus === goal));
  }, [filter, goal]);

  const createPlan = () => {
    const plan = generatePlan({ goal: planGoal, daysPerWeek: planDays, unavailable, sex, experience });
    if (plan.days.length === 0) {
      setPlanError(true);
      return;
    }
    setPlanError(false);
    setOpened({ routine: plan, kind: 'generated' });
  };

  const saveCustom = (routine: Routine) => {
    const exists = customRoutines.some((r) => r.id === routine.id);
    onChangeCustom(
      exists ? customRoutines.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...customRoutines]
    );
  };

  return (
    <div className="space-y-5">
      <section className="soft-glass space-y-3 rounded-3xl border p-4">
        <h2 className="heading">Build my plan</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {GOAL_ORDER.map((g) => (
            <Chip key={g} active={planGoal === g} onClick={() => setPlanGoal(g)}>
              {goalLabel(g, sex)}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {PLAN_DAYS_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={planDays === d}
              onClick={() => setPlanDays(d)}
              className="soft-glass min-h-11 rounded-xl border font-mono text-sm font-bold text-ink"
            >
              {d}
            </button>
          ))}
        </div>
        <p className="caption">Days per week</p>
        {planError && (
          <p className="text-xs font-semibold text-danger">
            Your gym setup leaves out too many exercises. Open Profile, Settings, My gym and switch more on.
          </p>
        )}
        <Button size="lg" full onClick={createPlan}>
          Create my plan
        </Button>
      </section>

      <button
        type="button"
        onClick={() => setBuilding({})}
        className="btn-glass flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-ink"
      >
        <Plus className="h-4 w-4" /> Build your own workout
      </button>

      {customRoutines.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="section-label">My routines</h2>
          <div className="grid grid-cols-2 gap-3">
          {customRoutines.map((r) => (
            <RoutineCard key={r.id} routine={r} onOpen={() => setOpened({ routine: r, kind: 'custom' })} />
          ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="section-label">Ready made</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </Chip>
          {GOAL_ORDER.map((g) => (
            <Chip key={g} active={filter === g} onClick={() => setFilter(g)}>
              {goalLabel(g, sex)}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {list.length === 0 && <p className="text-sm text-muted">No routines for this goal yet.</p>}
          {list.map((r) => (
            <RoutineCard key={r.id} routine={r} onOpen={() => setOpened({ routine: r, kind: 'ready' })} />
          ))}
        </div>
      </section>

      {opened && (
        <RoutineSheet
          routine={opened.routine}
          restSeconds={restSeconds}
          unavailable={unavailable}
          onStart={(routine, dayIndex) => {
            setOpened(null);
            onStart(routine, dayIndex);
          }}
          onClose={() => setOpened(null)}
          onUseAsProgram={(routine) => {
            setOpened(null);
            onUseAsProgram(routine);
          }}
          onSave={
            opened.kind === 'generated'
              ? (routine) => {
                  saveCustom(routine);
                  setOpened(null);
                }
              : undefined
          }
          onEdit={
            opened.kind === 'custom' && opened.routine.days.length === 1
              ? (routine) => {
                  setOpened(null);
                  setBuilding({ initial: routine });
                }
              : undefined
          }
          onDelete={
            opened.kind === 'custom'
              ? (routine) => {
                  if (!window.confirm(`Delete "${routine.name}"?`)) return;
                  onChangeCustom(customRoutines.filter((r) => r.id !== routine.id));
                  setOpened(null);
                }
              : undefined
          }
        />
      )}

      {building && (
        <RoutineBuilder
          initial={building.initial}
          unavailable={unavailable}
          onSave={(routine) => {
            saveCustom(routine);
            setBuilding(null);
          }}
          onStartNow={(routine) => {
            setBuilding(null);
            onStart(routine, 0);
          }}
          onClose={() => setBuilding(null)}
        />
      )}
    </div>
  );
};
