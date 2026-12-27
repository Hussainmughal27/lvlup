import exercisesData from '../data/exercises.json';
import mediaData from '../data/exercise-media.json';
import planData from '../data/plan.json';
import { assetUrl } from './assetUrl';
import { t } from '../i18n';
import {
  Exercise,
  ExerciseBest,
  LoadType,
  MuscleGroup,
  SetLog,
  PlannedExercise,
  TrainingBlock,
  TrainingPlan,
  WeekdayKey,
  WeightUnit,
  WorkoutSession,
} from '../types/fitness';

interface MediaEntry {
  frames?: string[];
  video?: string;
  poster?: string;
  instructions?: string[];
}

const MEDIA = mediaData as unknown as Record<string, MediaEntry>;

export const EXERCISES: Exercise[] = (
  exercisesData as unknown as Exercise[]
).map((ex) => {
  const entry = MEDIA[ex.id];
  const frames = (entry?.frames?.filter(Boolean) ?? []).map((f) => assetUrl(f));
  return {
    ...ex,
    media: frames.length > 0 ? {
      frames,
      video: entry?.video && assetUrl(entry.video),
      poster: entry?.poster && assetUrl(entry.poster),
    } : null,
    instructions: entry?.instructions?.length ? entry.instructions : undefined,
  };
});
const DEFAULT_PLAN = planData as unknown as TrainingPlan;

/**
 * The plan the app is following. It is the built-in program until the person has their own,
 * so every screen reads it from here. Set it with setActivePlan.
 */
export let PLAN: TrainingPlan = DEFAULT_PLAN;
let sessionLabels: Record<string, string> = {};

export function setActivePlan(plan: TrainingPlan | null, labels: Record<string, string> = {}): void {
  PLAN = plan ?? DEFAULT_PLAN;
  sessionLabels = plan ? labels : {};
}

/** Name of a session in the active plan, for example "Push A" or "Glutes and Hamstrings". */
export function sessionLabel(sessionKey: string): string {
  return sessionLabels[sessionKey] ?? t(`sessions.${sessionKey}`);
}

const exerciseMap = new Map<string, Exercise>(
  EXERCISES.map((ex) => [ex.id, ex])
);

export function getExerciseById(id: string): Exercise | undefined {
  return exerciseMap.get(id);
}

export function getExerciseLoadType(exercise?: Exercise): LoadType {
  return exercise?.loadType ?? 'weight';
}

export interface ParsedRepTarget {
  min: number;
  max: number;
  isTime?: boolean;
}

export function parseRepTarget(str: string): ParsedRepTarget {
  const trimmed = str.trim().toLowerCase();
  const isTime = /\d+\s*s\b/.test(trimmed);
  const rangeMatch = trimmed.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    return isTime ? { min, max, isTime: true } : { min, max };
  }
  const singleMatch = trimmed.match(/(\d+)/);
  if (singleMatch) {
    const val = Number(singleMatch[1]);
    return isTime ? { min: val, max: val, isTime: true } : { min: val, max: val };
  }
  return { min: 8, max: 12 };
}

const LOWER_BODY_MUSCLES: MuscleGroup[] = [
  'quads',
  'hamstrings',
  'glutes',
  'calves',
];

export function getWeightIncrementKg(muscle: MuscleGroup): number {
  return LOWER_BODY_MUSCLES.includes(muscle) ? 5 : 2.5;
}

export function computeSessionVolumeKg(session: WorkoutSession): number {
  let total = 0;
  for (const exLog of session.exercises) {
    const ex = getExerciseById(exLog.exerciseId);
    const loadType = exLog.loadType ?? getExerciseLoadType(ex);
    // Bodyweight moves only add to volume when extra weight was used.
    if (loadType !== 'weight' && loadType !== 'bodyweight') continue;
    for (const set of exLog.sets) {
      if (set.done && set.setType !== 'warmup') {
        total += set.weightKg * set.reps;
      }
    }
  }
  return Math.round(total * 10) / 10;
}

const KG_TO_LBS = 2.20462;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  return unit === 'lbs' ? round1(kg * KG_TO_LBS) : round1(kg);
}

export function fromDisplayWeight(value: number, unit: WeightUnit): number {
  return unit === 'lbs' ? round1(value / KG_TO_LBS) : round1(value);
}

export function weightStep(unit: WeightUnit): number {
  return unit === 'lbs' ? 5 : 2.5;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${toDisplayWeight(kg, unit)} ${unit}`;
}

export function formatVolume(kg: number, unit: WeightUnit): string {
  const val = unit === 'lbs' ? Math.round(kg * KG_TO_LBS) : Math.round(kg * 10) / 10;
  return `${val} ${unit}`;
}

export function isSetPR(
  set: SetLog,
  best: ExerciseBest | null,
  loadType: LoadType
): boolean {
  if (!best || !set.done || set.setType === 'warmup' || set.reps <= 0) return false;
  if (loadType === 'weight') {
    if (set.weightKg <= 0) return false;
    const e1rm = set.weightKg * (1 + set.reps / 30);
    return set.weightKg > best.maxWeightKg || e1rm > best.maxEstimated1RM + 0.1;
  }
  if (loadType === 'assist') {
    return (
      best.minAssistKg !== null &&
      (set.weightKg < best.minAssistKg ||
        (set.weightKg === best.minAssistKg && set.reps > best.maxReps))
    );
  }
  if (loadType === 'bodyweight') {
    // Extra weight (belt, vest) counts: more weight, or same weight and more reps.
    return (
      (set.weightKg > best.maxWeightKg) ||
      (set.reps > best.maxReps && set.weightKg >= best.maxWeightKg)
    );
  }
  return set.reps > best.maxReps;
}

export function countDoneSets(session: WorkoutSession): {
  done: number;
  total: number;
} {
  let done = 0;
  let total = 0;
  for (const exLog of session.exercises) {
    for (const set of exLog.sets) {
      total += 1;
      if (set.done) done += 1;
    }
  }
  return { done, total };
}

export function formatDurationMinutes(
  startedAt: number,
  finishedAt?: number
): string {
  const end = finishedAt ?? Date.now();
  const mins = Math.max(1, Math.round((end - startedAt) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const WEEKDAY_ORDER: WeekdayKey[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
];

export function getTodayWeekdayKey(date = new Date()): WeekdayKey {
  const map: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[date.getDay()];
}

export function formatDisplayDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export interface ProgramProgressInfo {
  weekNumber: number;
  isPreStart: boolean;
  currentBlock: TrainingBlock;
}

export function getProgramProgress(
  startDateISO: string,
  today = new Date()
): ProgramProgressInfo {
  const [y, m, d] = startDateISO.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const current = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.floor((current.getTime() - start.getTime()) / msPerDay);

  if (diffDays < 0) {
    return {
      weekNumber: 1,
      isPreStart: true,
      currentBlock: PLAN.blocks[0],
    };
  }

  const rawWeek = Math.floor(diffDays / 7) + 1;
  const clampedWeek = Math.min(Math.max(rawWeek, 1), 24);

  const matchedBlock =
    PLAN.blocks.find(
      (b) => clampedWeek >= b.weeks[0] && clampedWeek <= b.weeks[1]
    ) ?? PLAN.blocks[0];

  return {
    weekNumber: rawWeek,
    isPreStart: false,
    currentBlock: matchedBlock,
  };
}
export function getSessionKeys(): string[] {
  return Object.keys(PLAN.days);
}

const clampWeek = (week: number): number => Math.min(Math.max(week, 1), 24);

export function getBlockForWeek(week: number): TrainingBlock {
  const w = clampWeek(week);
  return PLAN.blocks.find((b) => w >= b.weeks[0] && w <= b.weeks[1]) ?? PLAN.blocks[0];
}

/** Sessions of a block (blocks without their own days use the default plan). */
export function getBlockDays(block: TrainingBlock): Record<string, PlannedExercise[]> {
  return block.days ?? PLAN.days;
}

/** The last week of every block is a deload: easier, so the body can recover. */
export function isDeloadWeek(week: number): boolean {
  const w = clampWeek(week);
  return w === getBlockForWeek(w).weeks[1];
}

/** What to do for a session in a given week (half the sets in a deload week). */
export function getSessionPlan(sessionKey: string, week: number): PlannedExercise[] {
  const base = getBlockDays(getBlockForWeek(week))[sessionKey] ?? [];
  if (!isDeloadWeek(week)) return base;
  return base.map((item) => ({ ...item, sets: Math.max(1, Math.round(item.sets / 2)) }));
}

/** About 10% lighter, rounded to the nearest 2.5 kg. */
export function deloadWeightKg(kg: number): number {
  return Math.round((kg * 0.9) / 2.5) * 2.5;
}

export function countPlannedSets(sessionKey: string, week = 1): number {
  return getSessionPlan(sessionKey, week).reduce((acc, item) => acc + item.sets, 0);
}

/** Rough duration: ~45s of work per set plus the rest timer, rounded to 5 min. */
export function estimateSessionMinutes(
  sessionKey: string,
  restSeconds: number,
  week = 1
): number {
  const seconds = countPlannedSets(sessionKey, week) * (45 + restSeconds);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

function toISO(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export interface WeekDay {
  key: WeekdayKey;
  date: Date;
  iso: string;
}

/** The 7 days (Mon to Sun) of the week that contains `ref`. */
export function getWeekDates(ref = new Date()): WeekDay[] {
  const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return WEEKDAY_ORDER.map((key, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return { key, date, iso: toISO(date) };
  });
}
