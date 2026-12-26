import React, { useState } from 'react';
import { ChevronRight, Compass, Dumbbell, Plus, Sparkles, Trophy } from 'lucide-react';
import { PillButton } from '../components/ui/PillButton';
import { ProBadge } from '../components/PaywallSheet';
import { RoutineBuilder } from '../components/RoutineBuilder';
import { RoutineSheet } from '../components/RoutineSheet';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { Flame } from '../components/Flame';
import { computeStreak, flameTier } from '../utils/streak';
import { weekTemplate } from '../utils/schedule';
import { photoForSession, trainPhoto } from '../utils/routines';
import { openPaywall } from '../utils/paywall';
import { getExerciseById, getProgramProgress, getSessionPlan, getTodayWeekdayKey, EXERCISES, PLAN, sessionLabel } from '../utils/planHelpers';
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
  onClick: () => void;
}> = ({ Icon, label, pro, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="soft-glass relative flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border px-1.5 text-center active:scale-[0.97]"
  >
    {pro && <ProBadge className="absolute top-2 right-2" />}
    <Icon className="h-6 w-6 text-accent" strokeWidth={2.2} />
    <span className="text-[13px] leading-tight font-bold">{label}</span>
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
  const lit = streak.current > 0 && streak.status !== 'broken';

  const now = new Date();
  const hasPlan = settings.program !== null;
  const todayKey = PLAN.week_template[getTodayWeekdayKey(now)];
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const doneToday = sessions.some((s) => s.status === 'completed' && s.date === todayISO);
  const planToday = hasPlan && todayKey !== 'rest' && !doneToday;
  const { weekNumber } = getProgramProgress(settings.startDate, now);
  const planned = planToday ? getSessionPlan(todayKey, weekNumber) : [];

  const custom = settings.customRoutines;
  const saveCustom = (routine: Routine) => {
    const exists = custom.some((r) => r.id === routine.id);
    onUpdateSettings({
      customRoutines: exists ? custom.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...custom],
    });
  };

  return (
    <div className="space-y-5 px-4 pt-5 tab-page">
      <div className="flex items-center justify-between">
        <h1 className="title">Workout</h1>
        <div className="flex items-center gap-4">
          <span className="flex min-h-10 items-center gap-1" aria-label={`Streak: ${streak.current} days`}>
            <Flame tier={flameTier(streak.current, lit)} className="h-6 w-5" />
            <span className="font-mono text-[15px] font-extrabold">{streak.current}</span>
          </span>
          <button
            type="button"
            onClick={() => setAchOpen(true)}
            aria-label="Achievements"
            className="flex min-h-10 items-center gap-1.5"
          >
            <Trophy className="h-5 w-5 text-accent" strokeWidth={2.2} />
            <span className="font-mono text-[15px] font-extrabold">
              {achievements.length}
            </span>
          </button>
        </div>
      </div>

      {/* Start: the photo of what you are about to train */}
      <section className="glass-photo relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-3xl">
        <img
          src={trainPhoto(planToday ? photoForSession(`${todayKey} ${sessionLabel(todayKey)}`) : 'full')}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
          style={{ objectPosition: '50% 30%' }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20" />
        <div className="relative space-y-3 p-5 text-white">
          {activeSession ? (
            <>
              <div>
                <p className="text-xs font-bold tracking-wider text-white/80 uppercase">In progress</p>
                <h2 className="title mt-1 text-white">{sessionName(activeSession)}</h2>
              </div>
              <PillButton onClick={onStartToday}>Resume</PillButton>
            </>
          ) : planToday ? (
            <>
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">Today · Week {weekNumber}</p>
                <h2 className="title mt-1 text-white">{sessionLabel(todayKey)}</h2>
                <p className="mt-1 text-sm text-white/75">
                  {planned.length} exercises · {planned.reduce((n, p) => n + p.sets, 0)} sets
                </p>
              </div>
              <PillButton onClick={onStartToday}>Start Today</PillButton>
              <button
                type="button"
                onClick={onStartEmpty}
                className="mx-auto block min-h-10 text-sm font-semibold text-white/75 underline-offset-4 active:text-white"
              >
                Start empty workout
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">Quick start</p>
                <h2 className="title mt-1 text-white">{doneToday ? 'Train again' : 'Ready to train?'}</h2>
              </div>
              <PillButton onClick={onStartEmpty}>Start empty workout</PillButton>
            </>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="heading">Routines</h2>
        <div className="grid grid-cols-3 gap-3">
          <Action Icon={Plus} label="New routine" onClick={() => setBuilder({})} />
          <Action Icon={Compass} label="Explore routines" onClick={() => navigate('/routines')} />
          <Action
            Icon={Sparkles}
            label="Build your plan"
            pro={!settings.isPro}
            onClick={() => (settings.isPro ? navigate('/build') : openPaywall('Build your plan'))}
          />
        </div>
      </section>

      {custom.length > 0 && (
        <section className="space-y-3">
          <h2 className="heading">My routines</h2>
          <div className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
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
                  className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated"
                >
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

      <section className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
        {hasPlan && (
          <button
            type="button"
            onClick={() => navigate('/plan')}
            className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-elevated"
          >
            <Dumbbell className="h-5 w-5 shrink-0 text-muted" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">My plan · {settings.program?.name}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/exercises')}
          className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-elevated"
        >
          <Dumbbell className="h-5 w-5 shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">Exercises</span>
          <span className="shrink-0 font-mono text-xs text-muted">{EXERCISES.length}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
        </button>
      </section>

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
