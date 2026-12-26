import { WorkoutSession, XPEvent, MuscleGroup } from '../types/fitness';
import { getExerciseById, getExerciseLoadType } from './planHelpers';
import { XP_PER_PR, XP_PER_WEEK, XP_PER_WORKOUT } from './level';

/** A week counts as "consistent" with this many valid workouts (Mon to Sun). */
export const WEEKLY_TARGET = 4;
/** Only this many PR bonuses are paid per workout. */
export const MAX_PR_PER_WORKOUT = 3;
/** A workout must have this many exercises with at least one real done set. */
export const MIN_EXERCISES = 3;

export function realDoneSets(ex: WorkoutSession['exercises'][number]) {
  return ex.sets.filter((s) => s.done && s.setType !== 'warmup');
}

/**
 * A workout earns XP only if it is a real one: enough exercises, each with at
 * least one finished non-warm-up set. Empty or one-tap sessions earn nothing.
 */
export function isValidWorkout(session: WorkoutSession): boolean {
  if (session.status !== 'completed') return false;
  const count = session.exercises.filter((ex) => realDoneSets(ex).length > 0).length;
  return count >= MIN_EXERCISES;
}

/** Monday of the week that contains this local YYYY-MM-DD date. */
export function weekStartISO(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const back = (dt.getDay() + 6) % 7; // Monday = 0
  dt.setDate(dt.getDate() - back);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
}

/** Best "score" of one exercise inside one session, or 0 if none. */
function exerciseScore(session: WorkoutSession, exerciseId: string): number {
  let best = 0;
  for (const ex of session.exercises) {
    if (ex.exerciseId !== exerciseId) continue;
    const loadType = ex.loadType ?? getExerciseLoadType(getExerciseById(ex.exerciseId));
    for (const s of realDoneSets(ex)) {
      let score = 0;
      if (loadType === 'weight') {
        if (s.weightKg > 0 && s.reps > 0) score = s.weightKg * (1 + s.reps / 30); // est. 1RM
      } else if (loadType === 'bodyweight') {
        // more reps or more added weight both raise the score
        score = s.reps * (1 + Math.max(0, s.weightKg) / 20);
      } else if (loadType === 'assist') {
        // less assistance or more reps both raise the score (assist 0 = 2x)
        score = s.reps * (2 - Math.min(Math.max(s.weightKg, 0), 100) / 100);
      }
      // 'time' exercises have no fair single-number record yet.
      if (score > best) best = score;
    }
  }
  return best;
}

/**
 * Exercises where this session beat everything done before it.
 * The first time an exercise is ever done is NOT a record.
 */
export function computeSessionPRs(
  session: WorkoutSession,
  all: WorkoutSession[]
): string[] {
  const prior = all
    .filter((s) => s.status === 'completed' && s.id !== session.id)
    .filter((s) => (s.finishedAt ?? s.startedAt) < (session.finishedAt ?? session.startedAt));

  const ids = Array.from(new Set(session.exercises.map((e) => e.exerciseId)));
  const prs: string[] = [];
  for (const id of ids) {
    const now = exerciseScore(session, id);
    if (now <= 0) continue;
    let before = 0;
    for (const p of prior) before = Math.max(before, exerciseScore(p, id));
    if (before > 0 && now > before) prs.push(id);
  }
  return prs;
}

export function validWorkoutsInWeek(all: WorkoutSession[], weekStart: string): number {
  return all.filter((s) => isValidWorkout(s) && weekStartISO(s.date) === weekStart).length;
}

/**
 * XP events a finished session should earn. Ids are built from what earned
 * them (session id, or the week), so calling this twice never pays twice.
 */
export function computeSessionEvents(
  session: WorkoutSession,
  all: WorkoutSession[],
  now = Date.now()
): XPEvent[] {
  if (!isValidWorkout(session)) return [];
  const base = { date: session.date, sessionId: session.id, createdAt: now };
  const events: XPEvent[] = [
    { ...base, id: `workout:${session.id}`, kind: 'workout', xp: XP_PER_WORKOUT },
  ];

  for (const exerciseId of computeSessionPRs(session, all).slice(0, MAX_PR_PER_WORKOUT)) {
    events.push({
      ...base,
      id: `pr:${session.id}:${exerciseId}`,
      kind: 'pr',
      xp: XP_PER_PR,
      exerciseId,
    });
  }

  const week = weekStartISO(session.date);
  // Count this session even if the caller's list was loaded before it was saved.
  const withThis = all.some((s) => s.id === session.id) ? all : [...all, session];
  if (validWorkoutsInWeek(withThis, week) >= WEEKLY_TARGET) {
    events.push({ ...base, id: `week:${week}`, kind: 'weekly', xp: XP_PER_WEEK });
  }
  return events;
}

export function totalXP(events: XPEvent[]): number {
  return events.reduce((sum, e) => sum + e.xp, 0);
}

/** Muscle groups trained (valid workouts only) in the week starting at weekStart. */
export function musclesInWeek(all: WorkoutSession[], weekStart: string): Set<MuscleGroup> {
  const out = new Set<MuscleGroup>();
  for (const s of all) {
    if (!isValidWorkout(s) || weekStartISO(s.date) !== weekStart) continue;
    for (const ex of s.exercises) {
      if (realDoneSets(ex).length === 0) continue;
      const muscle = ex.muscle ?? getExerciseById(ex.exerciseId)?.muscle;
      // Cardio is not a muscle group, so it does not count toward "all muscles".
      if (muscle && muscle !== 'cardio') out.add(muscle);
    }
  }
  return out;
}
