import { useState } from 'react';
import { AudioLines, Plus, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { currentSong, next, play, prev, seek, stop, toggle, usePlayer } from '../utils/musicPlayer';
import { fmt, useSongPicker } from './useSongPicker';
import { Sheet } from './ui/Sheet';

export function MiniPlayer({ aboveTabs }: { aboveTabs: boolean }) {
  const { picker, note, choose } = useSongPicker();
  const player = usePlayer();
  const [expanded, setExpanded] = useState(false);
  const song = currentSong(player);
  if (!song || !player.started) return null;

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

  return (
    <>
      <section aria-label="Local music" className={`music-strip transport ${aboveTabs ? 'above-tabs' : ''}`}>
        <button className="min-w-0 flex-1 gap-3 text-left" onClick={() => setExpanded(true)}>
          <AudioLines className={player.playing ? 'text-accent' : 'text-muted'} />
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-sm">{song.name}</strong>
            <span className="block text-xs text-muted">{status} · Local file</span>
          </span>
        </button>
        {controls}
      </section>
      {expanded && (
        <Sheet label="Playback controls" onClose={() => setExpanded(false)}>
          <div className="flex items-center gap-3">
            <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-elevated text-accent"><AudioLines size={32} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-bold">{song.name}</h2>
              <p className="text-sm text-muted">{status} · Local file</p>
            </div>
            <button className="grid size-11 place-items-center" aria-label="Close" onClick={() => setExpanded(false)}><X /></button>
          </div>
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
                <span className="truncate">{track.name}</span>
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
