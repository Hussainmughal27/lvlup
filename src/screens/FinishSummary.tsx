import React, { useMemo, useState } from 'react';
import { CheckCircle2, Share2 } from 'lucide-react';
import { t } from '../i18n';
import { Tone, WeightUnit, WorkoutSession } from '../types/fitness';
import { pickMessage } from '../utils/messages';
import { SpokenText } from '../components/SpokenText';
import { sessionName } from '../utils/sessionName';
import { XPEarnedCard } from '../components/XPEarnedCard';
import { AwardResult } from '../utils/progression';
import { shareWorkout } from '../utils/shareWorkout';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatDurationMinutes,
  formatVolume,
  formatWeight,
  getExerciseById,
  getExerciseLoadType,
} from '../utils/planHelpers';

interface FinishSummaryProps {
  session: WorkoutSession;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  award: AwardResult | null;
  onBackToToday: () => void;
}

export const FinishSummary: React.FC<FinishSummaryProps> = ({
  session,
  tone,
  displayName,
  weightUnit,
  award,
  onBackToToday,
}) => {
  const message = useMemo(
    () =>
      pickMessage('workoutDone', tone, {
        name: displayName,
        session: sessionName(session),
      }),
    [tone, displayName, session]
  );

  const [shareNote, setShareNote] = useState('');
  const onShare = async () => {
    try {
      const result = await shareWorkout(session, weightUnit);
      setShareNote(result === 'saved' ? 'Picture saved to your downloads.' : '');
    } catch {
      setShareNote('Could not make the picture.');
    }
  };

  const { done: doneSets } = countDoneSets(session);
  const volumeKg = computeSessionVolumeKg(session);
  const duration = formatDurationMinutes(session.startedAt, session.finishedAt);

  return (
    <div className="min-h-dvh space-y-5 bg-bg px-4 pt-6 pb-10 text-ink">
      <div className="rounded-3xl border border-line bg-surface p-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-elevated text-ink">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <span className="mt-3 inline-block rounded-full bg-accent px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-accent-ink">
          {t('summary.badge')}
        </span>

        <h1 className="mt-2 text-2xl font-black text-ink">
          {sessionName(session)}
        </h1>

        {message && (
          <SpokenText
            text={message}
            className="mt-4 rounded-2xl border border-line bg-surface px-4 py-3 text-left text-sm leading-relaxed font-bold text-accent"
          />
        )}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-bg p-3">
            <p className="text-[11px] font-semibold text-muted">
              {t('summary.totalSets')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-ink">
              {doneSets}
            </p>
          </div>
          <div className="rounded-2xl bg-bg p-3">
            <p className="text-[11px] font-semibold text-muted">
              {t('summary.totalVolume')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-accent">
              {formatVolume(volumeKg, weightUnit)}
            </p>
          </div>
          <div className="rounded-2xl bg-bg p-3">
            <p className="text-[11px] font-semibold text-muted">
              {t('summary.duration')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-ink">
              {duration}
            </p>
          </div>
        </div>
      </div>

      {award && <XPEarnedCard award={award} />}

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
          {t('summary.breakdownTitle')}
        </h2>

        {session.exercises.map((exLog, idx) => {
          const ex = getExerciseById(exLog.exerciseId);
          const loadType = exLog.loadType ?? getExerciseLoadType(ex);
          const completedSets = exLog.sets.filter((s) => s.done);

          return (
            <div
              key={`${exLog.exerciseId}-${idx}`}
              className="rounded-2xl border border-line bg-surface p-3.5"
            >
              <p className="text-sm font-bold text-ink">
                {exLog.name ?? ex?.name ?? exLog.exerciseId}
              </p>

              {completedSets.length === 0 ? (
                <p className="mt-1 text-xs text-muted">
                  {t('summary.noSetsDone')}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {completedSets.map((s, sIdx) => (
                    <span
                      key={sIdx}
                      className="rounded-lg bg-bg px-2.5 py-1 font-mono text-xs font-bold text-ink"
                    >
                      {s.setType && s.setType !== 'working' ? `${s.setType[0].toUpperCase()} · ` : ''}
                      {loadType === 'time'
                        ? `${s.reps}s`
                        : loadType === 'bodyweight'
                          ? s.weightKg > 0
                            ? `+${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`
                            : `${s.reps} reps`
                          : `${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <button
        type="button"
        onClick={onShare}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-sm font-extrabold active:opacity-80"
      >
        <Share2 className="h-4 w-4" />
        Share this workout
      </button>
      {shareNote && <p className="text-center text-xs font-semibold text-muted">{shareNote}</p>}

      <button
        type="button"
        onClick={onBackToToday}
        className="min-h-[56px] w-full rounded-2xl bg-accent text-base font-black text-accent-ink active:opacity-90"
      >
        {t('summary.backToToday')}
      </button>
    </div>
  );
};