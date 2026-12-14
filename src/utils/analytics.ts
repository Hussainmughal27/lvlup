import { MuscleGroup, WorkoutSession } from '../types/fitness';
import { computeSessionVolumeKg } from './planHelpers';

export type RangeId = 'week' | 'month' | 'year' | 'all';
export const RANGES: { id: RangeId; label: string; days: number }[] = [
  { id: 'week', label: 'Week', days: 7 },
  { id: 'month', label: 'Month', days: 30 },
  { id: 'year', label: 'Year', days: 365 },
  { id: 'all', label: 'All-time', days: Infinity },
];

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
export const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Monday 00:00 of the week that contains `d`. */
export function weekStart(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7));
  return out;
}

export const doneSets = (s: WorkoutSession) =>
  s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);

const completed = (sessions: WorkoutSession[]) => sessions.filter((s) => s.status === 'completed');

export function inRange(sessions: WorkoutSession[], range: RangeId, today = new Date()): WorkoutSession[] {
  const days = RANGES.find((r) => r.id === range)?.days ?? Infinity;
  const done = completed(sessions);
  if (days === Infinity) return done;
  const from = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - (days - 1) * DAY;
  return done.filter((s) => parse(s.date).getTime() >= from);
}

/** Radar axes. Arms and legs are grouped so six axes read clearly. */
export const RADAR_AXES: { id: string; label: string; muscles: MuscleGroup[] }[] = [
  { id: 'chest', label: 'Chest', muscles: ['chest'] },
  { id: 'shoulders', label: 'Shoulders', muscles: ['shoulders'] },
  { id: 'arms', label: 'Arms', muscles: ['biceps', 'triceps'] },
  { id: 'back', label: 'Back', muscles: ['back'] },
  { id: 'core', label: 'Core', muscles: ['core'] },
  { id: 'legs', label: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves'] },
];

/** Share of completed sets per axis, in percent. All zero when there is no data. */
export function muscleShare(sessions: WorkoutSession[]): { id: string; label: string; pct: number; sets: number }[] {
  const counts = RADAR_AXES.map((a) => ({ ...a, sets: 0 }));
  for (const s of sessions) {
    for (const e of s.exercises) {
      const axis = counts.find((a) => e.muscle && a.muscles.includes(e.muscle));
      if (axis) axis.sets += e.sets.filter((x) => x.done).length;
    }
  }
  const total = counts.reduce((n, a) => n + a.sets, 0);
  return counts.map((a) => ({ id: a.id, label: a.label, sets: a.sets, pct: total ? Math.round((a.sets / total) * 100) : 0 }));
}

/** Training volume (kg) for the last `weeks` calendar weeks, oldest first. */
export function weeklyVolume(sessions: WorkoutSession[], weeks = 8, today = new Date()) {
  const start = weekStart(today);
  const out: { label: string; kg: number; start: string }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const from = new Date(start.getFullYear(), start.getMonth(), start.getDate() - i * 7);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
    const kg = completed(sessions)
      .filter((s) => {
        const t = parse(s.date).getTime();
        return t >= from.getTime() && t < to.getTime();
      })
      .reduce((n, s) => n + computeSessionVolumeKg(s), 0);
    out.push({ label: `${from.getDate()}/${from.getMonth() + 1}`, kg: Math.round(kg), start: isoOf(from) });
  }
  return out;
}

/** Sets done per day for the current Mon-Sun week. */
export function thisWeek(sessions: WorkoutSession[], today = new Date()) {
  const start = weekStart(today);
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return names.map((name, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = isoOf(d);
    const sets = completed(sessions)
      .filter((s) => s.date === iso)
      .reduce((n, s) => n + doneSets(s), 0);
    return { name, iso, sets, isToday: iso === isoOf(today), isFuture: d.getTime() > today.getTime() };
  });
}

/** Heatmap grid: `weeks` columns (Mon-Sun rows), level 0-4 by sets done. */
export function heatmap(sessions: WorkoutSession[], weeks = 16, today = new Date()) {
  const start = weekStart(today);
  const bySets = new Map<string, number>();
  for (const s of completed(sessions)) bySets.set(s.date, (bySets.get(s.date) ?? 0) + doneSets(s));
  const cols: { iso: string; sets: number; level: 0 | 1 | 2 | 3 | 4; future: boolean }[][] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() - w * 7 + d);
      const iso = isoOf(day);
      const sets = bySets.get(iso) ?? 0;
      const level = (sets === 0 ? 0 : sets < 8 ? 1 : sets < 14 ? 2 : sets < 20 ? 3 : 4) as 0 | 1 | 2 | 3 | 4;
      col.push({ iso, sets, level, future: day.getTime() > today.getTime() });
    }
    cols.push(col);
  }
  return cols;
}
