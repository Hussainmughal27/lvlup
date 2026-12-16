import { WeightUnit, WorkoutSession } from '../types/fitness';
import { sessionName } from './sessionName';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatDurationMinutes,
  formatVolume,
  formatWeight,
  getExerciseById,
  getExerciseLoadType,
} from './planHelpers';
import { canvasToBlob, drawShareCard, ShareCardData } from './shareCard';

const MAX_LINES = 5;

function readColor(name: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

/** The heaviest (or longest, or most reps) finished set of an exercise, as short text. */
function bestSetText(session: WorkoutSession, index: number, unit: WeightUnit): string | null {
  const log = session.exercises[index];
  const done = log.sets.filter((s) => s.done);
  if (done.length === 0) return null;
  const ex = getExerciseById(log.exerciseId);
  const loadType = log.loadType ?? getExerciseLoadType(ex);
  if (loadType === 'time') {
    const top = done.reduce((a, b) => (b.reps > a.reps ? b : a));
    return `${top.reps}s`;
  }
  if (loadType === 'bodyweight') {
    const top = done.reduce((a, b) => (b.weightKg > a.weightKg || (b.weightKg === a.weightKg && b.reps > a.reps) ? b : a));
    return top.weightKg > 0 ? `+${formatWeight(top.weightKg, unit)} × ${top.reps}` : `${top.reps} reps`;
  }
  const top = done.reduce((a, b) => (b.weightKg > a.weightKg || (b.weightKg === a.weightKg && b.reps > a.reps) ? b : a));
  return `${formatWeight(top.weightKg, unit)} × ${top.reps}`;
}

export function buildShareData(session: WorkoutSession, unit: WeightUnit): ShareCardData {
  const lines: { name: string; best: string }[] = [];
  let skipped = 0;
  session.exercises.forEach((log, i) => {
    const best = bestSetText(session, i, unit);
    if (!best) return;
    if (lines.length < MAX_LINES) {
      lines.push({ name: log.name ?? getExerciseById(log.exerciseId)?.name ?? log.exerciseId, best });
    } else {
      skipped += 1;
    }
  });
  const when = new Date(session.finishedAt ?? session.startedAt);
  return {
    title: sessionName(session),
    dateLabel: when.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    sets: String(countDoneSets(session).done),
    volume: formatVolume(computeSessionVolumeKg(session), unit),
    duration: formatDurationMinutes(session.startedAt, session.finishedAt),
    lines,
    more: skipped,
    accent: readColor('--color-accent', '#f2994a'),
    accentInk: readColor('--color-accent-ink', '#0a0a0b'),
  };
}

export type ShareResult = 'shared' | 'saved' | 'cancelled';

/** Opens the phone's share sheet with the picture. Where that is not possible, downloads it instead. */
export async function shareWorkout(session: WorkoutSession, unit: WeightUnit): Promise<ShareResult> {
  const canvas = document.createElement('canvas');
  drawShareCard(canvas, buildShareData(session, unit));
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], 'atrova-workout.png', { type: 'image/png' });

  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My workout' });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Any other failure: fall through to the download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'atrova-workout.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}
