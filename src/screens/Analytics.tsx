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
    <div className="px-4 tab-page">
      <div className="flex min-h-16 items-center justify-between">
        <h1 className="title">Analytics</h1>
        <button
          type="button"
          onClick={() => setAchOpen(true)}
          aria-label={`Achievements, ${achievements.length} of ${ACHIEVEMENTS.length} unlocked`}
          className="flex min-h-11 min-w-11 items-center justify-end gap-2 text-sm font-semibold"
        >
          <Trophy size={18} className="text-accent" />
          {achievements.length}
        </button>
      </div>

      <section className="mb-4 rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <Flame tier={flameTier(streak.current, lit)} className="h-9 w-8 shrink-0" />
          <div className="flex-1">
            <p className="section-label">Workout streak</p>
            <p className="flex items-baseline gap-2">
              <span className="num-lg">{streak.current}</span>
              <span className="text-sm text-muted">{streak.current === 1 ? 'workout' : 'workouts'} in a row</span>
            </p>
          </div>
          <div className="border-l border-line pl-4 text-right">
            <p className="section-label">Best</p>
            <p className="num-lg">{streak.best}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-2">
          {days.map((d) => (
            <div key={d.iso} aria-label={`${d.iso}: ${d.done ? 'Workout completed' : 'No workout'}`} className="flex flex-col items-center gap-1.5">
              <span
                className={`h-1.5 w-full rounded-full ${d.done ? 'bg-accent' : 'bg-elevated'} ${d.today ? 'ring-1 ring-accent/60' : ''}`}
              />
              <span className={`text-xs font-bold ${d.today ? 'text-accent' : 'text-muted'}`}>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <Progress
        weightUnit={settings.weightUnit}
        sickDays={settings.sickDays}
        sessions={sessions}
        middle={<BodyCard settings={settings} onUpdate={onUpdateProfile} />}
      />

      {achOpen && <AchievementsSheet unlocked={achievements} onClose={() => setAchOpen(false)} />}
    </div>
  );
};
