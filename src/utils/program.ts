import { Goal, Program, Routine, TrainingPlan, WeekdayKey } from '../types/fitness';

const WEEKDAYS: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// Weekdays used for 1 to 7 workouts a week (0 = Monday). Rest days are spread out.
const TRAINING_WEEKDAYS: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

/** The usual weekdays for a number of workouts (Sunday off unless it is 7). */
export function defaultWeekdays(count: number): number[] {
  return [...(TRAINING_WEEKDAYS[Math.min(7, Math.max(1, count))] ?? TRAINING_WEEKDAYS[3])];
}

/** Moves a program's workouts onto the chosen weekdays (needs one weekday per workout). */
export function rescheduleProgram(program: Program, weekdays: number[]): Program {
  if (weekdays.length !== program.days.length) return program;
  const schedule: (number | null)[] = Array.from({ length: 7 }, () => null);
  [...weekdays].sort((a, b) => a - b).forEach((weekday, dayIndex) => {
    schedule[weekday] = dayIndex;
  });
  return { ...program, schedule };
}

/** Turns a routine into the person's weekly program, spreading its days over the week. */
export function programFromRoutine(routine: Routine, goal: Goal, weekdays?: number[] | null): Program {
  const count = Math.min(7, Math.max(1, routine.days.length));
  const slots =
    weekdays && weekdays.length === count ? [...weekdays].sort((a, b) => a - b) : TRAINING_WEEKDAYS[count];
  const schedule: (number | null)[] = Array.from({ length: 7 }, () => null);
  slots.forEach((weekday, dayIndex) => {
    schedule[weekday] = dayIndex;
  });
  return {
    id: `program-${routine.id}`,
    name: routine.name,
    goal,
    days: routine.days.slice(0, count).map((d) => ({
      name: d.name,
      exercises: d.exercises.map((e) => ({ ...e })),
    })),
    schedule,
  };
}

export const sessionKeyForDay = (dayIndex: number): string => `day${dayIndex + 1}`;

export interface ProgramPlan {
  plan: TrainingPlan;
  /** Display name for each session key. */
  labels: Record<string, string>;
}

const BLOCK_WEEKS = 4;
const BLOCK_COUNT = 6; // 24 weeks, the longest span the app tracks

/** Extra sets on the first two exercises of every day, block by block. Volume builds, then holds. */
const EXTRA_SETS = [0, 1, 1, 2, 2, 2];
const MAX_SETS = 6;
const MAIN_LIFTS = 2;

const BLOCK_FOCUS = [
  'Learn the movements. Use weights you can control.',
  'One more set on your first two exercises each day.',
  'Same sets. Add weight or a rep whenever the last set felt good.',
  'Two more sets than week 1 on your first two exercises.',
  'Same sets. Keep adding weight when it feels good.',
  'Hold the sets and go for your best lifts.',
];

/** A day for one block: the first exercises get the extra sets of that block. */
function dayForBlock(exercises: Program['days'][number]['exercises'], block: number) {
  const extra = EXTRA_SETS[block] ?? 0;
  return exercises.map((e, i) => ({
    ...e,
    sets: i < MAIN_LIFTS ? Math.min(MAX_SETS, e.sets + extra) : e.sets,
  }));
}

export function programToPlan(program: Program): ProgramPlan {
  const days: TrainingPlan['days'] = {};
  const labels: Record<string, string> = {};
  program.days.forEach((d, i) => {
    const key = sessionKeyForDay(i);
    days[key] = d.exercises.map((e) => ({ ...e }));
    labels[key] = d.name;
  });

  const week_template = {} as Record<WeekdayKey, string>;
  WEEKDAYS.forEach((wd, i) => {
    const dayIndex = program.schedule[i];
    week_template[wd] = dayIndex === null || dayIndex === undefined ? 'rest' : sessionKeyForDay(dayIndex);
  });

  const blocks = Array.from({ length: BLOCK_COUNT }, (_, i) => {
    const blockDays: TrainingPlan['days'] = {};
    program.days.forEach((d, di) => {
      blockDays[sessionKeyForDay(di)] = dayForBlock(d.exercises, i);
    });
    return {
      id: `block${i + 1}`,
      name: `Block ${i + 1}`,
      weeks: [i * BLOCK_WEEKS + 1, (i + 1) * BLOCK_WEEKS] as [number, number],
      days: blockDays,
      focus: BLOCK_FOCUS[i] ?? '',
    };
  });

  return { plan: { blocks, week_template, days }, labels };
}
