import React, { useEffect, useRef, useState } from 'react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { SpokenText } from '../SpokenText';
import { Button } from '../ui/Button';
import { PlayerFooter } from './PlayerFooter';
import { t } from '../../i18n';
import { playRestDoneSound } from '../../utils/sound';

interface RestViewProps {
  endAt: number;
  totalMs: number;
  exerciseName: string;
  nextTitle: string;
  nextDetail: string;
  frames: string[];
  message?: string | null;
  onAdjust: (deltaSeconds: number) => void;
  onContinue: () => void;
}

const GO_VISIBLE_MS = 3000;
const URGENT_MS = 10000;
const SWIPE_PX = 220; // long on purpose, so a stray hand never skips the rest
const WARN = '#fbbf24';
const RADIUS = 100;
const CIRC = 2 * Math.PI * RADIUS;

export const RestView: React.FC<RestViewProps> = ({
  endAt,
  totalMs,
  exerciseName,
  nextTitle,
  nextDetail,
  frames,
  message,
  onAdjust,
  onContinue,
}) => {
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, endAt - Date.now()));
  const continueRef = useRef(onContinue);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lastBuzz = useRef<number | null>(null);
  useEffect(() => {
    continueRef.current = onContinue;
  });

  // Depends only on endAt: re-renders never restart the beep or the countdown.
  useEffect(() => {
    let finished = false;
    let moved = false;

    const tick = () => {
      const diff = endAt - Date.now();
      if (diff > 0) {
        setRemainingMs(diff);
        return;
      }
      setRemainingMs(0);

      if (diff <= -GO_VISIBLE_MS) {
        if (!moved) {
          moved = true;
          continueRef.current();
        }
        return;
      }
      if (!finished) {
        finished = true;
        navigator.vibrate?.([200, 100, 200]);
        void playRestDoneSound();
      }
    };

    // A light tick for each of the last three seconds
    const buzz = () => {
      const left = Math.ceil((endAt - Date.now()) / 1000);
      if (left >= 1 && left <= 3 && lastBuzz.current !== left) {
        lastBuzz.current = left;
        navigator.vibrate?.(12);
      }
    };

    tick();
    const interval = window.setInterval(() => {
      tick();
      buzz();
    }, 250);
    const onVisible = () => tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endAt]);

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const finishedNow = remainingMs <= 0;
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  const fraction = totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0;
  const urgent = remainingMs > 0 && remainingMs <= URGENT_MS;
  const ringColor = urgent ? WARN : 'var(--color-accent)';

  return (
    <>
      <div
        className="anim-page flex flex-col items-center px-4 pt-6 pb-40"
        onTouchStart={(e) => {
          const t0 = e.touches[0];
          touchStart.current = t0 ? { x: t0.clientX, y: t0.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touchStart.current;
          touchStart.current = null;
          const end = e.changedTouches[0];
          if (!start || !end) return;
          const up = start.y - end.clientY;
          if (up > SWIPE_PX && Math.abs(end.clientX - start.x) < up / 2) onContinue();
        }}
      >
        <p className="section-label">{t('player.restTitle')}</p>

        <div className="rest-ring-in relative mt-6 h-[260px] w-[260px]">
          <svg
            viewBox="0 0 240 240"
            className={`h-full w-full -rotate-90 ${finishedNow ? 'rest-snap' : ''}`}
            style={{ filter: `drop-shadow(0 0 ${urgent || finishedNow ? 14 : 8}px ${ringColor})` }}
          >
            <circle cx="120" cy="120" r={RADIUS} className="fill-none stroke-elevated" strokeWidth="8" />
            <circle
              cx="120"
              cy="120"
              r={RADIUS}
              fill="none"
              stroke={ringColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - (finishedNow ? 1 : fraction))}
              style={{ transition: 'stroke-dashoffset 260ms linear, stroke 400ms ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {finishedNow ? (
              <span className="anim-pop num-xl text-accent">{t('timer.go')}</span>
            ) : (
              <span
                key={totalSeconds}
                className={`rest-digit num-xl ${urgent ? 'rest-pulse' : ''}`}
                style={urgent ? { color: WARN } : undefined}
                aria-live="off"
              >
                {mm}:{ss}
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 [box-shadow:var(--card-shadow)]">
          {frames.length > 0 && (
            <div className="h-14 w-14 shrink-0">
              <ExerciseAnimation variant="thumb" frames={frames} alt={exerciseName} />
            </div>
          )}
          <div className="min-w-0">
            <p className="section-label">{t('player.nextUp')}</p>
            <p className="heading truncate">{nextTitle}</p>
            <p className="font-mono text-sm font-semibold text-muted">{nextDetail}</p>
          </div>
        </div>

        <div className="mt-4 grid w-full grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => onAdjust(-15)}>
            {t('timer.minus15')}
          </Button>
          <Button variant="secondary" onClick={() => onAdjust(15)}>
            {t('timer.plus15')}
          </Button>
        </div>

        {message && (
          <SpokenText
            text={message}
            className="mt-5 w-full rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-left text-sm leading-relaxed font-bold text-accent"
          />
        )}

      </div>

      <PlayerFooter>
        <Button size="lg" full variant={finishedNow ? 'primary' : 'ghost'} onClick={onContinue}>
          {finishedNow ? t('player.startNextSet') : 'Skip rest'}
        </Button>
      </PlayerFooter>
    </>
  );
};
