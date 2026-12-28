import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { moveTab, setTucked, useSpotifyPlayer } from '../utils/spotifyPlayer';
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

/**
 * The arrow left after a bar is swiped away. It starts beside the Start button, can be dragged
 * up, down or to the other side, and clicks back into that place when dropped close to it.
 */
export function BarTab({ side, playing }: { side: 'left' | 'right'; playing: boolean }) {
  const { tabY } = useSpotifyPlayer();
  const from = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  const drop = (el: HTMLElement) => {
    const was = el.getBoundingClientRect();
    el.style.transform = '';
    const inline = el.style.bottom;
    el.style.bottom = '';
    el.classList.remove('bar-tab--free');
    const home = parseFloat(getComputedStyle(el).bottom);
    el.style.bottom = inline;
    const wanted = window.innerHeight - was.bottom;
    const y = wanted < home + 48 ? null : Math.min(wanted, window.innerHeight - was.height - 72);
    moveTab(was.left + was.width / 2 < window.innerWidth / 2 ? 'left' : 'right', y);
    // Glide from where the finger let go to where it settles.
    requestAnimationFrame(() => {
      el.classList.toggle('bar-tab--free', y !== null);
      el.style.bottom = y === null ? '' : `${y}px`;
      const now = el.getBoundingClientRect();
      el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], {
        duration: 220,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    });
  };

  return createPortal(
    <button
      type="button"
      className={`bar-tab bar-tab--${side} ${tabY === null ? '' : 'bar-tab--free'}`}
      style={tabY === null ? undefined : { bottom: tabY }}
      aria-label="Show music player"
      onPointerDown={(e) => {
        from.current = { x: e.clientX, y: e.clientY };
        moved.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!from.current) return;
        const dx = e.clientX - from.current.x;
        const dy = e.clientY - from.current.y;
        if (Math.hypot(dx, dy) > 8) moved.current = true;
        if (moved.current) e.currentTarget.style.transform = `translate(${dx}px, ${dy}px)`;
      }}
      onPointerUp={(e) => {
        from.current = null;
        if (moved.current) drop(e.currentTarget);
      }}
      onPointerCancel={(e) => {
        from.current = null;
        e.currentTarget.style.transform = '';
      }}
      onClick={(e) => {
        if (!moved.current || e.detail === 0) setTucked(null);
        moved.current = false;
      }}
    >
      {side === 'left' ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      {playing && <MusicBars on />}
    </button>,
    document.body,
  );
}
