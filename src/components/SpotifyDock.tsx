import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { embedUrl } from '../utils/spotify';
import { loadInSpotify, useSpotifyPlayer } from '../utils/spotifyPlayer';

/** The one Spotify player. It stays mounted and only moves, because an iframe reloads if re-created. */
export function SpotifyDock({ aboveTabs }: { aboveTabs: boolean }) {
  const { item, slot } = useSpotifyPlayer();
  const box = useRef<HTMLElement>(null);

  // On the Music screen, lie exactly over the space left for the player.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!slot) {
      el.style.cssText = '';
      return;
    }
    let frame = 0;
    const follow = () => {
      const to = slot.getBoundingClientRect();
      const from = (el.offsetParent ?? document.body).getBoundingClientRect();
      el.style.cssText = `position:absolute;top:${to.top - from.top}px;left:${to.left - from.left}px;width:${to.width}px;height:${to.height}px`;
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [slot, item]);

  if (!item) return null;

  return (
    <section
      ref={box}
      aria-label="Spotify player"
      className={slot ? 'z-20 overflow-hidden rounded-2xl' : `spotify-mini ${aboveTabs ? 'above-tabs' : ''}`}
    >
      <iframe
        key={item.id}
        title={`Spotify: ${item.label}`}
        src={embedUrl(item)}
        className="h-full min-w-0 flex-1"
        width="100%"
        height="100%"
        style={{ border: 0, colorScheme: 'normal' }}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      />
      {!slot && (
        <button
          type="button"
          onClick={() => loadInSpotify(null)}
          aria-label="Close Spotify player"
          className="grid w-11 shrink-0 place-items-center text-muted active:text-ink"
        >
          <X size={18} />
        </button>
      )}
    </section>
  );
}
