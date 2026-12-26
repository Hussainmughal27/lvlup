import React, { useMemo, useState } from 'react';
import { Share2, Trophy } from 'lucide-react';
import { t } from '../i18n';
import { Tone, WeightUnit, WorkoutSession } from '../types/fitness';
import { pickMessage } from '../utils/messages';
import { SpokenText } from '../components/SpokenText';
import { sessionName } from '../utils/sessionName';
import { BrandHeader } from '../components/BrandHeader';
import { MuscleMap } from '../components/MuscleMap';
import { Button } from '../components/ui/Button';
import { finishStats } from '../utils/finish';
import { XPEarnedCard } from '../components/XPEarnedCard';
import { AwardResult } from '../utils/progression';
import { shareWorkout } from '../utils/shareWorkout';
import {
  computeSessionVolumeKg,
  formatVolume,
  formatWeight,
  getExerciseById,
  getExerciseLoadType,
} from '../utils/planHelpers';

const setLabels = { warmup: 'Warm-up', drop: 'Drop', failure: 'Failure' };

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

  const { sets, duration, muscles } = finishStats(session);
  const volume = Number.parseFloat(formatVolume(computeSessionVolumeKg(session), weightUnit));
  const records = award?.events.filter(event => event.kind === 'pr') ?? [];
  const date = new Date(session.finishedAt ?? session.startedAt).toLocaleDateString('en', {
    month: 'short', day: 'numeric',
  });

  return (
    <div className="flex h-[calc(100dvh-env(safe-area-inset-top,0px))] flex-col bg-bg text-ink">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3">
        <BrandHeader right={<span className="text-sm text-muted">{date}</span>} />
        <h1 className="mt-4 [@media(max-height:680px)]:mt-2 text-4xl font-bold">Workout complete</h1>
        <p className="mt-1 break-words text-sm text-muted">{sessionName(session)}</p>

        <dl className="player-stats anim-fade mt-4 [@media(max-height:680px)]:mt-2 [@media(max-height:680px)]:py-2 grid grid-cols-3 divide-x divide-line border-y border-line py-3">
          <div>
            <dt>Time</dt>
            <dd>{duration}</dd>
          </div>
          <div className="text-center">
            <dt>Sets</dt>
            <dd>{sets}</dd>
          </div>
          <div className="text-right">
            <dt>{weightUnit} lifted</dt>
            <dd>{volume.toLocaleString('en-US')}</dd>
          </div>
        </dl>

        {records.map(record => {
          const log = session.exercises.find(ex => ex.exerciseId === record.exerciseId);
          if (!log) return null;
          return (
            <div key={record.id} className="mt-3 [@media(max-height:680px)]:mt-2 [@media(max-height:680px)]:py-2 flex items-center gap-3 rounded-2xl bg-surface p-3">
              <Trophy className="shrink-0 text-accent" size={22} />
              <div className="flex-1">
                <p className="text-xs font-semibold text-accent uppercase">Personal record</p>
                <p className="text-sm font-semibold">{log.name ?? getExerciseById(log.exerciseId)?.name ?? log.exerciseId}</p>
              </div>
              <span className="text-sm font-semibold">+{record.xp} XP</span>
            </div>
          );
        })}

        <MuscleMap muscles={muscles} />
        {award && <XPEarnedCard award={award} />}
        {message && <SpokenText text={message} className="mt-3 text-center text-sm text-muted" />}

        <section className="mt-5 divide-y divide-line pb-3">
          <h2 className="heading pb-3">{t('summary.breakdownTitle')}</h2>
          <p className="py-2 text-xs text-muted">Set and volume totals exclude warm-ups.</p>

          {session.exercises.map((exLog, idx) => {
            const ex = getExerciseById(exLog.exerciseId);
            const loadType = exLog.loadType ?? getExerciseLoadType(ex);
            const completedSets = exLog.sets.filter((s) => s.done);

            return (
              <div
                key={`${exLog.exerciseId}-${idx}`}
                className="py-3"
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
                        className="rounded-lg bg-surface px-2 py-1 font-mono text-sm font-medium text-ink"
                      >
                        {s.setType && s.setType !== 'working' ? `${setLabels[s.setType]} · ` : ''}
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
      </div>
      <footer className="shrink-0 border-t border-line px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {shareNote && <p role="status" className="mb-2 text-center text-xs text-muted">{shareNote}</p>}
        <div className="grid grid-cols-[2fr_3fr] gap-2">
          <Button variant="secondary" aria-label="Share workout" onClick={onShare}>
            <Share2 size={18} /> Share
          </Button>
          <Button onClick={onBackToToday}>{t('summary.backToToday')}</Button>
        </div>
      </footer>
    </div>
  );
};
