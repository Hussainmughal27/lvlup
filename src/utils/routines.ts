import routineData from '../data/routines.json';
import { Routine } from '../types/fitness';
import { getExerciseById } from './planHelpers';
import { FREE_ROUTINE_COUNT } from './pro';
import { assetUrl } from './assetUrl';

export const ROUTINES = routineData as unknown as Routine[];

/** The first FREE_ROUTINE_COUNT routines in routines.json are free. Reorder that file to change which. */
export function routineIsFree(id: string): boolean {
  const i = ROUTINES.findIndex((r) => r.id === id);
  return i >= 0 && i < FREE_ROUTINE_COUNT;
}

export type TrainPhoto = 'push' | 'pull' | 'legs' | 'upper' | 'full' | 'conditioning';

export const trainPhoto = (name: TrainPhoto): string => assetUrl(`images/routines/${name}.webp`);

// The six free routines each have their own training photo
const ROUTINE_PHOTO: Record<string, TrainPhoto> = {
  ppl: 'push',
  upper_lower: 'upper',
  full_body: 'full',
  five_day: 'pull',
  bodyweight: 'conditioning',
  glute: 'legs',
};

/** Which photo fits a session name or key such as "push_a", "Pull B", "Legs", "Upper". */
export function photoForSession(keyOrName: string): TrainPhoto {
  const k = keyOrName.toLowerCase();
  if (k.includes('pull')) return 'pull';
  if (k.includes('push')) return 'push';
  if (/leg|lower|glute|squat/.test(k)) return 'legs';
  if (k.includes('upper')) return 'upper';
  return 'full';
}

/** A photo for a routine: its own training photo, else the first exercise in it that has one. */
export function routineCover(routine: Routine): string | undefined {
  const own = ROUTINE_PHOTO[routine.id];
  if (own) return trainPhoto(own);
  for (const day of routine.days) {
    for (const e of day.exercises) {
      const frame = getExerciseById(e.exerciseId)?.media?.frames?.[0];
      if (frame) return frame;
    }
  }
  return undefined;
}
