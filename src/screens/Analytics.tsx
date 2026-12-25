import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
import { Flame } from '../components/Flame';
import { BodyCard } from '../components/BodyCard';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { Progress } from './Progress';
import { computeStreak, flameTier } from '../utils/streak';
import { ACHIEVEMENTS } from '../utils/achievements';
import { PLAN } from '../utils/planHelpers';
import { getLocalDateISO } from '../storage';
import { AchievementState, UserSettings, WorkoutSession } from '../types/fitness';

interface AnalyticsProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  achievements: AchievementState[];
  onUpdateProfile: React.ComponentProps<typeof BodyCard>['onUpdate'];
  onStorageError: () => void;
}

/** Analytics tab: streak banner on top, then every chart, the weight log and records. */
export const Analytics: React.FC<AnalyticsProps> = ({
  settings,
  sessions,
  achievements,
  onUpdateProfile,
  onStorageError,
}) => {
  const [achOpen, setAchOpen] = useState(false);
  const streak = computeStreak({
    startDate: settings.startDate,
    sessions,
    sickDays: settings.sickDays,
    template: PLAN.week_template,
  });
  const lit = streak.current > 0 && streak.status !== 'broken';
  const doneDates = new Set(sessions.filter((s) => s.status === 'completed').map((s) => s.date));
  // Last 7 days, oldest first, for the dots under the streak number
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const iso = getLocalDateISO(d);
    return { iso, label: d.toLocaleDateString('en', { weekday: 'narrow' }), done: doneDates.has(iso), today: i === 6 };
  });

  return (
    <div className="space-y-5 px-4 pt-5 tab-page">
      <div className="flex items-center justify-between">
        <h1 className="title">Analytics</h1>
        <button
          type="button"
          onClick={() => setAchOpen(true)}
          aria-label={`Achievements, ${achievements.length} of ${ACHIEVEMENTS.length} unlocked`}
          className="btn-glass relative flex h-11 w-11 items-center justify-center rounded-full"
        >
          <Trophy className="h-5 w-5 text-accent" />
          {achievements.length > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-extrabold text-accent-ink">
              {achievements.length}
            </span>
          )}
        </button>
      </div>

      {/* Streak banner: matte glass over the backdrop */}
      <section className="soft-glass anim-rise relative overflow-hidden rounded-3xl border p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full opacity-60 blur-2xl"
          style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--color-accent) 45%, transparent), transparent 70%)' }}
        />
        <div className="relative flex items-center gap-4">
          <Flame tier={flameTier(streak.current, lit)} className="h-16 w-14 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="section-label">Streak</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="num-lg">{streak.current}</span>
              <span className="text-sm font-semibold text-muted">{streak.current === 1 ? 'workout' : 'workouts'} in a row</span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-xl leading-none font-extrabold">{streak.best}</p>
            <p className="caption mt-1">Best</p>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-7 gap-1.5">
          {days.map((d) => (
            <div key={d.iso} className="flex flex-col items-center gap-1.5">
              <span
                className={`h-2 w-full rounded-full ${d.done ? 'bg-accent' : 'bg-elevated'} ${d.today ? 'ring-1 ring-accent/60' : ''}`}
              />
              <span className={`text-[10px] font-bold ${d.today ? 'text-accent' : 'text-muted'}`}>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <Progress
        weightUnit={settings.weightUnit}
        sickDays={settings.sickDays}
        onStorageError={onStorageError}
        middle={<BodyCard settings={settings} onUpdate={onUpdateProfile} />}
      />

      {achOpen && <AchievementsSheet unlocked={achievements} onClose={() => setAchOpen(false)} />}
    </div>
  );
};
