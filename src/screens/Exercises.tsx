import { ExerciseThumbnail } from '../components/ExerciseAnimation';
import React, { useMemo, useState } from 'react';
import { Activity, ArrowLeft, ChevronRight, Search, X } from 'lucide-react';
import { t } from '../i18n';
import { Exercise, MuscleGroup } from '../types/fitness';
import { EXERCISES } from '../utils/planHelpers';

interface ExercisesProps {
    onSelectExercise: (exercise: Exercise) => void;
    unavailable: string[];
    /** Inside the Explore tab: no page title or outer padding. */
    embedded?: boolean;
}

interface Category {
    id: string;
    label: string;
    muscles: MuscleGroup[];
    /** Exercise whose illustration is the cover */
    cover: string;
}

const CATEGORIES: Category[] = [
    { id: 'chest', label: 'Chest', muscles: ['chest'], cover: 'barbell_bench_press' },
    { id: 'back', label: 'Back', muscles: ['back'], cover: 'seated_cable_row' },
    { id: 'legs', label: 'Legs', muscles: ['quads', 'hamstrings', 'calves'], cover: 'leg_press' },
    { id: 'shoulders', label: 'Shoulders', muscles: ['shoulders'], cover: 'lateral_raise' },
    { id: 'arms', label: 'Arms', muscles: ['biceps', 'triceps'], cover: 'biceps_curl' },
    { id: 'glutes', label: 'Glutes', muscles: ['glutes'], cover: 'glute_bridge' },
    { id: 'core', label: 'Core', muscles: ['core'], cover: 'crunch' },
    { id: 'cardio', label: 'Cardio', muscles: ['cardio'], cover: 'burpee' },
];

const Tile: React.FC<{ ex: Exercise; onClick: () => void }> = ({ ex, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className="soft-glass overflow-hidden rounded-2xl border text-left active:scale-[0.98]"
    >
        <div className="aspect-[4/3] w-full bg-elevated">
            <ExerciseThumbnail src={ex.media?.frames?.[0]} />
        </div>
        <div className="p-3">
            <p className="line-clamp-2 min-h-[2.4em] text-[14px] leading-tight font-bold">{ex.name}</p>
            <p className="caption mt-1.5 truncate">
                {t(`muscles.${ex.muscle}`)} · {t(`equipment.${ex.equipment}`)}
            </p>
        </div>
    </button>
);

/** Explore > Exercises: muscle groups with illustrated covers, then the exercises inside one. */
export const Exercises: React.FC<ExercisesProps> = ({ onSelectExercise, unavailable, embedded = false }) => {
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
                ex.muscle.toLowerCase().includes(q)
            );
        });
    }, [visible, cat, muscle, q]);

    const open = (id: string | null) => {
        setCatId(id);
        setMuscle('all');
    };
    const showGrid = !cat && !q;

    return (
        <div className={embedded ? 'space-y-4' : 'space-y-4 px-4 pt-4 pb-28'}>
            {!embedded && <h1 className="text-2xl font-black text-ink">{t('exercises.title')}</h1>}

            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={cat ? `Search ${cat.label.toLowerCase()}` : t('exercises.searchPlaceholder')}
                    className="soft-glass min-h-[48px] w-full rounded-2xl border pr-11 pl-10 text-sm text-ink placeholder-muted focus:border-accent focus:outline-none"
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

            {cat && (
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => open(null)}
                        className="flex min-h-10 items-center gap-2 text-sm font-bold text-muted"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        All muscles
                    </button>
                    <div className="flex items-baseline justify-between">
                        <h2 className="title">{cat.label}</h2>
                        <span className="font-mono text-xs font-bold text-muted">{list.length} exercises</span>
                    </div>
                    {cat.muscles.length > 1 && (
                        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                            {(['all', ...cat.muscles] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    aria-pressed={muscle === m}
                                    onClick={() => setMuscle(m)}
                                    className="soft-glass min-h-10 shrink-0 rounded-full border px-4 text-xs font-bold text-ink"
                                >
                                    {m === 'all' ? t('exercises.allFilter') : t(`muscles.${m}`)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {showGrid && (
                <div className="grid grid-cols-2 gap-3">
                    {CATEGORIES.map((c) => {
                        const count = visible.filter((ex) => c.muscles.includes(ex.muscle)).length;
                        const photo = EXERCISES.find((ex) => ex.id === c.cover)?.media?.frames?.[0];
                        return (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => open(c.id)}
                                className="glass-photo group aspect-[4/5] text-left active:scale-[0.98]"
                            >
                                <div className="absolute inset-x-0 top-0 bottom-17 flex items-center justify-center">
                                    {photo ? (
                                        <ExerciseThumbnail src={photo} />
                                    ) : (
                                        <Activity aria-hidden className="h-10 w-10 text-accent" />
                                    )}
                                </div>
                                <div className="glass-photo__panel absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-white">
                                    <span className="min-w-0">
                                        <span className="block truncate font-display text-xl leading-none font-bold tracking-wide uppercase">{c.label}</span>
                                        <span className="mt-1 block font-mono text-xs text-white/70">{count} exercises</span>
                                    </span>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-white/70" />
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {unavailable.length > 0 && !showGrid && (
                <button
                    type="button"
                    onClick={() => setHideMissing((v) => !v)}
                    className="soft-glass min-h-[40px] w-full rounded-xl border text-xs font-bold text-muted"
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
                    <div className="grid grid-cols-2 gap-3">
                        {list.map((ex) => (
                            <Tile key={ex.id} ex={ex} onClick={() => onSelectExercise(ex)} />
                        ))}
                    </div>
                ))}
        </div>
    );
};
