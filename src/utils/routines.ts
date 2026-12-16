import routineData from '../data/routines.json';
import { Routine } from '../types/fitness';
import { getExerciseById } from './planHelpers';
import { FREE_ROUTINE_COUNT } from './pro';

export const ROUTINES = routineData as unknown as Routine[];

/** The first FREE_ROUTINE_COUNT routines in routines.json are free. Reorder that file to change which. */
export function routineIsFree(id: string): boolean {
  const i = ROUTINES.findIndex((r) => r.id === id);
  return i >= 0 && i < FREE_ROUTINE_COUNT;
}

/** A photo for a routine: the first exercise in it that has one. */
export function routineCover(routine: Routine): string | undefined {
  for (const day of routine.days) {
    for (const e of day.exercises) {
      const frame = getExerciseById(e.exerciseId)?.media?.frames?.[0];
      if (frame) return frame;
    }
  }
  return undefined;
}
