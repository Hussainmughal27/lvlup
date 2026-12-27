import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ChevronRight, ClipboardList, Clock3, Dumbbell } from 'lucide-react';
import { navigate } from '../router';
import { Exercise, WeightUnit, WorkoutSession } from '../types/fitness';
import { computeSessionVolumeKg, countDoneSets, formatVolume, estimateSessionMinutes, getExerciseById, getProgramProgress, getSessionPlan, getTodayWeekdayKey, PLAN, sessionLabel } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { ExerciseRow } from './ExerciseRow';

function Elapsed({ start }: { start: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  return <span className="tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>;
}

interface Props {
  onStart: () => void;
  onHistory: () => void;
  today: Date;
  planKey: string | null;
  week: number;
  startDate: string;
  hasHistory: boolean;
  restSeconds: number;
  unit: WeightUnit;
  active?: WorkoutSession;
  completed?: WorkoutSession;
  onExercise: (exercise: Exercise) => void;
  children: React.ReactNode;
}

function NextWorkout({ today, startDate, restSeconds }: Pick<Props, 'today' | 'startDate' | 'restSeconds'>) {
  for (let i = 1; i <= 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const key = PLAN.week_template[getTodayWeekdayKey(date)];
    if (!key || key === 'rest') continue;
    return (
      <button type="button" className="home-row" onClick={() => navigate('/plan')}>
        <Dumbbell size={20} />
        <span className="flex-1">{sessionLabel(key)}</span>
        <span className="text-xs text-muted">
          {i === 1 ? 'Tomorrow' : date.toLocaleDateString('en', { weekday: 'short' })} · {estimateSessionMinutes(key, restSeconds, getProgramProgress(startDate, date).weekNumber)} min
        </span>
        <ChevronRight size={16} />
      </button>
    );
  }
  return null;
}

export function HomeSession({ onStart, onHistory, today, startDate, hasHistory, planKey, week, restSeconds, unit, active, completed, onExercise, children }: Props) {
  const [help, setHelp] = useState(false);
  const unplanned = !planKey && !active;
  const fresh = unplanned && !completed;
  const rest = !active && !fresh && (planKey === 'rest' || !!completed);
  const canStart = active || (planKey && !rest);
  const planned = planKey && !active && !rest ? getSessionPlan(planKey, week) : [];
  const sets = active?.exercises.flatMap(ex => ex.sets) ?? [];
  const rows = active ? active.exercises.map(ex => ({
    id: ex.exerciseId, name: ex.name,
    detail: `${ex.sets.filter(set => set.done).length} / ${ex.sets.length} sets`,
  })) : planned.map(ex => ({ id: ex.exerciseId, name: undefined, detail: `${ex.sets} × ${ex.reps}` }));
  const photo = fresh ? '703012' : rest ? '416717' : '841130';
  const date = today.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const label = active ? 'In progress' : fresh ? 'No plan yet' : rest
    ? completed ? 'Session saved' : 'Recovery' : `Week ${week}`;
  const totalSets = planned.reduce((sum, exercise) => sum + exercise.sets, 0);
  const title = active ? sessionName(active) : fresh ? (hasHistory ? 'Your next workout' : 'Train your way') : rest
    ? completed ? 'Workout complete' : 'Rest day' : sessionLabel(planKey!);

  return (
    <>
      <section className="home-hero relative flex flex-col justify-end overflow-hidden bg-black px-4 py-3 text-white">
        <img alt="" src={`${import.meta.env.BASE_URL}media/home/${photo}.jpg`} className="absolute inset-0 h-full w-full object-cover" />
        <div className="relative">
          <p className="text-xs font-bold tracking-wider text-signal uppercase">{date} &nbsp; / &nbsp; {label}</p>
          <h1 className="mt-1 font-display text-[38px] leading-none font-bold [overflow-wrap:anywhere]">{title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-1 text-sm [overflow-wrap:anywhere]">
            {active ? <><Clock3 size={16} /><Elapsed start={active.startedAt} /> · {sets.filter(s => s.done).length} / {sets.length} sets</>
              : fresh ? 'Choose a routine or pick your first exercise.'
              : rest ? completed ? `${countDoneSets(completed).done} ${countDoneSets(completed).done === 1 ? 'set' : 'sets'} · ${formatVolume(computeSessionVolumeKg(completed), unit)} lifted` : 'No workout scheduled'
              : <><Clock3 size={16} />{estimateSessionMinutes(planKey!, restSeconds, week)} min · {rows.length} {rows.length === 1 ? 'exercise' : 'exercises'} · {totalSets} {totalSets === 1 ? 'set' : 'sets'}</>}
          </div>
        </div>
        {(canStart || hasHistory) && (
          <button className="absolute inset-0 z-10" onClick={canStart ? onStart : onHistory}
            aria-label={active ? "Resume workout" : canStart ? "Start workout" : "Workout history"}>
            <ArrowUpRight size={20} className="absolute right-3 top-3 drop-shadow" />
          </button>
        )}
      </section>
      {children}
      <section className="mt-2">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="heading">{unplanned ? 'Ways to begin' : rest ? 'Up next' : active ? 'Session progress' : 'Session plan'}</h2>
          {planKey && <button type="button" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent" onClick={() => navigate('/plan')}>
            My week <ArrowUpRight size={16} />
          </button>}
        </div>
        {unplanned ? (
          <>
            <button type="button" className="home-row" onClick={() => navigate('/routines')}><ClipboardList size={20} /><span>Try a routine<span className="block text-xs font-medium text-muted">Choose from the library</span></span><ChevronRight className="ml-auto" size={16} /></button>
            <button type="button" className="home-row" onClick={() => navigate('/build')}><CalendarDays size={20} /><span>Build a plan<span className="block text-xs font-medium text-muted">Choose your goal and training days</span></span><ChevronRight className="ml-auto" size={16} /></button>
            <button type="button" className="home-row" aria-expanded={help} onClick={() => setHelp(!help)}><BookOpen size={20} />Learn to log a set<ChevronRight className={help ? 'ml-auto rotate-90' : 'ml-auto'} size={16} /></button>
            {help && <p className="py-3 text-sm text-muted">A set is one group of repetitions. Enter the weight if needed and how many repetitions you did, then tap the check mark. For timed exercises, enter seconds instead.</p>}
          </>
        ) : rest ? (
          <NextWorkout today={today} startDate={startDate} restSeconds={restSeconds} />
        ) : rows.length ? rows.map(({ id, name, detail }, index) => {
          const ex = getExerciseById(id);
          return (
            <ExerciseRow key={index} exercise={ex} name={name ?? ex?.name ?? id} detail={detail} onSelect={onExercise} />
          );
        }) : <p className="text-sm text-muted">{active ? 'Resume to add an exercise.' : 'No exercises scheduled. Check your plan.'}</p>}
      </section>
    </>
  );
}
