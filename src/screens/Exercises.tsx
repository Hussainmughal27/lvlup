import { ExerciseRow } from '../components/ExerciseRow';
import { ExerciseThumbnail } from '../components/ExerciseAnimation';
import React, { useMemo, useState } from 'react';
import { Activity, ArrowLeft, Search, X } from 'lucide-react';
import { t } from '../i18n';
import { Exercise, MuscleGroup } from '../types/fitness';
import { EXERCISES } from '../utils/planHelpers';

interface ExercisesProps {
    onSelectExercise: (exercise: Exercise) => void;
    unavailable: string[];
    /** Inside the Explore tab: no page title or outer padding. */
    embedded?: boolean;
    compact?: boolean;
}

interface Category {
    id: string;
    label: string;
    muscles: MuscleGroup[];
    /** Exercise whose illustration is the cover */
    cover: string;
}

const CATEGORIES: Category[] = [
    { id: 'chest', label: 'Chest', muscles: ['chest'], cover: 'incline_dumbbell_press' },
    { id: 'back', label: 'Back', muscles: ['back'], cover: 'seated_cable_row' },
    { id: 'legs', label: 'Legs', muscles: ['quads', 'hamstrings', 'calves'], cover: 'leg_press' },
    { id: 'shoulders', label: 'Shoulders', muscles: ['shoulders'], cover: 'lateral_raise' },
    { id: 'arms', label: 'Arms', muscles: ['biceps', 'triceps'], cover: 'biceps_curl' },
    { id: 'glutes', label: 'Glutes', muscles: ['glutes'], cover: 'glute_bridge' },
    { id: 'core', label: 'Core', muscles: ['core'], cover: 'crunch' },
    { id: 'cardio', label: 'Cardio', muscles: ['cardio'], cover: 'burpee' },
];

/** Explore > Exercises: muscle groups with illustrated covers, then the exercises inside one. */
export const Exercises: React.FC<ExercisesProps> = ({ onSelectExercise, unavailable, compact = false, embedded = false }) => {
    const [query, setQuery] = useState('');
    const [catId, setCatId] = useState<string | null>(null);
    const [muscle, setMuscle] = useState<'all' | MuscleGroup>('all');
    const [hideMissing, setHideMissing] = useState(true);

    const visible = useMemo(
        () => EXERCISES.filter((ex) => !(hideMissing && unavailable.includes(ex.id))),
        [hideMissing, unavailable],
    );
    const cat = CATEGORIES.find((c) => c.id === catId) ?? null;
    const q = query.trim().toLowerCase();

    const list = useMemo(() => {
        return visible.filter((ex) => {
            if (cat && !cat.muscles.includes(ex.muscle)) return false;
            if (cat && muscle !== 'all' && ex.muscle !== muscle) return false;
            if (!q) return true;
            return (
                ex.name.toLowerCase().includes(q) ||
                ex.equipment.toLowerCase().includes(q) ||
                t(`equipment.${ex.equipment}`).toLowerCase().includes(q) ||
                ex.muscle.toLowerCase().includes(q)
            );
        });
    }, [visible, cat, muscle, q]);

    const open = (id: string | null) => {
        setCatId(id);
        setMuscle('all');
    };
    const showGrid = !compact && !cat && !q;

    return (
        <div className={embedded ? 'space-y-4' : 'space-y-4 px-4 pt-4 pb-28'}>
            {!embedded && <h1 className="title text-ink">{t('exercises.title')}</h1>}

            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                    type="text"
                    aria-label="Search exercises"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={cat ? `Search ${cat.label.toLowerCase()}` : t('exercises.searchPlaceholder')}
                    className="soft-glass min-h-[48px] w-full rounded-2xl border pr-11 pl-10 text-base text-ink placeholder-muted focus:border-accent focus:outline-none"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label={t('exercises.close')}
                        className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {compact && !cat && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {CATEGORIES.map(c => (
                        <button key={c.id} type="button" onClick={() => open(c.id)}
                            className="min-h-11 shrink-0 rounded-lg bg-surface px-3 text-sm font-semibold">{c.label}</button>
                    ))}
                </div>
            )}
            {cat && (
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => open(null)}
                        className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        All muscles
                    </button>
                    <div className="flex items-baseline justify-between">
                        <h2 className="title">{cat.label}</h2>
                        <span className="font-mono text-xs font-bold text-muted">{list.length} exercises</span>
                    </div>
                    {cat.muscles.length > 1 && (
                        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 pb-1">
                            {(['all', ...cat.muscles] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    aria-pressed={muscle === m}
                                    onClick={() => setMuscle(m)}
                                    className="soft-glass min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold text-ink"
                                >
                                    {m === 'all' ? t('exercises.allFilter') : t(`muscles.${m}`)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {showGrid && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                    {CATEGORIES.map((c) => {
                        const count = visible.filter((ex) => c.muscles.includes(ex.muscle)).length;
                        const photo = EXERCISES.find((ex) => ex.id === c.cover)?.media?.frames?.[0];
                        return (
                            <button key={c.id} type="button" onClick={() => open(c.id)} className="text-left active:scale-[0.98]">
                                <span className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface">
                                    {photo ? <ExerciseThumbnail src={photo} /> : <Activity aria-hidden className="h-10 w-10 text-accent" />}
                                </span>
                                <span className="mt-2 flex items-baseline justify-between gap-2 px-0.5">
                                    <span className="truncate text-[15px] font-bold">{c.label}</span>
                                    <span className="shrink-0 text-xs text-muted">{count}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {unavailable.length > 0 && !showGrid && (
                <button
                    type="button"
                    onClick={() => setHideMissing((v) => !v)}
                    className="soft-glass min-h-11 w-full rounded-xl border text-xs font-bold text-muted"
                >
                    {hideMissing
                        ? `Hiding ${unavailable.length} not at my gym. Tap to show all`
                        : 'Showing all exercises. Tap to hide ones my gym does not have'}
                </button>
            )}

            {!showGrid &&
                (list.length === 0 ? (
                    <div className="soft-glass rounded-2xl border p-6 text-center text-sm text-muted">
                        {t('exercises.noResults')}
                    </div>
                ) : (
                    <div>
                        {list.map((ex) => (
                            <ExerciseRow key={ex.id} exercise={ex} name={ex.name} detail={t(`equipment.${ex.equipment}`)} onSelect={onSelectExercise} />
                        ))}
                    </div>
                ))}
        </div>
    );
};
