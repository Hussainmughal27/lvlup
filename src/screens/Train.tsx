import { ROUTINES, routineIsFree } from '../utils/routines';
import { generateId } from '../storage';
import React, { useState } from 'react';
import { CalendarDays, X, CalendarPlus, ChevronRight, ClipboardList, Clock3, Compass, Dumbbell, Flame, Play, Plus, Trophy } from 'lucide-react';
import { Portal } from '../components/ui/Portal';
import { Sheet } from '../components/ui/Sheet';
import { WeekdayPicker } from '../components/WeekdayPicker';
import { defaultWeekdays, rescheduleProgram } from '../utils/program';
import { Exercises } from './Exercises';
import { ProBadge } from '../components/PaywallSheet';
import { RoutineBuilder } from '../components/RoutineBuilder';
import { RoutineSheet } from '../components/RoutineSheet';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { computeStreak } from '../utils/streak';
import { weekTemplate } from '../utils/schedule';
import { assetUrl } from '../utils/assetUrl';
import { openPaywall } from '../utils/paywall';
import { countDoneSets, estimateSessionMinutes, getWeekDates, getProgramProgress, getSessionPlan, getTodayWeekdayKey, PLAN, sessionLabel } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { navigate } from '../router';
import { AchievementState, Exercise, Routine, UserSettings, WorkoutSession } from '../types/fitness';

interface TrainProps {
  onUseAsProgram: (routine: Routine) => void;
  onSelectExercise: (exercise: Exercise) => void;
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

function routineInfo(routine: Routine) {
  const count = routine.days.reduce((n, day) => n + day.exercises.length, 0);
  return `${count} ${count === 1 ? 'exercise' : 'exercises'} · ${routine.days.length} ${routine.days.length === 1 ? 'day' : 'days'}`;
}

/** The Workout tab: start a workout, then your routines. Everything else is one tap away. */
export const Train: React.FC<TrainProps> = ({
  onUseAsProgram,
  onSelectExercise,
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

  const [library, setLibrary] = useState<Routine | null>(null);
  const [tab, setTab] = useState('Routines');
  const [creating, setCreating] = useState(false);
  const [days, setDays] = useState<number[] | null>(null);
  const now = new Date();
  const hasPlan = settings.program !== null;
  const todayKey = PLAN.week_template[getTodayWeekdayKey(now)];
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const doneToday = sessions.some((s) => s.status === 'completed' && s.date === todayISO);
  const planToday = hasPlan && todayKey !== 'rest' && !doneToday;
  const { weekNumber } = getProgramProgress(settings.startDate, now);
  const planned = planToday ? getSessionPlan(todayKey, weekNumber) : [];

  const progress = activeSession && countDoneSets(activeSession);
  const custom = settings.customRoutines;
  const featured = !activeSession && !planToday ? custom[0] : undefined;
  const title = activeSession ? sessionName(activeSession)
    : planToday ? sessionLabel(todayKey) : featured?.name ?? (doneToday ? 'Train again' : 'Explore routines');
  const program = settings.program;
  const schedule = weekTemplate(settings);
  const buildPlan = () => settings.isPro ? navigate('/build') : openPaywall('Build your plan');
  const startFeatured = () => {
    if (activeSession || planToday) onStartToday();
    else if (featured) setOpened(featured);
    else if (doneToday) onStartEmpty();
    else navigate('/routines');
  };
  const begin = (initial?: Routine) => {
    setCreating(false);
    setBuilder({ initial });
  };
  const saveCustom = (routine: Routine) => {
    const exists = custom.some((r) => r.id === routine.id);
    onUpdateSettings({
      customRoutines: exists ? custom.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...custom],
    });
  };

  return (
    <div className="tab-page px-4">
      <header className="flex min-h-14 items-center justify-between">
        <h1 className="title">Workout</h1>
        <button aria-label="New routine" className="grid size-11 place-items-center" onClick={() => setCreating(true)}><Plus /></button>
      </header>
      <div className="mb-4 flex gap-6 border-b border-line" role="group" aria-label="Workout sections">
        {['Routines', 'Exercises', 'Plans'].map(label => (
          <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}
            className="min-h-11 border-b-2 border-transparent text-sm font-semibold text-muted aria-pressed:border-signal aria-pressed:text-ink">
            {label}
          </button>
        ))}
      </div>
      {tab === 'Routines' && (
        <>
          <button type="button" onClick={startFeatured}
            className="relative flex min-h-36 w-full flex-col justify-end overflow-hidden rounded-xl bg-black p-4 text-left text-white">
            {planToday && !activeSession && <span className="absolute top-3 right-3 z-10 flex items-center gap-1 text-sm font-semibold"><Play size={16} />Start workout</span>}
            <img className="absolute inset-0 h-full w-full object-cover opacity-60" alt="" src={assetUrl('media/routines/full_body.webp')} />
            <span className="relative text-xs font-bold tracking-wider text-signal uppercase">
              {activeSession ? 'In progress' : planToday ? `Today · Week ${weekNumber}` : featured ? 'Saved routine' : 'Quick start'}
            </span>
            <span className="relative mt-1 font-display text-4xl leading-none font-bold [overflow-wrap:anywhere]">{title}</span>
            <span className="relative mt-2 flex items-center gap-1 text-sm">
              {progress ? `${progress.done} of ${progress.total} sets complete` : planToday ? (
                <><Clock3 size={16} />{estimateSessionMinutes(todayKey, settings.restSeconds, weekNumber)} min · {planned.length} exercises · {planned.reduce((n, p) => n + p.sets, 0)} sets</>
              ) : featured ? routineInfo(featured) : doneToday ? 'Pick your first exercise' : 'Find a workout for your equipment'}
            </span>
          </button>
          <button onClick={activeSession ? onStartToday : onStartEmpty}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-elevated text-sm font-semibold">
            {activeSession ? <><Play size={18} />Resume workout</> : <><Plus size={18} />Start empty workout</>}
          </button>
          <div className="mt-3 flex min-h-11 items-center justify-between">
            <h2 className="text-base font-bold">My routines</h2>
            <button onClick={() => setCreating(true)} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent"><Plus size={16} />New</button>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {custom.length === 0 && <p className="py-3 text-sm text-muted">Tap New to save exercises you often do together.</p>}
            {custom.map(r => (
              <button key={r.id} onClick={() => setOpened(r)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
                <Dumbbell size={20} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{r.name}</strong>
                  <span className="block text-xs text-muted">{routineInfo(r)}</span></span>
                <ChevronRight size={16} className="text-muted" />
              </button>
            ))}
          </div>
          <div className="mt-3 flex min-h-11 items-center justify-between">
            <h2 className="text-base font-bold">Explore</h2>
            <button className="min-h-11 text-sm font-semibold text-accent" onClick={() => navigate('/discover')}>All guides</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {ROUTINES.filter(r => r.id === 'ppl' || r.id === 'bodyweight').map(r => (
              <button key={r.id} className="relative flex h-32 items-end overflow-hidden rounded-xl bg-black p-3 text-left"
                onClick={() => routineIsFree(r.id) || settings.isPro ? setLibrary(r) : openPaywall(r.name)}>
                <img alt="" src={assetUrl(`media/routines/${r.id}.webp`)} className="absolute inset-0 h-full w-full object-cover opacity-70" />
                <span className="relative font-display text-2xl font-bold text-white">{r.name}</span>
              </button>
            ))}
          </div>
          {doneToday && featured && <Action Icon={Play} label="Train again" detail="Start empty" onClick={onStartEmpty} />}
          <Action Icon={Compass} label="Routine library" onClick={() => navigate('/routines')} />
          <div className="flex items-center justify-between border-t border-line text-sm">
            <span className="flex items-center gap-2"><Flame size={18} className="text-accent" />Streak · {streak.current}</span>
            <button onClick={() => setAchOpen(true)} className="flex min-h-11 items-center gap-1"><Trophy size={18} className="text-accent" />Achievements · {achievements.length}</button>
          </div>
        </>
      )}
      {tab === 'Exercises' && (
        <>
          <Action Icon={Dumbbell} label="Browse muscle groups" onClick={() => navigate('/exercises')} />
          <Exercises compact embedded unavailable={settings.unavailableExercises} onSelectExercise={onSelectExercise} />
        </>
      )}
      {tab === 'Plans' && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">This week</h2>
            <button className="min-h-11 text-sm font-semibold text-accent" onClick={() => setDays(program
              ? program.schedule.flatMap((d, i) => d === null ? [] : [i])
              : settings.trainWeekdays ?? defaultWeekdays(settings.trainingDays))}>Edit days</button>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {getWeekDates(now).map(({ key, date }) => (
              <div key={key} className="flex min-h-12 items-center gap-3 text-sm">
                <span className="w-16 shrink-0 text-muted">{date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</span>
                <span className="truncate font-semibold">{schedule[key] === 'rest' ? 'Rest day' : program ? sessionLabel(schedule[key]) : 'Training day'}</span>
                {getTodayWeekdayKey(now) === key && <span className="ml-auto text-xs font-bold text-accent">Today</span>}
              </div>
            ))}
            {hasPlan && <Action Icon={CalendarDays} label="My plan" detail={program?.name} onClick={() => navigate('/plan')} />}
            <Action Icon={CalendarPlus} label="Build a plan" pro={!settings.isPro} onClick={buildPlan} />
          </div>
        </>
      )}
      {days && (
        <Portal><Sheet label="Edit days" onClose={() => setDays(null)}>
          <h2 className="heading">Edit days</h2>
          <p className="my-3 text-sm text-muted">{program ? `Choose ${program.days.length} training days to match your plan.` : 'Choose at least two training days.'}</p>
          <WeekdayPicker selected={days} onChange={setDays} />
          <button className="mt-4 min-h-12 w-full rounded-xl bg-signal font-bold text-signal-ink disabled:opacity-50"
            disabled={program ? days.length !== program.days.length : days.length < 2}
            onClick={() => {
              onUpdateSettings({ trainWeekdays: days, trainingDays: days.length, program: program ? rescheduleProgram(program, days) : null });
              setDays(null);
            }}>Save days</button>
        </Sheet></Portal>
      )}
      {creating && (
        <Portal><Sheet label="Build a routine" onClose={() => setCreating(false)}>
          <div className="flex items-center justify-between">
            <h2 className="heading">Build a routine</h2>
            <button aria-label="Close" className="grid size-11 place-items-center" onClick={() => setCreating(false)}><X size={20} /></button>
          </div>
          <p className="mb-3 text-sm text-muted">Choose exercises or start with a saved routine. You can name it and adjust the sets before saving.</p>
          <div className="divide-y divide-line border-t border-line">
            <Action Icon={Plus} label="Choose exercises" onClick={() => begin()} />
            {custom.filter(r => r.days.length === 1).map(r => (
              <Action key={r.id} Icon={Dumbbell} label={`Use ${r.name}`} detail="Make a copy" onClick={() => begin({ ...r, id: 'custom-' + generateId(), name: r.name + ' copy' })} />
            ))}
            <Action Icon={ClipboardList} label="Browse routine library" onClick={() => navigate('/routines')} />
          </div>
        </Sheet></Portal>
      )}
      {library && (
        <RoutineSheet routine={library} restSeconds={settings.restSeconds} unavailable={settings.unavailableExercises}
          onClose={() => setLibrary(null)}
          onStart={(routine, index) => {
            setLibrary(null);
            onStartRoutine(routine, index);
          }}
          onUseAsProgram={routine => {
            setLibrary(null);
            if (settings.isPro) onUseAsProgram(routine);
            else openPaywall('Weekly plan');
          }}
        />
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
