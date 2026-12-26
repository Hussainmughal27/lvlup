import React, { useEffect, useRef, useState } from 'react';
import { Timer, SkipForward } from 'lucide-react';
import { playRestDoneSound } from '../../utils/sound';

interface RestBarProps {
  endAt: number;
  totalMs: number;
  message?: string | null;
  onAdjust: (deltaSeconds: number) => void;
  onDone: () => void;
}

const GO_VISIBLE_MS = 2500;
const URGENT_MS = 10000;

/** The rest timer: a slim bar above the bottom edge while you rest between sets. */
export const RestBar: React.FC<RestBarProps> = ({ endAt, totalMs, message, onAdjust, onDone }) => {
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, endAt - Date.now()));
  const doneRef = useRef(onDone);
  const lastBuzz = useRef<number | null>(null);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    let beeped = false;
    let closed = false;
    const tick = () => {
      const diff = endAt - Date.now();
      if (diff > 0) {
        setRemainingMs(diff);
        const left = Math.ceil(diff / 1000);
        if (left >= 1 && left <= 3 && lastBuzz.current !== left) {
          lastBuzz.current = left;
          navigator.vibrate?.(12);
        }
        return;
      }
      setRemainingMs(0);
      if (!beeped) {
        beeped = true;
        navigator.vibrate?.([200, 100, 200]);
        void playRestDoneSound();
      }
      if (diff <= -GO_VISIBLE_MS && !closed) {
        closed = true;
        doneRef.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    const onVisible = () => tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endAt]);

  const secs = Math.ceil(remainingMs / 1000);
  const finished = remainingMs <= 0;
  const urgent = !finished && remainingMs <= URGENT_MS;
  const pct = totalMs > 0 ? Math.min(100, (remainingMs / totalMs) * 100) : 0;
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <div
      role="timer"
      aria-live="off"
      className="anim-sheet rest-strip fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center gap-2">
        <div className="relative grid h-10 w-10 place-items-center text-accent" aria-hidden>
          <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90 fill-none stroke-[3]">
            <circle cx="20" cy="20" r="18" className="stroke-line" />
            <circle cx="20" cy="20" r="18" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - pct} className="stroke-current" />
          </svg>
          <Timer size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted uppercase">Rest</p>
          <p className={`num-display text-[28px] leading-none font-bold ${finished || urgent ? 'text-accent' : ''}`}>
            {finished ? 'Go' : clock}
          </p>
        </div>
        {[-15, 15].map(delta => (
          <button key={delta} type="button" onClick={() => onAdjust(delta)}
            aria-label={delta < 0 ? '15 seconds less' : '15 seconds more'}
            className="h-11 min-w-14 rounded-xl border border-line text-sm font-semibold active:bg-elevated">
            {delta < 0 ? '−15 s' : '+15 s'}
          </button>
        ))}
        <button type="button" onClick={onDone} className="flex h-11 items-center gap-1 px-1 text-sm font-bold text-accent">
          Skip <SkipForward size={16} />
        </button>
      </div>
      {message && <p className="mt-1 truncate text-xs text-muted">{message}</p>}
    </div>
  );
};
