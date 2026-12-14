import React from 'react';
import { ChevronRight } from 'lucide-react';
import { t } from '../i18n';
import { Exercise } from '../types/fitness';

interface ExerciseCardProps {
    exercise: Exercise;
    prescription?: { sets: number; reps: string };
    onSelect?: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
    exercise,
    prescription,
    onSelect,
}) => {
    return (
        <button
            type="button"
            onClick={() => onSelect?.(exercise)}
            className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors active:bg-elevated"
        >
            {exercise.media?.frames?.[0] && (
                <img
                    src={exercise.media.frames[0]}
                    alt=""
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-xl bg-elevated object-cover"
                />
            )}
            <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[15px] leading-tight font-bold text-ink">
                    {exercise.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <span className="font-semibold text-ink">
                        {t(`muscles.${exercise.muscle}`)}
                    </span>
                    <span>•</span>
                    <span>{t(`equipment.${exercise.equipment}`)}</span>
                </div>
            </div>

            {prescription ? (
                <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-xl bg-bg px-3 py-1.5 font-mono text-xs font-bold text-ink">
                        {prescription.sets} × {prescription.reps}
                    </span>
                    {onSelect && <ChevronRight className="h-4 w-4 text-muted" />}
                </div>
            ) : (
                <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
            )}
        </button>
    );
};