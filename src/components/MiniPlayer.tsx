import { useState } from 'react';
import { AudioLines, Plus, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { currentSong, next, play, prev, seek, stop, toggle, usePlayer } from '../utils/musicPlayer';
import { fmt, useSongPicker } from './useSongPicker';
import { Sheet } from './ui/Sheet';
import { useSpotifyPlayer } from '../utils/spotifyPlayer';
import { BarTab, useSwipeAway } from './SwipeAway';

export function MiniPlayer({ aboveTabs }: { aboveTabs: boolean }) {
  const { picker, note, choose } = useSongPicker();
  const player = usePlayer();
  const spotify = useSpotifyPlayer();
  const [expanded, setExpanded] = useState(false);
  const song = currentSong(player);
  const swipe = useSwipeAway((handle) => handle.closest<HTMLElement>('.music-strip'), () => setExpanded(true));
  if (!song || !player.started) return null;
  if (spotify.item && spotify.front === 'spotify') return null;

  const status = player.error ? 'Playback failed' : player.playing ? 'Playing' : 'Paused';
  const Transport = player.playing ? Pause : Play;
  const controls = (
    <>
      <button aria-label={player.error ? 'Retry' : player.playing ? 'Pause' : 'Play'} onClick={() => void toggle()}>
        <Transport size={22} />
      </button>
      <button aria-label="Next track" onClick={() => next(false)}><SkipForward size={20} /></button>
    </>
  );

  if (spotify.tucked) return <BarTab side={spotify.tucked} playing={player.playing} />;

  return (
    <>
      <section aria-label="Local music" className={`music-strip transport ${aboveTabs ? 'above-tabs' : ''}`}>
        <button className="min-w-0 flex-1 touch-pan-y gap-3 text-left select-none" {...swipe}>
          <span aria-hidden="true" className="ring-art size-9 shrink-0 rounded-md" />
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-sm">{song.name}</strong>
            <span className="block text-xs text-muted">{status} · Local file</span>
          </span>
        </button>
        {controls}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-line">
          <span className="block h-full bg-signal" style={{ width: `${player.duration ? (player.time / player.duration) * 100 : 0}%` }} />
        </span>
      </section>
      {expanded && (
        <Sheet label="Playback controls" onClose={() => setExpanded(false)}>
          <div className="flex items-center justify-between">
            <h2 className="heading">Music</h2>
            <button className="grid size-11 place-items-center" aria-label="Close" onClick={() => setExpanded(false)}><X /></button>
          </div>
          <div aria-hidden="true" className="ring-art mx-auto mt-1 size-32 [@media(max-height:700px)]:size-16 rounded-xl" />
          <p className="mt-3 line-clamp-2 text-center text-lg font-bold [overflow-wrap:anywhere]">{song.name}</p>
          <p className="text-center text-sm text-muted">{status} · Local file</p>
          <input type="range" aria-label="Playback position" className="mt-2 h-11 w-full accent-accent"
            max={player.duration || 1} value={player.time} disabled={!player.duration} step="any"
            onChange={event => seek(event.currentTarget.valueAsNumber)} />
          <div className="flex justify-between text-xs text-muted tabular-nums">
            <span>{fmt(player.time)}</span><span>{fmt(player.duration)}</span>
          </div>
          <div className="transport justify-center gap-6 py-2">
            <button aria-label="Previous track" onClick={prev}><SkipBack /></button>
            <button aria-label={player.playing ? 'Pause' : 'Play'} className="size-16 rounded-full bg-signal text-signal-ink" onClick={() => void toggle()}>
              <Transport fill="currentColor" size={28} />
            </button>
            <button aria-label="Next track" onClick={() => next(false)}><SkipForward /></button>
          </div>
          {picker}
          <div className="mt-3 flex items-center justify-between border-y border-line">
            <h3 className="font-bold">Queue</h3>
            <button className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent" onClick={choose}><Plus size={16} />Add songs</button>
          </div>
          {note && <p role="status" className="text-sm text-muted">{note}</p>}
          <div className="max-h-36 divide-y divide-line overflow-auto">
            {player.queue.map((track, i) => (
              <button key={track.id} onClick={() => play(player.queue, track.id)} aria-current={track.id === song.id}
                className="flex min-h-12 w-full items-center gap-3 text-left text-sm aria-current:text-accent">
                <span className="grid w-5 place-items-center">{track.id === song.id ? <AudioLines size={16} /> : i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{track.name}</span>
              </button>
            ))}
          </div>
          <button className="mt-3 min-h-11 w-full text-sm font-semibold" onClick={() => {
            setExpanded(false);
            stop();
          }}>Stop music</button>
        </Sheet>
      )}
    </>
  );
}
