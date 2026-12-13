import React, { useEffect, useState } from 'react';
import { Check, Moon, X } from 'lucide-react';
import { Flame } from './Flame';
import { t } from '../i18n';
import { StreakInfo, flameTier } from '../utils/streak';

export type DayState = 'done' | 'sick' | 'rest' | 'today' | 'missed' | 'upcoming';

interface StreakSheetProps {
  open: boolean;
  streak: StreakInfo;
  /** This week, Monday first. */
  week: { key: string; label: string; state: DayState }[];
  onSick: () => void;
  onUndoSick: () => void;
  onClose: () => void;
}

/** Counts up from 0 to the target, so the number "fills in" when the sheet opens. */
function useCountUp(target: number, run: boolean): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (target <= 0) {
      setValue(0);
      return;
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setValue(target);
      return;
    }
    const duration = Math.min(900, 250 + target * 12);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, run]);
  return value;
}

const DayBadge: React.FC<{ state: DayState }> = ({ state }) => {
  const base = 'flex h-9 w-9 items-center justify-center rounded-xl';
  switch (state) {
    case 'done':
      return (
        <span className={`${base} bg-accent text-accent-ink`}>
          <Check className="h-5 w-5 stroke-[3]" />
        </span>
      );
    case 'sick':
      return (
        <span className={`${base} bg-[#2b7bbf] text-white`} aria-label="Sick day">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        </span>
      );
    case 'rest':
      return (
        <span className={`${base} bg-bg text-muted`}>
          <Moon className="h-4 w-4" />
        </span>
      );
    case 'today':
      return <span className={`${base} ring-2 ring-accent`} />;
    case 'missed':
      return (
        <span className={`${base} bg-elevated text-muted`}>
          <X className="h-4 w-4" />
        </span>
      );
    default:
      return <span className={`${base} bg-elevated`} />;
  }
};

/** Half-height sheet from the streak pill on Home: big flame, counting number and this week. */
export const StreakSheet: React.FC<StreakSheetProps> = ({
  open,
  streak,
  week,
  onSick,
  onUndoSick,
  onClose,
}) => {
  const count = useCountUp(streak.current, open);
  if (!open) return null;
  const lit = streak.current > 0 && streak.status !== 'broken';
  const statusKey = streak.status === 'active' && streak.trainedToday ? 'doneToday' : streak.status;

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet relative w-full max-w-[480px] rounded-t-[20px] border-t border-line bg-surface px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-line" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-bg"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center pt-2">
          <div className="anim-pop">
            <Flame tier={flameTier(streak.current, lit)} className="h-36 w-32" />
          </div>
          <p className="mt-1 font-mono text-6xl leading-none font-black tabular-nums" aria-label={`${streak.current} day streak`}>
            {count}
          </p>
          <p className="mt-1 text-lg font-extrabold">{t('streak.short')}</p>
          {streak.best > 0 && (
            <p className="text-xs font-semibold text-muted">{t('streak.best', { count: streak.best })}</p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1">
          {week.map((d) => (
            <div key={d.key} className="flex flex-col items-center gap-1.5">
              <span className={`text-[10px] font-bold ${d.state === 'today' ? 'text-accent' : 'text-muted'}`}>
                {d.label}
              </span>
              <DayBadge state={d.state} />
            </div>
          ))}
        </div>

        <p className="mt-4 text-center text-xs font-semibold text-muted">{t(`streak.status.${statusKey}`)}</p>

        {streak.status === 'sick' ? (
          <button
            type="button"
            onClick={() => {
              onUndoSick();
              onClose();
            }}
            className="btn-glass mt-3 min-h-11 w-full rounded-2xl text-sm font-bold text-muted"
          >
            {t('streak.undoSick')}
          </button>
        ) : (
          !streak.trainedToday && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSick();
              }}
              className="btn-glass mt-3 min-h-11 w-full rounded-2xl text-sm font-bold text-muted"
            >
              {t('streak.sickButton')}
            </button>
          )
        )}
      </div>
    </div>
  );
};
