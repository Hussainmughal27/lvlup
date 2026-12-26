import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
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
      className="anim-sheet fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.35)]"
    >
      <div className="absolute inset-x-0 top-0 h-[3px] bg-line">
        <div
          className="h-full transition-[width] duration-300 ease-linear"
          style={{ width: `${pct}%`, background: urgent ? '#fbbf24' : 'var(--color-accent)' }}
        />
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onAdjust(-15)} aria-label="15 seconds less" className="flex h-11 w-14 items-center justify-center rounded-xl border border-line bg-bg active:bg-elevated">
          <Minus className="mr-0.5 h-4 w-4" />
          <span className="font-mono text-xs font-bold">15</span>
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className={`num-display text-[28px] leading-none font-black ${finished ? 'text-accent' : urgent ? 'text-amber-300' : ''}`}>
            {finished ? 'Go' : clock}
          </p>
          <p className="mt-1 truncate text-[11px] font-semibold text-muted">{message ?? 'Rest'}</p>
        </div>
        <button type="button" onClick={() => onAdjust(15)} aria-label="15 seconds more" className="flex h-11 w-14 items-center justify-center rounded-xl border border-line bg-bg active:bg-elevated">
          <Plus className="mr-0.5 h-4 w-4" />
          <span className="font-mono text-xs font-bold">15</span>
        </button>
        <button type="button" onClick={onDone} className="flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-extrabold text-accent-ink active:opacity-80">
          Skip
        </button>
      </div>
    </div>
  );
};
