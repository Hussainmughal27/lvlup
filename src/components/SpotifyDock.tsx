import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { BarTab, useSwipeAway } from './SwipeAway';
import { embedHeight, embedUrl, loadSpotify, SpotifyItem } from '../utils/spotify';
import { EmbedController, loadSpotifyApi } from '../utils/spotifyApi';
import { bringToFront, loadInSpotify, setSpotifyPlaying, useSpotifyPlayer } from '../utils/spotifyPlayer';
import { toggle as toggleLocal, usePlayer } from '../utils/musicPlayer';

const uri = (item: SpotifyItem) => `spotify:${item.kind}:${item.id}`;

/**
 * The one Spotify player, kept mounted so the music never stops between screens.
 * It shows in place on the Music screen and as a bar elsewhere, which opens into a sheet.
 * The bar is Spotify's own compact player, so it carries each song's cover and colour.
 */
export function SpotifyDock({ aboveTabs, hidden }: { aboveTabs: boolean; hidden: boolean }) {
  const { item, slot, front, tucked } = useSpotifyPlayer();
  return item ? <Dock item={item} slot={slot} front={front} tucked={tucked} hidden={hidden} aboveTabs={aboveTabs} /> : null;
}

interface DockProps {
  item: SpotifyItem;
  slot: HTMLElement | null;
  front: 'spotify' | 'local';
  aboveTabs: boolean;
  tucked: 'left' | 'right' | null;
  /** Screens whose own buttons sit at the bottom: the music goes on, the bar stays away. */
  hidden: boolean;
}

function Dock({ item, slot, front, tucked, hidden, aboveTabs }: DockProps) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [plain, setPlain] = useState(false);
  const [reload, setReload] = useState(0);
  const holder = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const controller = useRef<EmbedController | null>(null);
  const latest = useRef(item);
  latest.current = item;
  const local = usePlayer();
  const inline = slot !== null;

  useEffect(() => {
    let alive = true;
    void loadSpotifyApi()
      .then((api) => {
        if (!alive || !holder.current) return;
        const target = document.createElement('div');
        holder.current.appendChild(target);
        const first = latest.current;
        api.createController(target, { uri: uri(first), width: '100%', height: '100%' }, (c) => {
          if (!alive) return c.destroy();
          controller.current = c;
          c.addListener('playback_update', (e) => {
            setPlaying(!e.data.isPaused);
            setSpotifyPlaying(!e.data.isPaused);
          });
          if (latest.current.id !== first.id) c.loadUri(uri(latest.current));
        });
      })
      .catch(() => alive && setPlain(true));
    return () => {
      alive = false;
      controller.current?.destroy();
      controller.current = null;
      setSpotifyPlaying(false);
    };
  }, []);

  useEffect(() => {
    controller.current?.loadUri(uri(item));
    setPlaying(false);
    setSpotifyPlaying(false);
  }, [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only one song at a time: whichever starts last pauses the other.
  useEffect(() => {
    if (!playing) return;
    bringToFront('spotify');
    if (local.playing) void toggleLocal();
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!local.playing) return;
    bringToFront('local');
    if (playing) controller.current?.togglePlay();
    // Without the API the player cannot be paused, only reloaded.
    else if (plain) setReload((n) => n + 1);
  }, [local.playing]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (inline) setOpen(false);
  }, [inline]);

  // On the Music screen, lie exactly over the space left for the player, and stay under the tab bar.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (!slot) {
      el.style.cssText = '';
      return;
    }
    let frame = 0;
    const follow = () => {
      const to = slot.getBoundingClientRect();
      const tabTop = document.querySelector('.tabbar')?.getBoundingClientRect().top ?? window.innerHeight;
      el.style.cssText = `position:absolute;top:${to.top + window.scrollY}px;left:${to.left + window.scrollX}px;width:${to.width}px;height:${to.height}px;clip-path:inset(0 0 ${Math.max(0, to.bottom - tabTop)}px 0)`;
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [slot, item.id]);

  const sheet = !inline && open;
  const shown = !inline && !sheet && !hidden && !(local.started && front === 'local');
  const bar = shown && !tucked;
  const swipe = useSwipeAway((handle) => handle.parentElement, () => setOpen(true));
  // Loaded but out of sight while the phone's own music has the bar.
  const away = !inline && !sheet && !bar;

  return createPortal(
    <>
      {sheet && <div className="anim-fade fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)} />}
      <div
        ref={panel}
        role={sheet ? 'dialog' : undefined}
        aria-label={inline ? undefined : 'Spotify'}
        className={inline ? 'z-20' : sheet ? 'spotify-sheet anim-sheet' : away ? 'spotify-away' : `spotify-mini ${aboveTabs ? 'above-tabs' : ''}`}
        inert={away}
      >
        {sheet && (
          <>
            <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between">
              <h2 className="heading">Spotify</h2>
              <button className="grid size-11 place-items-center" aria-label="Close" onClick={() => setOpen(false)}><X /></button>
            </div>
          </>
        )}
        <div ref={holder} className="spotify-frame min-w-0 flex-1 overflow-hidden rounded-2xl" style={{ height: inline ? '100%' : sheet ? embedHeight(item.kind) : 54 }}>
          {plain && (
            <iframe
              key={`${item.id}-${reload}`}
              title={`Spotify: ${item.label}`}
              src={embedUrl(item)}
              width="100%"
              height="100%"
              style={{ border: 0, colorScheme: 'normal' }}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            />
          )}
        </div>
        {sheet && (
          <>
            <h3 className="mt-3 border-y border-line py-2 font-bold">Saved</h3>
            <div className="max-h-36 divide-y divide-line overflow-auto">
              {loadSpotify().map((i) => (
                <button key={i.id} onClick={() => loadInSpotify(i)} aria-current={i.id === item.id}
                  className="flex min-h-12 w-full items-center text-left text-sm aria-current:text-accent">
                  <span className="min-w-0 flex-1 truncate">{i.label}</span>
                </button>
              ))}
            </div>
            <a href={`https://open.spotify.com/${item.kind}/${item.id}`} target="_blank" rel="noreferrer"
              className="mt-3 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-accent">
              Full song in the Spotify app <ExternalLink size={16} />
            </a>
            <button className="min-h-11 w-full text-sm font-semibold" onClick={() => loadInSpotify(null)}>Stop Spotify</button>
          </>
        )}
        {/* Covers Spotify's bar except its play button, so a tap opens and a swipe tucks it away. */}
        {bar && <button type="button" className="spotify-touch" aria-label="Open Spotify" {...swipe} />}
      </div>
      {shown && tucked && <BarTab side={tucked} playing={playing} />}
    </>,
    document.body,
  );
}
