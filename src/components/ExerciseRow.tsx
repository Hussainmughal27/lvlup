import { ChevronRight } from 'lucide-react';
import { Exercise } from '../types/fitness';
import { ExerciseThumbnail } from './ExerciseAnimation';

interface ExerciseRowProps {
  exercise?: Exercise;
  name: string;
  detail: string;
  onSelect: (exercise: Exercise) => void;
}

export function ExerciseRow({ exercise, name, detail, onSelect }: ExerciseRowProps) {
  return (
    <button type="button" disabled={!exercise} onClick={() => exercise && onSelect(exercise)}
      className="exercise-row flex w-full items-center gap-2 border-t border-line py-1 text-left text-sm font-semibold active:bg-surface">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
        <ExerciseThumbnail src={exercise?.media?.frames?.[0]} />
      </span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{name}</span>
      <span className="max-w-[32%] text-right text-xs font-medium text-muted [overflow-wrap:anywhere]">{detail}</span>
      {exercise && <ChevronRight size={16} className="shrink-0 text-muted" />}
    </button>
  );
}
