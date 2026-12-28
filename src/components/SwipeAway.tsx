import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { setTucked } from '../utils/spotifyPlayer';
import { MusicBars } from './MusicBars';

/**
 * Tap to open, swipe left or right to tuck the whole bar against that edge.
 * `bar` finds the element that should follow the finger.
 */
export function useSwipeAway(bar: (handle: HTMLElement) => HTMLElement | null, onTap: () => void) {
  const start = useRef<number | null>(null);
  const moved = useRef(false);

  const settle = (handle: HTMLElement, x: string) => {
    const el = bar(handle);
    if (!el) return;
    el.style.transition = 'transform 180ms ease-out';
    el.style.transform = x;
  };

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      start.current = e.clientX;
      moved.current = false;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (start.current === null) return;
      const dx = e.clientX - start.current;
      if (Math.abs(dx) > 8) moved.current = true;
      const el = bar(e.currentTarget);
      if (el && moved.current) {
        el.style.transition = 'none';
        el.style.transform = `translateX(${dx}px)`;
      }
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (start.current === null) return;
      const dx = e.clientX - start.current;
      start.current = null;
      const handle = e.currentTarget;
      if (Math.abs(dx) < 72) return settle(handle, '');
      settle(handle, `translateX(${dx < 0 ? -110 : 110}%)`);
      window.setTimeout(() => {
        settle(handle, '');
        setTucked(dx < 0 ? 'left' : 'right');
      }, 180);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      start.current = null;
      settle(e.currentTarget, '');
    },
    // A click also follows a swipe, and comes from the keyboard without any pointer.
    onClick: (e: MouseEvent) => {
      if (!moved.current || e.detail === 0) onTap();
      moved.current = false;
    },
  };
}

/** The small arrow left at the edge after a bar is swiped away. */
export function BarTab({ side, playing }: { side: 'left' | 'right'; playing: boolean }) {
  return (
    <button type="button" className={`bar-tab bar-tab--${side}`} onClick={() => setTucked(null)} aria-label="Show music player">
      {side === 'left' ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      {playing && <MusicBars on />}
    </button>
  );
}
