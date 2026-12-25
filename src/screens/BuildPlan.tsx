import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { PillButton } from '../components/ui/PillButton';
import { RoutineSheet } from '../components/RoutineSheet';
import { WeekdayPicker } from '../components/WeekdayPicker';
import { Goal, Routine, UserSettings } from '../types/fitness';
import { PLAN_DAYS_OPTIONS, generatePlan, goalHint, goalLabel } from '../utils/planGenerator';
import { dailyTargets } from '../utils/nutrition';
import { defaultWeekdays } from '../utils/program';

const GOALS: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];

interface Props {
  settings: UserSettings;
  onStartRoutine: (routine: Routine, dayIndex: number) => void;
  onUseAsProgram: (routine: Routine, weekdays: number[]) => void;
  onSaveRoutine: (routine: Routine) => void;
}

/** Pick a goal and the days you can train; get a full week and the calories to go with it. */
export const BuildPlan: React.FC<Props> = ({ settings, onStartRoutine, onUseAsProgram, onSaveRoutine }) => {
  const [goal, setGoal] = useState<Goal>(settings.goal);
  const [days, setDays] = useState<number>(Math.min(7, Math.max(2, settings.trainingDays)));
  const [custom, setCustom] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>(settings.trainWeekdays ?? defaultWeekdays(days));
  const [plan, setPlan] = useState<Routine | null>(null);
  const [error, setError] = useState(false);

  const count = custom ? weekdays.length : days;
  const targets = dailyTargets({ ...settings, goal, trainingDays: Math.max(2, count) });
  const tooFew = custom && weekdays.length < 2;

  const create = () => {
    const routine = generatePlan({
      goal,
      daysPerWeek: count,
      unavailable: settings.unavailableExercises,
      sex: settings.sex,
      experience: settings.experience,
    });
    if (routine.days.length === 0) {
      setError(true);
      return;
    }
    setError(false);
    setPlan(routine);
  };

  return (
    <div className="space-y-6 px-4 pt-4 tab-page">
      <PageHeader title="Build your plan" back="/train" />

      <section className="space-y-2.5">
        <h2 className="section-label">Goal</h2>
        <div className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={goal === g}
              onClick={() => setGoal(g)}
              className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{goalLabel(g, settings.sex)}</span>
                <span className="mt-0.5 block text-xs text-muted">{goalHint(g, settings.sex)}</span>
              </span>
              {goal === g && <Check className="h-5 w-5 shrink-0 text-accent" strokeWidth={2.6} />}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="section-label">Days per week</h2>
        {custom ? (
          <WeekdayPicker selected={weekdays} onChange={setWeekdays} />
        ) : (
          <div className="grid grid-cols-6 gap-1.5">
            {PLAN_DAYS_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={days === d}
                onClick={() => setDays(d)}
                className={`min-h-12 rounded-xl border font-mono text-base font-bold ${
                  days === d ? 'border-accent bg-accent text-accent-ink' : 'soft-glass text-ink'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setCustom((v) => !v)}
          className="min-h-10 text-sm font-semibold text-accent"
        >
          {custom ? 'Just pick the number of days' : 'Choose the weekdays myself'}
        </button>
      </section>

      {targets && (
        <section className="soft-glass grid grid-cols-2 divide-x divide-line rounded-2xl border py-4 text-center">
          <div>
            <p className="num-lg">{targets.kcal}</p>
            <p className="caption mt-1">kcal a day</p>
          </div>
          <div>
            <p className="num-lg">{targets.proteinG} g</p>
            <p className="caption mt-1">protein</p>
          </div>
        </section>
      )}

      {error && (
        <p className="text-xs font-semibold text-danger">
          Your gym setup leaves out too many exercises. Open Profile, Settings, My gym and switch more on.
        </p>
      )}
      <PillButton onClick={create} disabled={tooFew} className={tooFew ? 'opacity-50' : ''}>
        Create my plan
      </PillButton>

      {plan && (
        <RoutineSheet
          routine={plan}
          restSeconds={settings.restSeconds}
          unavailable={settings.unavailableExercises}
          onStart={(routine, dayIndex) => {
            setPlan(null);
            onStartRoutine(routine, dayIndex);
          }}
          onClose={() => setPlan(null)}
          onSave={(routine) => {
            onSaveRoutine(routine);
            setPlan(null);
          }}
          onUseAsProgram={(routine) => {
            setPlan(null);
            onUseAsProgram(routine, custom ? weekdays : defaultWeekdays(routine.days.length));
          }}
        />
      )}
    </div>
  );
};
