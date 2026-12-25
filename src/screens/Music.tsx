import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Music2, Pause, Play, Plus, SkipBack, SkipForward, Trash2, X } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Song, addSongs, listSongs, removeSong } from '../utils/musicStore';
import { currentSong, next, play, prev, seek, syncQueue, toggle, usePlayer } from '../utils/musicPlayer';
import {
  SpotifyItem,
  defaultLabel,
  embedHeight,
  embedUrl,
  fetchTitle,
  loadSpotify,
  parseSpotify,
  saveSpotify,
} from '../utils/spotify';

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

const mb = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

/** Bars that move while a song plays. */
const Bars: React.FC<{ on: boolean }> = ({ on }) => (
  <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="w-[3px] rounded-full bg-accent"
        style={{
          height: on ? undefined : '35%',
          animation: on ? `music-bar 0.9s ease-in-out ${i * 0.18}s infinite alternate` : undefined,
          minHeight: 4,
        }}
      />
    ))}
  </span>
);

const MySongs: React.FC = () => {
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [note, setNote] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const player = usePlayer();
  const now = currentSong(player);

  useEffect(() => {
    let alive = true;
    void listSongs().then((s) => {
      if (!alive) return;
      setSongs(s);
      syncQueue(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setNote('');
    try {
      const { added, skipped } = await addSongs(Array.from(files));
      const all = await listSongs();
      setSongs(all);
      syncQueue(all);
      if (skipped > 0) setNote(`${skipped} file${skipped > 1 ? 's were' : ' was'} not audio and skipped.`);
      else if (added.length === 0) setNote('No songs were added.');
    } catch {
      setNote('Could not save the songs. Your phone may be out of space.');
    }
    if (input.current) input.current.value = '';
  };

  const remove = async (s: Song) => {
    if (!window.confirm(`Remove "${s.name}" from ATROVA? The file on your phone is not touched.`)) return;
    await removeSong(s.id);
    const all = await listSongs();
    setSongs(all);
    syncQueue(all);
  };

  const list = songs ?? [];

  return (
    <div className="space-y-4">
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac"
        multiple
        className="hidden"
        onChange={(e) => void onFiles(e.target.files)}
      />

      {now && (
        <section className="soft-glass rounded-3xl border p-4">
          <p className="section-label">{player.playing ? 'Now playing' : 'Paused'}</p>
          <p className="mt-1 truncate text-lg font-extrabold">{now.name}</p>
          {player.error && <p className="mt-1 text-xs font-semibold text-danger">This file could not be played.</p>}
          <input
            type="range"
            aria-label="Seek"
            min={0}
            max={Math.max(1, Math.floor(player.duration))}
            value={Math.min(Math.floor(player.time), Math.floor(player.duration) || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            className="mt-3 h-1.5 w-full accent-[var(--color-accent)]"
          />
          <div className="mt-1 flex justify-between font-mono text-xs text-muted">
            <span>{fmt(player.time)}</span>
            <span>{fmt(player.duration)}</span>
          </div>
          <div className="mt-2 flex items-center justify-center gap-6">
            <button type="button" onClick={prev} aria-label="Previous" className="flex h-12 w-12 items-center justify-center active:opacity-60">
              <SkipBack className="h-6 w-6" fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={() => void toggle()}
              aria-label={player.playing ? 'Pause' : 'Play'}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink active:scale-95"
            >
              {player.playing ? <Pause className="h-6 w-6" fill="currentColor" /> : <Play className="ml-0.5 h-6 w-6" fill="currentColor" />}
            </button>
            <button type="button" onClick={() => next(false)} aria-label="Next" className="flex h-12 w-12 items-center justify-center active:opacity-60">
              <SkipForward className="h-6 w-6" fill="currentColor" />
            </button>
          </div>
        </section>
      )}

      {songs !== null && list.length === 0 ? (
        <section className="soft-glass flex flex-col items-center rounded-3xl border px-6 py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-elevated text-accent">
            <Music2 className="h-7 w-7" />
          </span>
          <h2 className="heading mt-4">Your own workout music</h2>
          <p className="mt-1.5 max-w-[260px] text-sm text-muted">Add songs from your phone. They stay on this device and play while you train.</p>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="mt-5 flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-bold text-accent-ink active:scale-[0.97]"
          >
            <Plus className="h-5 w-5" strokeWidth={2.6} /> Add songs
          </button>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="heading">Songs</h2>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex min-h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-bold text-accent active:bg-elevated"
            >
              <Plus className="h-4 w-4" strokeWidth={2.6} /> Add
            </button>
          </div>
          <div className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
            {list.map((s) => {
              const on = now?.id === s.id;
              return (
                <div key={s.id} className="flex min-h-16 items-center gap-1 pr-1 pl-4">
                  <button
                    type="button"
                    onClick={() => play(list, s.id)}
                    aria-label={`${on && player.playing ? 'Pause' : 'Play'} ${s.name}`}
                    className="flex min-h-16 min-w-0 flex-1 items-center gap-3 text-left active:opacity-70"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-elevated">
                      {on ? <Bars on={player.playing} /> : <Play className="ml-0.5 h-4 w-4 text-muted" fill="currentColor" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] font-bold ${on ? 'text-accent' : ''}`}>{s.name}</span>
                      <span className="block text-xs text-muted">{mb(s.size)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(s)}
                    aria-label={`Remove ${s.name}`}
                    className="flex h-11 w-11 items-center justify-center text-muted active:text-danger"
                  >
                    <Trash2 className="h-[18px] w-[18px]" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {note && <p className="text-xs font-semibold text-muted">{note}</p>}
    </div>
  );
};

const SpotifyTab: React.FC = () => {
  const [items, setItems] = useState<SpotifyItem[]>(loadSpotify);
  const [active, setActive] = useState<string | null>(() => loadSpotify()[0]?.id ?? null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (list: SpotifyItem[]) => {
    setItems(list);
    saveSpotify(list);
  };

  const add = async () => {
    const parsed = parseSpotify(text);
    if (!parsed) {
      setError('Paste a Spotify link, for example a playlist or album link from the Spotify app (Share, Copy link).');
      return;
    }
    setError('');
    const existing = items.find((i) => i.id === parsed.id);
    if (existing) {
      setActive(existing.id);
      setText('');
      return;
    }
    setBusy(true);
    const label = await fetchTitle(parsed.kind, parsed.id);
    setBusy(false);
    update([{ id: parsed.id, kind: parsed.kind, label }, ...items]);
    setActive(parsed.id);
    setText('');
  };

  const remove = (id: string) => {
    const list = items.filter((i) => i.id !== id);
    update(list);
    if (active === id) setActive(list[0]?.id ?? null);
  };

  const current = items.find((i) => i.id === active);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Paste a Spotify link"
          aria-label="Spotify link"
          className="soft-glass min-h-12 min-w-0 flex-1 rounded-xl border px-4 text-[15px] outline-none focus:border-accent"
        />
        <button
          type="button"
          onClick={() => void add()}
          disabled={busy || text.trim() === ''}
          className="min-h-12 shrink-0 rounded-xl bg-accent px-5 text-[15px] font-bold text-accent-ink disabled:opacity-50"
        >
          {busy ? '…' : 'Add'}
        </button>
      </div>
      {error && <p className="text-xs font-semibold text-danger">{error}</p>}

      {current && (
        <div className="overflow-hidden rounded-2xl">
          <iframe
            key={current.id}
            title={`Spotify: ${current.label}`}
            src={embedUrl(current)}
            width="100%"
            height={embedHeight(current.kind)}
            style={{ border: 0, colorScheme: 'normal' }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      )}

      {items.length > 0 && (
        <section className="space-y-3">
          <h2 className="heading">Saved</h2>
          <div className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border">
            {items.map((i) => (
              <div key={i.id} className="flex min-h-14 items-center pr-1 pl-4">
                <button
                  type="button"
                  onClick={() => setActive(i.id)}
                  className="flex min-h-14 min-w-0 flex-1 flex-col justify-center text-left active:opacity-70"
                >
                  <span className={`truncate text-[15px] font-bold ${i.id === active ? 'text-accent' : ''}`}>{i.label}</span>
                  <span className="text-xs text-muted">{defaultLabel(i.kind)}</span>
                </button>
                <button type="button" onClick={() => remove(i.id)} aria-label={`Remove ${i.label}`} className="flex h-11 w-11 items-center justify-center text-muted active:text-danger">
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed text-muted">
          {items.length === 0
            ? 'In Spotify, open a playlist, tap Share, then Copy link, and paste it here. '
            : ''}
          Songs play in Spotify&apos;s own player. Sign in to Spotify in this browser to hear full songs, otherwise you get previews.
        </p>
        <a
          href="https://open.spotify.com"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-10 shrink-0 items-center gap-1 text-xs font-bold text-accent"
        >
          Spotify <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
};

export const Music: React.FC = () => {
  const [tab, setTab] = useState<'mine' | 'spotify'>('mine');
  return (
    <div className="space-y-4 px-4 pt-4 tab-page">
      <PageHeader title="Music" back="/" />
      <div role="tablist" className="soft-glass grid grid-cols-2 gap-1 rounded-2xl border p-1">
        {(
          [
            ['mine', 'My music'],
            ['spotify', 'Spotify'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-xl text-sm font-bold ${tab === id ? 'bg-elevated text-ink' : 'text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'mine' ? <MySongs /> : <SpotifyTab />}
    </div>
  );
};
