import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ChevronRight, ClipboardList, Clock3, Dumbbell } from 'lucide-react';
import { navigate } from '../router';
import { Exercise, WorkoutSession } from '../types/fitness';
import { estimateSessionMinutes, getExerciseById, getProgramProgress, getSessionPlan, getTodayWeekdayKey, PLAN, sessionLabel } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { ExerciseThumbnail } from './ExerciseAnimation';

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
  today: Date;
  planKey: string | null;
  week: number;
  startDate: string;
  hasHistory: boolean;
  restSeconds: number;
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
        <Dumbbell size={18} />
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

export function HomeSession({ today, startDate, hasHistory, planKey, week, restSeconds, active, completed, onExercise, children }: Props) {
  const [help, setHelp] = useState(false);
  const fresh = !planKey && !active;
  const rest = !active && !fresh && (planKey === 'rest' || !!completed);
  const planned = planKey && !active && !rest ? getSessionPlan(planKey, week) : [];
  const sets = active?.exercises.flatMap(ex => ex.sets) ?? [];
  const rows = active ? active.exercises.map(ex => ({
    id: ex.exerciseId, name: ex.name,
    detail: `${ex.sets.filter(set => set.done).length} / ${ex.sets.length} sets`,
  })) : planned.map(ex => ({ id: ex.exerciseId, name: undefined, detail: `${ex.sets} × ${ex.reps}` }));
  const photo = fresh ? '703012' : rest ? '416717' : '841130';
  const label = active ? 'In progress' : fresh ? 'No plan yet' : rest
    ? today.toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' }) : 'Today’s workout';
  const title = active ? sessionName(active) : fresh ? (hasHistory ? 'Your next workout' : 'Your first workout') : rest
    ? completed ? 'Workout complete' : 'Rest day' : sessionLabel(planKey!);

  return (
    <>
      <section className="home-hero relative flex flex-col justify-end overflow-hidden rounded-3xl bg-black p-4 text-white">
        <img alt="" src={`${import.meta.env.BASE_URL}media/home/${photo}.jpg`} className="absolute inset-0 h-full w-full object-cover" />
        <div className="relative">
          <p className="text-xs font-bold tracking-wider text-signal uppercase">{label}</p>
          <h1 className="mt-1 text-4xl font-bold [overflow-wrap:anywhere]">{title}</h1>
          <div className="mt-1 flex items-center gap-1 text-sm">
            {active ? <><Clock3 size={16} /><Elapsed start={active.startedAt} /> · {sets.filter(s => s.done).length} / {sets.length} sets</>
              : fresh ? 'Start with a routine or pick exercises.'
              : rest ? completed ? sessionName(completed) : 'No workout scheduled'
              : <><Clock3 size={16} />{estimateSessionMinutes(planKey!, restSeconds, week)} min · {rows.length} {rows.length === 1 ? 'exercise' : 'exercises'}</>}
          </div>
        </div>
      </section>
      {children}
      <section className="home-lineup">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="heading">{fresh ? 'Ways to begin' : rest ? 'Next workout' : active ? 'Up next' : 'Exercises'}</h2>
          {planKey && <button type="button" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent" onClick={() => navigate('/plan')}>
            View plan <ArrowUpRight size={16} />
          </button>}
        </div>
        {fresh ? (
          <>
            <button type="button" className="home-row" onClick={() => navigate('/routines')}><ClipboardList size={18} />Try a routine<ChevronRight className="ml-auto" size={16} /></button>
            <button type="button" className="home-row" onClick={() => navigate('/build')}><CalendarDays size={18} />Build a plan<ChevronRight className="ml-auto" size={16} /></button>
            <button type="button" className="home-row" aria-expanded={help} onClick={() => setHelp(!help)}><BookOpen size={18} />Learn to log a set<ChevronRight className={help ? 'ml-auto rotate-90' : 'ml-auto'} size={16} /></button>
            {help && <p className="py-3 text-sm text-muted">A set is one group of repetitions. Enter the weight if needed and how many repetitions you did, then tap the check mark. For timed exercises, enter seconds instead.</p>}
          </>
        ) : rest ? (
          <>
            <NextWorkout today={today} startDate={startDate} restSeconds={restSeconds} />
            <p className="border-t border-line py-4 text-sm text-muted">Start a workout today if your plans change. Your schedule will stay the same.</p>
          </>
        ) : rows.length ? rows.map(({ id, name, detail }, index) => {
          const ex = getExerciseById(id);
          return (
            <button type="button" key={index} className="home-row exercise-row" disabled={!ex} onClick={() => ex && onExercise(ex)}>
              <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-surface"><ExerciseThumbnail src={ex?.media?.frames?.[0]} /></span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{name ?? ex?.name ?? id}</span>
              <span className="text-xs font-medium text-muted">{detail}</span>
              {ex && <ChevronRight size={14} />}
            </button>
          );
        }) : <p className="text-sm text-muted">{active ? 'Resume to add an exercise.' : 'No exercises scheduled. Check your plan.'}</p>}
      </section>
    </>
  );
}
