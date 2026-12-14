import React from 'react';
import { CheckCircle2, Trophy } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { SpokenText } from '../SpokenText';
import { Button } from '../ui/Button';
import { PlayerFooter } from './PlayerFooter';
import { t } from '../../i18n';
import { ExerciseBest, ExerciseLog, LoadType, WeightUnit } from '../../types/fitness';
import { formatWeight, isSetPR } from '../../utils/planHelpers';

interface ExerciseCompleteProps {
  name: string;
  log: ExerciseLog;
  loadType: LoadType;
  weightUnit: WeightUnit;
  best: ExerciseBest | null;
  message: string | null;
  nextName: string | null;
  nextFrames: string[];
  onNext: () => void;
  onEditAll: () => void;
}

function setLabel(
  loadType: LoadType,
  weightKg: number,
  reps: number,
  unit: WeightUnit
): string {
  if (loadType === 'time') return `${reps}s`;
  if (loadType === 'bodyweight') return `${reps} reps`;
  return `${formatWeight(weightKg, unit)} × ${reps}`;
}

export const ExerciseComplete: React.FC<ExerciseCompleteProps> = ({
  name,
  log,
  loadType,
  weightUnit,
  best,
  message,
  nextName,
  nextFrames,
  onNext,
  onEditAll,
}) => {
  const hasPR = log.sets.some((s) => isSetPR(s, best, loadType));
  return (
  <>
    <div className="anim-page space-y-5 px-4 pt-8 pb-40">
      <div className="flex flex-col items-center text-center">
        <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-accent-ink">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <p className="mt-4 text-xs font-bold tracking-wider text-muted uppercase">
          {t('player.exerciseComplete')}
        </p>
        <h1 className="mt-1 text-2xl font-black">{name}</h1>
        {hasPR && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            {t('player.prHit')}
          </span>
        )}
        {message && (
          <SpokenText
            text={message}
            className="mt-4 rounded-2xl border border-line bg-surface px-4 py-3 text-left text-sm leading-relaxed font-bold text-accent"
          />
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {log.sets.map((s, i) => {
          const pr = isSetPR(s, best, loadType);
          return (
            <span
              key={i}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
                s.done ? 'bg-surface text-ink' : 'bg-bg text-muted line-through'
              }`}
            >
              {pr && <Trophy className="h-3 w-3 text-amber-300" />}
              {setLabel(loadType, s.weightKg, s.reps, weightUnit)}
            </span>
          );
        })}
      </div>

      {nextName && (
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
          {nextFrames.length > 0 && (
            <div className="h-14 w-14 shrink-0">
              <ExerciseAnimation variant="thumb" frames={nextFrames} alt={nextName} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wider text-muted uppercase">
              {t('player.nextUp')}
            </p>
            <p className="truncate text-sm font-extrabold">{nextName}</p>
          </div>
        </div>
      )}

      <Button variant="ghost" full onClick={onEditAll}>
        {t('player.editAllSets')}
      </Button>
    </div>

    <PlayerFooter>
      <Button size="lg" full onClick={onNext}>
        {nextName ? t('player.nextExerciseBtn') : t('player.finishWorkout')}
      </Button>
    </PlayerFooter>
  </>
  );
};
