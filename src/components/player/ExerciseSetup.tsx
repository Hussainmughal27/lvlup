import React, { useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Film, History, Info, Sparkles } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { PlayerFooter } from './PlayerFooter';
import { Stepper } from './Stepper';
import { t } from '../../i18n';
import { Exercise, ExerciseLog, Tone, WeightUnit } from '../../types/fitness';
import { INPUT_LIMITS, pickInputRoast, pickZeroRoast } from '../../utils/messages';
import {
  fromDisplayWeight,
  getExerciseLoadType,
  toDisplayWeight,
  weightStep,
} from '../../utils/planHelpers';

interface ExerciseSetupProps {
  name: string;
  exercise?: Exercise;
  log: ExerciseLog;
  lastSummary: string | null;
  lastNote: string | null;
  hint: string | null;
  restSeconds: number;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  onWeight: (kg: number) => void;
  onReps: (reps: number) => void;
  onSetCount: (count: number) => void;
  onRest: (seconds: number) => void;
  onNote: (note: string) => void;
  onStart: () => void;
  onOpenDetail: () => void;
  onOpenHistory: () => void;
  onSwap: () => void;
  clipCount: number;
  onViewClips: () => void;
}

export const ExerciseSetup: React.FC<ExerciseSetupProps> = ({
  name,
  exercise,
  log,
  lastSummary,
  lastNote,
  hint,
  restSeconds,
  tone,
  displayName,
  weightUnit,
  onWeight,
  onReps,
  onSetCount,
  onRest,
  onNote,
  onStart,
  onOpenDetail,
  onOpenHistory,
  onSwap,
  clipCount,
  onViewClips,
}) => {
  const [roast, setRoast] = useState<string | null>(null);
  const loadType = getExerciseLoadType(exercise);
  const isTime = loadType === 'time';
  const showWeight =
    loadType === 'weight' || loadType === 'assist' || loadType === 'bodyweight';
  const firstOpen = log.sets.find((s) => !s.done) ?? log.sets[0];
  const doneCount = log.sets.filter((s) => s.done).length;
  const frames = exercise?.media?.frames ?? [];
  const hasWeight = loadType !== 'weight' || firstOpen.weightKg > 0;
  const hasReps = firstOpen.reps > 0;
  const canStart = hasWeight && hasReps;
  const repKind = isTime ? 'seconds' : 'reps';

  return (
    <>
      <div className="anim-page space-y-4 px-4 pt-4 pb-44">
        {frames.length > 0 && (
          <ExerciseAnimation key={frames.join('|')} frames={frames} alt={name} />
        )}

        <Card className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {exercise && (
              <span className="rounded-lg bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent">
                {t(`muscles.${exercise.muscle}`)}
              </span>
            )}
            <span className="rounded-lg bg-bg px-2.5 py-0.5 font-mono text-xs font-semibold text-muted">
              {t('player.planLine', { sets: log.targetSets, reps: log.targetReps })}
            </span>
          </div>
          <h1 className="text-2xl leading-tight font-black">{name}</h1>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="font-medium text-muted">
              {lastSummary
                ? t('player.lastTime', { summary: lastSummary })
                : t('player.firstTime')}
            </span>
            {hint && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-accent px-2 py-0.5 text-[11px] font-extrabold text-accent-ink">
                <Sparkles className="h-3 w-3" />
                {hint}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {exercise && (
              <button
                type="button"
                onClick={onOpenDetail}
                className="inline-flex min-h-10 items-center gap-1.5 liquid-ctl px-3 text-xs font-bold text-accent"
              >
                <Info className="h-3.5 w-3.5" />
                {t('player.formCues')}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex min-h-10 items-center gap-1.5 liquid-ctl px-3 text-xs font-bold text-ink"
            >
              <History className="h-3.5 w-3.5 text-accent" />
              {t('player.historyBtn')}
            </button>
            <button
              type="button"
              onClick={onSwap}
              className="inline-flex min-h-10 items-center gap-1.5 liquid-ctl px-3 text-xs font-bold text-ink"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-accent" />
              {t('player.swapBtn')}
            </button>
            {clipCount > 0 && (
              <button
                type="button"
                onClick={onViewClips}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/10 px-3 text-xs font-bold text-accent"
              >
                <Film className="h-3.5 w-3.5" />
                {clipCount} {clipCount === 1 ? 'clip' : 'clips'}
              </button>
            )}
          </div>
        </Card>

        <Card className="space-y-4">
          {showWeight && (
            <Stepper
              label={
                loadType === 'assist'
                  ? t('player.assistUnitLabel', { unit: weightUnit })
                  : loadType === 'bodyweight'
                    ? t('player.addedUnitLabel', { unit: weightUnit })
                    : t('player.weightUnitLabel', { unit: weightUnit })
              }
              value={toDisplayWeight(firstOpen.weightKg, weightUnit)}
              step={weightStep(weightUnit)}
              max={weightUnit === 'lbs' ? 1100 : INPUT_LIMITS.weight.max}
              unit={weightUnit}
              onChange={(v) => onWeight(fromDisplayWeight(v, weightUnit))}
              onAttemptedValue={(attempted) =>
                setRoast(
                  pickInputRoast('weight', attempted, tone, displayName, weightUnit)
                )
              }
            />
          )}
          <Stepper
            label={isTime ? t('player.secondsLabel') : t('player.repsLabel')}
            value={firstOpen.reps}
            step={isTime ? 5 : 1}
            max={INPUT_LIMITS[repKind].max}
            onChange={onReps}
            onAttemptedValue={(attempted) =>
              setRoast(
                attempted <= 0
                  ? pickZeroRoast(repKind, tone, displayName)
                  : pickInputRoast(repKind, attempted, tone, displayName)
              )
            }
          />
          {roast && (
            <div className="flex items-start gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{roast}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Stepper
              size="md"
              label={t('player.setsCount')}
              value={log.sets.length}
              step={1}
              min={Math.max(1, doneCount)}
              max={10}
              onChange={onSetCount}
            />
            <Stepper
              size="md"
              label={t('player.restLabel')}
              value={restSeconds}
              step={15}
              min={15}
              max={300}
              onChange={onRest}
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-bold text-muted">{t('player.noteLabel')}</p>
            {lastNote && (
              <p className="mb-1.5 text-xs text-accent">
                {t('player.lastNote', { note: lastNote })}
              </p>
            )}
            <input
              type="text"
              maxLength={140}
              value={log.note ?? ''}
              placeholder={t('player.notePlaceholder')}
              onChange={(e) => onNote(e.target.value)}
              className="min-h-11 w-full rounded-2xl border border-line bg-bg px-3.5 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </div>
        </Card>
      </div>

      <PlayerFooter>
        {!canStart && (
          <p className="mb-2 text-center text-xs font-semibold text-muted">
            {!hasReps
              ? t(isTime ? 'player.chooseSeconds' : 'player.chooseReps')
              : t('player.chooseWeight')}
          </p>
        )}
        <Button size="lg" full disabled={!canStart} onClick={onStart}>
          {t('player.startExercise')}
        </Button>
      </PlayerFooter>
    </>
  );
};
