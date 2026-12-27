import React, { useState } from 'react';
import { X } from 'lucide-react';
import { t } from '../i18n';
import { Exercise } from '../types/fitness';
import { cueClip, howtoClip } from '../utils/audio';
import { ExerciseAnimation, ExerciseVideo } from './ExerciseAnimation';
import { SpeakButton } from './SpeakButton';

interface ExerciseDetailSheetProps {
  exercise: Exercise | null;
  onClose: () => void;
}

const VISIBLE_STEPS = 3;

const SheetBody: React.FC<{ exercise: Exercise; onClose: () => void }> = ({
  exercise,
  onClose,
}) => {
  const [showAll, setShowAll] = useState(false);
  const steps = exercise.instructions ?? [];
  const visibleSteps = showAll ? steps : steps.slice(0, VISIBLE_STEPS);
  const frames = exercise.media?.frames ?? [];
  // One speaker for the whole guide: every cue, then the how-to steps.
  const guideClips = [
    ...exercise.cues.map((_, i) => cueClip(exercise.id, i)),
    howtoClip(exercise.id),
  ];

  return (
    <div
      className="anim-sheet max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-8 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl leading-tight font-bold text-ink [overflow-wrap:anywhere]">{exercise.name}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md bg-accent/10 px-2 py-1 text-accent">
              {t(`muscles.${exercise.muscle}`)}
            </span>
            <span className="py-1 text-muted">
              {t(`equipment.${exercise.equipment}`)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SpeakButton clips={guideClips} size="lg" />
          <button
          type="button"
          onClick={onClose}
          aria-label={t('exercises.close')}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg text-ink active:bg-elevated"
        >
          <X className="h-5 w-5" />
        </button>
        </div>
      </div>

      <div className="mt-4">
        {exercise.media?.video ? (
          <ExerciseVideo key={exercise.media.video} src={exercise.media.video} poster={exercise.media.poster} alt={exercise.name} />
        ) : (
          <ExerciseAnimation key={frames.join('|')} frames={frames} alt={exercise.name} />
        )}
      </div>

      <div className="mt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
          {t('exercises.cuesTitle')}
        </h3>
        <ul className="mt-2.5 divide-y divide-line border-y border-line">
          {exercise.cues.map((cue, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 py-3 text-[15px] leading-relaxed text-ink"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">
                {idx + 1}
              </span>
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      </div>

      {steps.length > 0 && (
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('exercises.howToTitle')}
            </h3>
          <ol className="mt-2.5 space-y-2.5">
            {visibleSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-[15px] leading-relaxed text-ink"
              >
                <span className="w-5 shrink-0 text-right font-mono text-xs font-bold text-muted">
                  {idx + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {steps.length > VISIBLE_STEPS && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-3 min-h-[48px] w-full rounded-2xl border border-line bg-bg text-sm font-bold text-ink active:bg-elevated"
            >
              {showAll ? t('exercises.showLess') : t('exercises.showAll')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
  exercise,
  onClose,
}) => {
  if (!exercise) return null;

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <SheetBody key={exercise.id} exercise={exercise} onClose={onClose} />
    </div>
  );
};
