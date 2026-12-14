import React, { useState } from 'react';
import { DayCard } from '../components/DayCard';
import { ExerciseCard } from '../components/ExerciseCard';
import { ChevronDown } from 'lucide-react';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { RoutineBuilder } from '../components/RoutineBuilder';
import { Exercise, MuscleGroup, Program, UserSettings, WeekdayKey } from '../types/fitness';
import {
  getBlockDays,
  getExerciseById,
  getProgramProgress,
  getTodayWeekdayKey,
  PLAN,
  WEEKDAY_ORDER,
} from '../utils/planHelpers';

interface PlanProps {
  settings: UserSettings;
  onSelectExercise: (exercise: Exercise) => void;
  /** Inside the Workout tab: no page title or outer padding. */
  embedded?: boolean;
  /** Saves an edited program. */
  onUpdateProgram?: (program: Program) => void;
  /** Opens the place where a new program can be built. */
  onChangeProgram?: () => void;
}

const MUSCLES: MuscleGroup[] = [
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
];
const BAR_MAX = 25; // a full bar = 25 sets a week

export const Plan: React.FC<PlanProps> = ({
  settings,
  onSelectExercise,
  embedded = false,
  onUpdateProgram,
  onChangeProgram,
}) => {
  const [editing, setEditing] = useState(false);
  const todayKey = getTodayWeekdayKey();
  const { currentBlock, isPreStart } = getProgramProgress(settings.startDate);
  const [blockId, setBlockId] = useState(currentBlock.id);
  const [selectedDay, setSelectedDay] = useState<WeekdayKey | null>(todayKey);
  const [showSets, setShowSets] = useState(false);

  const block = PLAN.blocks.find((b) => b.id === blockId) ?? currentBlock;
  const days = getBlockDays(block);
  const selectedSession = selectedDay ? PLAN.week_template[selectedDay] : 'rest';

  // Sets per muscle in one week of this block
  const weeklySets = new Map<MuscleGroup, number>();
  for (const key of WEEKDAY_ORDER) {
    const session = PLAN.week_template[key];
    if (session === 'rest') continue;
    for (const item of days[session] ?? []) {
      const muscle = getExerciseById(item.exerciseId)?.muscle;
      if (muscle) weeklySets.set(muscle, (weeklySets.get(muscle) ?? 0) + item.sets);
    }
  }

  return (
    <div className={embedded ? 'space-y-4' : 'space-y-4 px-4 pt-6 pb-28'}>
      {!embedded && (
        <div>
          <h1 className="text-2xl font-black">{t('plan.title')}</h1>
          <p className="text-xs font-medium text-muted">{t('plan.subtitle')}</p>
        </div>
      )}

      {/* Which program this is */}
      <Card className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-wider text-muted uppercase">My program</p>
          <p className="truncate text-base font-black">
            {settings.program ? settings.program.name : 'Built-in program'}
          </p>
        </div>
        {onChangeProgram && (
          <button
            type="button"
            onClick={onChangeProgram}
            className="min-h-10 shrink-0 rounded-xl border border-line bg-bg px-3 text-xs font-extrabold active:bg-elevated"
          >
            Change
          </button>
        )}
      </Card>

      {/* Blocks */}
      <section className="space-y-2.5">
        <SectionTitle>{t('plan.blocksTitle')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {PLAN.blocks.map((b) => {
            const selected = b.id === block.id;
            const isCurrent = !isPreStart && b.id === currentBlock.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setBlockId(b.id)}
                className={`relative min-h-[60px] rounded-2xl border px-3 py-2.5 text-left ${
                  selected ? 'border-accent bg-elevated' : 'border-line bg-surface active:bg-elevated'
                }`}
              >
                <span className={`block text-[13px] font-extrabold ${selected ? 'text-accent' : ''}`}>{b.name}</span>
                <span className="mt-0.5 block text-[11px] font-medium text-muted">
                  {t('plan.weeksRange', { start: b.weeks[0], end: b.weeks[1] })}
                </span>
                {isCurrent && (
                  <span
                    className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-accent"
                    role="img"
                    aria-label={t('plan.currentBadge')}
                  />
                )}
              </button>
            );
          })}
        </div>
        <p className="px-1 text-sm leading-snug">{block.focus ?? t(`plan.focus.${block.id}`)}</p>
        <p className="px-1 text-xs text-muted">{t('plan.deloadNote', { week: block.weeks[1] })}</p>

        <div className="rounded-3xl border border-line bg-surface">
          <button
            type="button"
            onClick={() => setShowSets((v) => !v)}
            aria-expanded={showSets}
            className="flex min-h-12 w-full items-center justify-between px-4 text-left"
          >
            <span className="text-sm font-extrabold">
              {t('plan.weeklySets')} <span className="font-semibold text-muted">· {block.name}</span>
            </span>
            <ChevronDown className={`h-4 w-4 text-muted transition-transform ${showSets ? 'rotate-180' : ''}`} />
          </button>
          {showSets && (
            <div className="space-y-2.5 px-4 pb-4">
              {MUSCLES.filter((m) => weeklySets.has(m)).map((m) => {
                const sets = weeklySets.get(m) ?? 0;
                return (
                  <div key={m} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-xs font-bold">{t(`muscles.${m}`)}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(100, (sets / BAR_MAX) * 100)}%` }}
                      />
                    </div>
                    <span className="w-6 shrink-0 text-right font-mono text-xs font-bold">{sets}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Weekly split: tap a day and its exercises open right below it */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SectionTitle>{t('plan.weeklySplitTitle')}</SectionTitle>
          <span className="text-[11px] text-muted">{t('plan.tapDayHint')}</span>
        </div>
        <div className="space-y-1.5">
          {WEEKDAY_ORDER.map((dayKey) => {
            const sessionKey = PLAN.week_template[dayKey];
            const isRest = sessionKey === 'rest';
            const items = isRest ? [] : (days[sessionKey] ?? []);
            const open = dayKey === selectedDay && !isRest;
            return (
              <div key={dayKey}>
                <DayCard
                  dayKey={dayKey}
                  sessionKey={sessionKey}
                  exerciseCount={items.length}
                  isToday={dayKey === todayKey}
                  isSelected={open}
                  onSelect={() => {
                    if (!isRest) setSelectedDay((cur) => (cur === dayKey ? null : dayKey));
                  }}
                />
                {open && (
                  <div className="anim-page mt-1.5 space-y-2 rounded-2xl border border-line bg-surface p-2.5">
                    {settings.program && onUpdateProgram && (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="min-h-10 w-full rounded-xl border border-line bg-bg text-xs font-extrabold active:bg-elevated"
                      >
                        Edit this workout
                      </button>
                    )}
                    {items.map((item, idx) => {
                      const ex = getExerciseById(item.exerciseId);
                      if (!ex) return null;
                      return (
                        <ExerciseCard
                          key={`${item.exerciseId}-${idx}`}
                          exercise={ex}
                          prescription={{ sets: item.sets, reps: item.reps }}
                          onSelect={onSelectExercise}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {editing && settings.program && onUpdateProgram && (() => {
        const program = settings.program;
        const dayIndex = Number(selectedSession.replace('day', '')) - 1;
        const day = program.days[dayIndex];
        if (!day) return null;
        return (
          <RoutineBuilder
            initial={{
              id: 'edit-day',
              name: day.name,
              level: 'Beginner',
              daysPerWeek: '1',
              goal: program.name,
              description: '',
              days: [{ name: 'Workout', exercises: day.exercises }],
            }}
            title="Edit workout"
            saveLabel="Save changes"
            hideStart
            unavailable={settings.unavailableExercises}
            onSave={(routine) => {
              const days = program.days.map((d, i) =>
                i === dayIndex ? { name: routine.name, exercises: routine.days[0].exercises } : d
              );
              onUpdateProgram({ ...program, days });
              setEditing(false);
            }}
            onStartNow={() => setEditing(false)}
            onClose={() => setEditing(false)}
          />
        );
      })()}
    </div>
  );
};
