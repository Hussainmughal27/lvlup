import React from 'react';
import { Zap } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { AwardResult } from '../utils/progression';
import { AchievementIcon } from './AchievementIcon';

interface XPEarnedCardProps {
  award: AwardResult;
}

export const XPEarnedCard: React.FC<XPEarnedCardProps> = ({ award }) => {
  if (!award.validWorkout) {
    return (
      <Card className="text-center">
        <p className="text-sm font-bold">No XP this time</p>
        <p className="mt-1 text-xs leading-snug text-muted">
          Finish at least one real set in 3 or more exercises to earn XP.
        </p>
      </Card>
    );
  }

  const workoutXP = award.events.filter((e) => e.kind === 'workout').reduce((s, e) => s + e.xp, 0);
  const prs = award.events.filter((e) => e.kind === 'pr');
  const weekly = award.events.filter((e) => e.kind === 'weekly');
  const leveledUp = award.after.level > award.before.level;
  const pct = Math.round(award.after.progress * 100);

  return (
    <Card highlight className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <SectionTitle>XP earned</SectionTitle>
          <p className="mt-1 flex items-center gap-1.5 num-display text-3xl leading-none font-black text-accent">
            <Zap className="h-6 w-6" />+{award.earnedXP}
          </p>
        </div>
        <span className="rounded-2xl bg-accent px-3 py-2 text-center text-accent-ink">
          <span className="block text-[9px] leading-none font-black tracking-wider uppercase">Level</span>
          <span className="block num-display text-2xl leading-none font-black">{award.after.level}</span>
        </span>
      </div>

      {leveledUp && (
        <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-black text-accent">
          Level up! You are now level {award.after.level}, {award.after.title}.
        </p>
      )}

      <ul className="space-y-1.5 text-sm">
        {workoutXP > 0 && (
          <li className="flex justify-between">
            <span className="font-semibold">Workout finished</span>
            <span className="font-mono font-black text-accent">+{workoutXP}</span>
          </li>
        )}
        {prs.length > 0 && (
          <li className="flex justify-between">
            <span className="font-semibold">
              New personal record{prs.length > 1 ? `s ×${prs.length}` : ''}
            </span>
            <span className="font-mono font-black text-accent">
              +{prs.reduce((s, e) => s + e.xp, 0)}
            </span>
          </li>
        )}
        {weekly.length > 0 && (
          <li className="flex justify-between">
            <span className="font-semibold">Week complete</span>
            <span className="font-mono font-black text-accent">+{weekly[0].xp}</span>
          </li>
        )}
        {award.earnedXP === 0 && (
          <li className="text-xs text-muted">XP for this workout was already added.</li>
        )}
      </ul>

      <div className="h-2 w-full overflow-hidden rounded-full bg-bg">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>

      {award.newAchievements.length > 0 && (
        <div className="space-y-2">
          <SectionTitle>Achievement unlocked</SectionTitle>
          {award.newAchievements.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-bg p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink">
                <AchievementIcon name={a.icon} />
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-tight font-black">{a.title}</p>
                <p className="text-[11px] leading-snug text-muted">{a.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
