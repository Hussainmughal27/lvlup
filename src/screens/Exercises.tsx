import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ExerciseCard } from '../components/ExerciseCard';
import { t } from '../i18n';
import { Exercise, MuscleGroup } from '../types/fitness';
import { EXERCISES } from '../utils/planHelpers';

interface ExercisesProps {
    onSelectExercise: (exercise: Exercise) => void;
    unavailable: string[];
    /** Inside the Workout tab: no page title or outer padding. */
    embedded?: boolean;
}

const MUSCLE_FILTERS: ('all' | MuscleGroup)[] = [
    'all',
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'quads',
    'hamstrings',
    'glutes',
    'calves',
    'core',
    'cardio',
];

export const Exercises: React.FC<ExercisesProps> = ({ onSelectExercise, unavailable, embedded = false }) => {
    const [query, setQuery] = useState('');
    const [selectedMuscle, setSelectedMuscle] = useState<'all' | MuscleGroup>('all');
    const [hideMissing, setHideMissing] = useState(true);

    const filteredExercises = useMemo(() => {
        const q = query.trim().toLowerCase();
        return EXERCISES.filter((ex) => {
            const matchesMuscle =
                selectedMuscle === 'all' || ex.muscle === selectedMuscle;
            if (hideMissing && unavailable.includes(ex.id)) return false;
            const matchesQuery =
                !q ||
                ex.name.toLowerCase().includes(q) ||
                ex.equipment.toLowerCase().includes(q) ||
                ex.muscle.toLowerCase().includes(q);
            return matchesMuscle && matchesQuery;
        });
    }, [query, selectedMuscle, hideMissing, unavailable]);

    return (
        <div className={embedded ? 'space-y-4' : 'space-y-4 px-4 pt-4 pb-28'}>
            {!embedded && (
                <h1 className="text-2xl font-black text-ink">
                    {t('exercises.title')}
                </h1>
            )}

            {/* Search Input */}
            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('exercises.searchPlaceholder')}
                    className="min-h-[48px] w-full rounded-2xl border border-line bg-surface pr-11 pl-10 text-sm text-ink placeholder-muted focus:border-accent focus:outline-none"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label={t('exercises.close')}
                        className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Muscle Filter Chips */}
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {MUSCLE_FILTERS.map((muscle) => {
                    const isActive = selectedMuscle === muscle;
                    return (
                        <button
                            key={muscle}
                            type="button"
                            onClick={() => setSelectedMuscle(muscle)}
                            className={`min-h-[48px] shrink-0 rounded-xl border px-3.5 text-xs font-bold transition-colors ${isActive
                                    ? 'border-accent bg-accent text-accent-ink'
                                    : 'soft-glass text-ink'
                                }`}
                        >
                            {muscle === 'all'
                                ? t('exercises.allFilter')
                                : t(`muscles.${muscle}`)}
                        </button>
                    );
                })}
            </div>

            {unavailable.length > 0 && (
                <button
                    type="button"
                    onClick={() => setHideMissing((v) => !v)}
                    className="min-h-[40px] w-full rounded-xl border border-line bg-surface text-xs font-bold text-muted"
                >
                    {hideMissing
                        ? `Hiding ${unavailable.length} not at my gym. Tap to show all`
                        : 'Showing all exercises. Tap to hide ones my gym does not have'}
                </button>
            )}

            {/* Exercise List */}
            {filteredExercises.length === 0 ? (
                <div className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
                    {t('exercises.noResults')}
                </div>
            ) : (
                <div className="space-y-2.5">
                    {filteredExercises.map((ex) => (
                        <ExerciseCard
                            key={ex.id}
                            exercise={ex}
                            onSelect={onSelectExercise}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
