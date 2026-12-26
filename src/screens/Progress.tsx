import React, { useMemo, useState } from 'react';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { navigate } from '../router';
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

import { RadarChart } from '../components/charts/RadarChart';
import { LineChart } from '../components/charts/LineChart';
import { Heatmap } from '../components/charts/Heatmap';
import { RANGES, RangeId, heatmap, inRange, muscleShare, weeklyVolume } from '../utils/analytics';

interface ProgressProps {
  weightUnit: WeightUnit;
  sickDays: string[];
  sessions: WorkoutSession[];
  /** Rendered between the charts and the records, so the page keeps one scroll. */
  middle?: React.ReactNode;
}

/** 834,500 kg -> 834.5k kg, so it fits one column. */
const compact = (kg: number, unit: WeightUnit) => {
  const v = unit === 'lbs' ? kg * 2.20462 : kg;
  return v >= 10000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : formatVolume(kg, unit).replace(` ${unit}`, '');
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="px-2 text-center">
    <p className="num-lg truncate">{value}</p>
    <p className="mt-1 text-xs font-medium text-muted">{label}</p>
  </div>
);

/** Totals and recent workouts. Lives inside the Profile tab. */
export const Progress: React.FC<ProgressProps> = ({ weightUnit, sickDays, sessions, middle }) => {
  const done = useMemo(() => sessions.filter((s) => s.status === 'completed'), [sessions]);
  const [range, setRange] = useState<RangeId>('month');
  const scoped = useMemo(() => inRange(done, range), [done, range]);
  const totalVolume = scoped.reduce((n, s) => n + computeSessionVolumeKg(s), 0);
  const totalSets = scoped.reduce((n, s) => n + countDoneSets(s).done, 0);
  const share = useMemo(() => muscleShare(scoped), [scoped]);
  const weeks = useMemo(() => weeklyVolume(done, 8), [done]);
  const cells = useMemo(() => heatmap(done, 16), [done]);
  const thisW = weeks[weeks.length - 1]?.kg ?? 0;
  const lastW = weeks[weeks.length - 2]?.kg ?? 0;
  const delta = lastW > 0 && thisW > 0 ? Math.round(((thisW - lastW) / lastW) * 100) : null;
  const recent = done.slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-surface p-1" role="tablist" aria-label="Range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className={`min-h-11 rounded-lg text-sm font-semibold ${
              range === r.id ? 'bg-signal text-black' : 'text-muted'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {scoped.length === 0 ? (
        <section className="border-y border-line py-5">
          <h2 className="heading">{done.length ? 'No workouts in this range' : 'No completed workouts yet'}</h2>
          <p className="mt-2 text-sm text-muted">
            {done.length ? 'Choose All-time to see your full history.' : 'Finish a workout to see your sets, volume and muscle distribution here.'}
          </p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded-xl bg-signal px-4 text-sm font-bold text-black"
            onClick={() => done.length ? setRange('all') : navigate('/train')}
          >
            {done.length ? 'Show all time' : 'Go to Workout'}
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-3 divide-x divide-line border-y border-line py-3">
          <Stat label="Workouts" value={String(scoped.length)} />
          <Stat label={totalSets === 1 ? 'Set' : 'Sets'} value={String(totalSets)} />
          <Stat label={`Volume (${weightUnit})`} value={compact(totalVolume, weightUnit)} />
        </section>
      )}

      {scoped.length > 0 && (
        <Card className="space-y-2">
          <SectionTitle>Muscle distribution</SectionTitle>
          {share.some((m) => m.sets > 0) ? (
            <RadarChart data={share} />
          ) : (
            <p className="text-sm text-muted">No sets with muscle data in this range.</p>
          )}
        </Card>
      )}

      {done.length > 0 && (
        <>
          <Card className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <SectionTitle>Weekly volume</SectionTitle>
                <p className="num-lg mt-1">{formatVolume(thisW, weightUnit)}</p>
              </div>
              {delta !== null && (
                <span className={`pb-1 text-sm font-bold ${delta >= 0 ? 'text-accent' : 'text-muted'}`}>
                  {delta >= 0 ? '+' : ''}
                  {delta}% vs last week
                </span>
              )}
            </div>
            <LineChart points={weeks.map((w) => ({ label: w.label, value: w.kg }))} />
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <SectionTitle>Last 16 weeks</SectionTitle>
              <span className="caption flex items-center gap-1.5">
                Less
                {[0, 1, 2, 3, 4].map((l) => (
                  <span
                    key={l}
                    className="h-2.5 w-2.5 rounded-[3px]"
                    style={{
                      background:
                        l === 0
                          ? 'var(--color-elevated)'
                          : l === 4
                            ? 'var(--color-accent)'
                            : `color-mix(in srgb, var(--color-accent) ${[0, 28, 50, 75][l]}%, var(--color-elevated))`,
                    }}
                  />
                ))}
                More
              </span>
            </div>
            <Heatmap cols={cells} />
          </Card>
        </>
      )}

      {middle}

      <PersonalRecordsCard sessions={done} unit={weightUnit} />

      <HistoryCalendar sessions={done} sickDays={sickDays} />

      <section className="space-y-2.5">
        <SectionTitle>{t('progress.recentWorkoutsTitle')}</SectionTitle>
        {recent.length === 0 ? (
          <Card className="text-sm text-muted">{t('progress.noWorkouts')}</Card>
        ) : (
          <div className="divide-y divide-line">
            {recent.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">{sessionName(s)}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatShortDate(s.date)} •{' '}
                    {t(countDoneSets(s).done === 1 ? 'progress.setLabel' : 'progress.setsLabel', { count: countDoneSets(s).done })}
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-bg px-3 py-1.5 text-sm font-extrabold text-accent">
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
