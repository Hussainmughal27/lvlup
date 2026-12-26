import { useState } from 'react';
import { AudioLines, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { currentSong, next, prev, seek, stop, toggle, usePlayer } from '../utils/musicPlayer';
import { Sheet } from './ui/Sheet';

export function MiniPlayer({ aboveTabs }: { aboveTabs: boolean }) {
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
          <div className="transport justify-between">
            <strong className="truncate">{song.name}</strong>
            <button aria-label="Close" onClick={() => setExpanded(false)}><X /></button>
          </div>
          <input type="range" aria-label="Playback position" className="h-11 w-full accent-accent"
            max={player.duration} value={player.time} step="any"
            onChange={event => seek(event.currentTarget.valueAsNumber)} />
          <div className="transport justify-center gap-4">
            <button aria-label="Previous track" onClick={prev}><SkipBack size={20} /></button>
            {controls}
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
