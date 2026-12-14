import React, { useEffect, useState } from 'react';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { storage } from '../storage';
import { WeightUnit, WorkoutSession } from '../types/fitness';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatShortDate,
  formatVolume,
} from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { PersonalRecordsCard } from '../components/PersonalRecordsCard';
import { HistoryCalendar } from '../components/HistoryCalendar';

interface ProgressProps {
  weightUnit: WeightUnit;
  sickDays: string[];
  onStorageError: () => void;
}

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="px-2 text-center">
    <p className="num-lg truncate">{value}</p>
    <p className="caption mt-1">{label}</p>
  </div>
);

/** Totals and recent workouts. Lives inside the Profile tab. */
export const Progress: React.FC<ProgressProps> = ({ weightUnit, sickDays, onStorageError }) => {
  const [done, setDone] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    let active = true;
    storage
      .listSessions()
      .then((all) => {
        if (active) setDone(all.filter((s) => s.status === 'completed'));
      })
      .catch(onStorageError);
    return () => {
      active = false;
    };
  }, [onStorageError]);

  const totalVolume = done.reduce((n, s) => n + computeSessionVolumeKg(s), 0);
  const totalSets = done.reduce((n, s) => n + countDoneSets(s).done, 0);
  const recent = done.slice(0, 10);

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-3 divide-x divide-line py-1">
        <Stat label="Workouts" value={String(done.length)} />
        <Stat label="Sets" value={String(totalSets)} />
        <Stat label="Volume" value={formatVolume(totalVolume, weightUnit)} />
      </section>

      <PersonalRecordsCard sessions={done} unit={weightUnit} />

      <HistoryCalendar sessions={done} sickDays={sickDays} />

      <section className="space-y-2.5">
        <SectionTitle>{t('progress.recentWorkoutsTitle')}</SectionTitle>
        {recent.length === 0 ? (
          <Card className="text-sm text-muted">{t('progress.noWorkouts')}</Card>
        ) : (
          <div className="space-y-2">
            {recent.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">{sessionName(s)}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatShortDate(s.date)} •{' '}
                    {t('progress.setsLabel', { count: countDoneSets(s).done })}
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-bg px-3 py-1.5 font-mono text-xs font-extrabold text-accent">
                  {formatVolume(computeSessionVolumeKg(s), weightUnit)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
