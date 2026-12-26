import { MuscleGroup, WorkoutSession } from '../types/fitness';
import { getExerciseById } from './planHelpers';
import { realDoneSets } from './xp';

export function finishStats(session: WorkoutSession) {
  const muscles = new Set<MuscleGroup>();
  let sets = 0;
  for (const log of session.exercises) {
    const completed = realDoneSets(log);
    if (!completed.length) continue;
    sets += completed.length;
    const group = log.muscle ?? getExerciseById(log.exerciseId)?.muscle;
    if (group && group !== 'cardio') muscles.add(group);
  }
  const elapsed = Math.max(0, Math.floor(((session.finishedAt ?? session.startedAt) - session.startedAt) / 1000));
  const parts = [Math.floor(elapsed / 60) % 60, elapsed % 60];
  if (elapsed >= 3600) parts.unshift(Math.floor(elapsed / 3600));
  const duration = parts.map(n => String(n).padStart(2, '0')).join(':');
  return { muscles, sets, duration };
}
