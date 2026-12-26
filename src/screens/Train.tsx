import React, { useState } from 'react';
import { CalendarDays, CalendarPlus, ChevronRight, ClipboardList, Clock3, Compass, Dumbbell, Flame, Play, Plus, Trophy } from 'lucide-react';
import { PillButton } from '../components/ui/PillButton';
import { ProBadge } from '../components/PaywallSheet';
import { RoutineBuilder } from '../components/RoutineBuilder';
import { RoutineSheet } from '../components/RoutineSheet';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { computeStreak } from '../utils/streak';
import { weekTemplate } from '../utils/schedule';
import { assetUrl } from '../utils/assetUrl';
import { openPaywall } from '../utils/paywall';
import { countDoneSets, estimateSessionMinutes, getExerciseById, getProgramProgress, getSessionPlan, getTodayWeekdayKey, EXERCISES, PLAN, sessionLabel } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { navigate } from '../router';
import { AchievementState, Routine, UserSettings, WorkoutSession } from '../types/fitness';

interface TrainProps {
  activeSession?: WorkoutSession;
  settings: UserSettings;
  sessions: WorkoutSession[];
  achievements: AchievementState[];
  /** Start today's planned workout. */
  onStartToday: () => void;
  onStartEmpty: () => void;
  onStartRoutine: (routine: Routine, dayIndex: number) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const Action: React.FC<{
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  label: string;
  pro?: boolean;
  detail?: string;
  onClick: () => void;
}> = ({ Icon, label, pro, detail, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex min-h-14 [@media(max-height:680px)]:min-h-12 w-full items-center gap-3 py-2 text-left text-sm font-semibold active:bg-surface"
  >
    <Icon className="h-5 w-5 shrink-0 text-muted" />
    <span className="min-w-0 flex-1 truncate">{label}</span>
    {detail && <span className="max-w-[50%] truncate text-xs font-medium text-muted">{detail}</span>}
    {pro && <ProBadge />}
    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted" />
  </button>
);

/** The Workout tab: start a workout, then your routines. Everything else is one tap away. */
export const Train: React.FC<TrainProps> = ({
  settings,
  sessions,
  achievements,
  onStartToday,
  activeSession,
  onStartEmpty,
  onStartRoutine,
  onUpdateSettings,
}) => {
  const [builder, setBuilder] = useState<{ initial?: Routine } | null>(null);
  const [opened, setOpened] = useState<Routine | null>(null);
  const [achOpen, setAchOpen] = useState(false);

  const streak = computeStreak({
    startDate: settings.startDate,
    sessions,
    sickDays: settings.sickDays,
    template: weekTemplate(settings),
  });

  const now = new Date();
  const hasPlan = settings.program !== null;
  const todayKey = PLAN.week_template[getTodayWeekdayKey(now)];
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const doneToday = sessions.some((s) => s.status === 'completed' && s.date === todayISO);
  const planToday = hasPlan && todayKey !== 'rest' && !doneToday;
  const { weekNumber } = getProgramProgress(settings.startDate, now);
  const planned = planToday ? getSessionPlan(todayKey, weekNumber) : [];

  const progress = activeSession && countDoneSets(activeSession);
  const photo = activeSession || planToday ? '841130' : hasPlan ? '416717' : '703012';
  const title = activeSession ? sessionName(activeSession)
    : planToday ? sessionLabel(todayKey)
    : doneToday ? 'Train again' : hasPlan ? 'Rest day' : 'Your workout';

  const custom = settings.customRoutines;
  const saveCustom = (routine: Routine) => {
    const exists = custom.some((r) => r.id === routine.id);
    onUpdateSettings({
      customRoutines: exists ? custom.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...custom],
    });
  };

  return (
    <div className="tab-page px-4">
      <header className="flex min-h-16 items-center gap-4">
        <h1 className="title flex-1">Workout</h1>
        <span className="flex items-center gap-1 text-[13px] font-semibold">
          <span className="sr-only">Streak </span>
          <Flame size={18} className="text-accent" />
          {streak.current} {streak.current === 1 ? 'day' : 'days'}
        </span>
        <button
          type="button"
          onClick={() => setAchOpen(true)}
          aria-label={`Achievements, ${achievements.length} unlocked`}
          className="flex min-h-11 min-w-11 items-center justify-end gap-1 text-sm font-semibold"
        >
          <Trophy size={18} className="text-accent" /> {achievements.length}
        </button>
      </header>

      <section>
        <div className="home-hero relative flex flex-col justify-end overflow-hidden rounded-3xl bg-black p-4 text-white">
          <img
            src={assetUrl(`media/home/${photo}.jpg`)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="relative">
            <p className="inline-block rounded-md bg-black/85 px-2 py-1 text-xs font-bold tracking-wider text-signal uppercase">
              {activeSession ? 'In progress' : planToday ? `Today · Week ${weekNumber}` : 'Quick start'}
            </p>
            <h2 className="mt-1 font-display text-4xl leading-tight font-bold [overflow-wrap:anywhere]">{title}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm">
              {progress ? (
                <>{progress.done} of {progress.total} sets complete</>
              ) : planToday ? (
                <>
                  <Clock3 size={16} />
                  {estimateSessionMinutes(todayKey, settings.restSeconds, weekNumber)} min · {planned.length} {planned.length === 1 ? 'exercise' : 'exercises'} · {planned.reduce((n, p) => n + p.sets, 0)} sets
                </>
              ) : 'Pick exercises as you go or choose a routine.'}
            </p>
          </div>
        </div>
        <PillButton className="mt-3" onClick={activeSession || planToday ? onStartToday : onStartEmpty}>
          <Play size={18} fill="currentColor" />
          {activeSession ? 'Resume' : planToday ? 'Start workout' : 'Start empty workout'}
        </PillButton>
        {planToday && !activeSession && (
          <button type="button" onClick={onStartEmpty} className="min-h-11 w-full text-sm font-semibold text-muted">
            Start empty workout
          </button>
        )}
      </section>

      <section className="mt-3 [@media(max-height:680px)]:mt-2">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="heading">Routines</h2>
          <button type="button" onClick={() => setBuilder({})} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
            <Plus size={16} /> New routine
          </button>
        </div>
        <div className="divide-y divide-line border-y border-line">
          <Action Icon={Compass} label="Explore routines" onClick={() => navigate('/routines')} />
          {hasPlan && (
            <Action Icon={CalendarDays} label="My plan" detail={settings.program?.name} onClick={() => navigate('/plan')} />
          )}
          <Action
            Icon={CalendarPlus}
            label="Build your plan"
            pro={!settings.isPro}
            onClick={() => (settings.isPro ? navigate('/build') : openPaywall('Build your plan'))}
          />
          <Action Icon={Dumbbell} label="Exercises" detail={String(EXERCISES.length)} onClick={() => navigate('/exercises')} />
        </div>
      </section>

      {custom.length > 0 && (
        <section className="mt-5 space-y-3">
          <h2 className="heading">My routines</h2>
          <div className="divide-y divide-line border-y border-line">
            {custom.map((r) => {
              const names = r.days[0]?.exercises
                .slice(0, 3)
                .map((e) => getExerciseById(e.exerciseId)?.name ?? '')
                .filter(Boolean)
                .join(', ');
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setOpened(r)}
                  className="flex min-h-16 w-full items-center gap-3 py-3 text-left active:bg-surface"
                >
                  <ClipboardList size={20} className="shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{r.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{names}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                </button>
              );
            })}
          </div>
        </section>
      )}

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
          onEdit={
            opened.days.length === 1
              ? (routine) => {
                  setOpened(null);
                  setBuilder({ initial: routine });
                }
              : undefined
          }
          onDelete={(routine) => {
            if (!window.confirm(`Delete "${routine.name}"?`)) return;
            onUpdateSettings({ customRoutines: custom.filter((r) => r.id !== routine.id) });
            setOpened(null);
          }}
        />
      )}

      {builder && (
        <RoutineBuilder
          initial={builder.initial}
          unavailable={settings.unavailableExercises}
          onSave={(routine) => {
            saveCustom(routine);
            setBuilder(null);
          }}
          onStartNow={(routine) => {
            setBuilder(null);
            onStartRoutine(routine, 0);
          }}
          onClose={() => setBuilder(null)}
        />
      )}

      {achOpen && <AchievementsSheet unlocked={achievements} onClose={() => setAchOpen(false)} />}
    </div>
  );
};
