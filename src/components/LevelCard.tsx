import React from 'react';
import { Zap } from 'lucide-react';
import { Card } from './ui/Card';
import { LevelInfo } from '../utils/level';

interface LevelCardProps {
  info: LevelInfo;
  /** Half-width version for the two-card row on Home. */
  compact?: boolean;
}

const Bar: React.FC<{ info: LevelInfo }> = ({ info }) => (
  <div
    className="h-1.5 w-full overflow-hidden rounded-full bg-elevated"
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={info.xpForNextLevel}
    aria-valuenow={info.xpIntoLevel}
    aria-label="Progress to next level"
  >
    <div
      className="h-full rounded-full bg-accent transition-[width] duration-500"
      style={{ width: `${Math.round(info.progress * 100)}%` }}
    />
  </div>
);

export const LevelCard: React.FC<LevelCardProps> = ({ info, compact = false }) => {
  if (compact) {
    return (
      <Card compact className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-elevated text-ink">
            <span className="text-[7px] leading-none font-black tracking-wider uppercase">Lvl</span>
            <span className="font-mono text-base leading-none font-black">{info.level}</span>
          </span>
          <p className="min-w-0 text-sm leading-tight font-black">{info.title}</p>
        </div>
        <div className="space-y-1">
          <p className="flex items-center gap-1 text-[10px] font-semibold text-muted">
            <Zap className="h-3 w-3 shrink-0" />
            <span className="font-mono">
              {info.xpIntoLevel}/{info.xpForNextLevel} XP
            </span>
          </p>
          <Bar info={info} />
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-elevated text-ink">
          <span className="text-[9px] text-muted leading-none font-black tracking-wider uppercase">Lvl</span>
          <span className="num-display text-3xl leading-none font-extrabold">{info.level}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="heading truncate">{info.title}</p>
          <p className="caption mt-1 flex items-center gap-1 font-semibold">
            <Zap className="h-3.5 w-3.5" />
            <span className="font-mono">
              {info.xpIntoLevel} / {info.xpForNextLevel} XP to level {info.level + 1}
            </span>
          </p>
        </div>
      </div>
      <Bar info={info} />
    </Card>
  );
};
