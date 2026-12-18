import { useSyncExternalStore } from 'react';
import { Song } from './musicStore';

/**
 * One player for the whole app, so a song keeps playing while you move between pages
 * (and into a workout). The screen only shows and controls it.
 */
export interface PlayerState {
  queue: Song[];
  index: number;
  playing: boolean;
  time: number;
  duration: number;
  error: boolean;
}

let audio: HTMLAudioElement | null = null;
let url: string | null = null;
let state: PlayerState = { queue: [], index: -1, playing: false, time: 0, duration: 0, error: false };
const listeners = new Set<() => void>();

const emit = (patch: Partial<PlayerState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const el = (): HTMLAudioElement => {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'auto';
  audio.addEventListener('play', () => emit({ playing: true }));
  audio.addEventListener('pause', () => emit({ playing: false }));
  audio.addEventListener('timeupdate', () => emit({ time: audio?.currentTime ?? 0 }));
  audio.addEventListener('loadedmetadata', () => emit({ duration: audio?.duration || 0 }));
  audio.addEventListener('ended', () => next(true));
  audio.addEventListener('error', () => emit({ error: true, playing: false }));
  return audio;
};

const setMediaSession = (song: Song) => {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: song.name, artist: 'ATROVA' });
  navigator.mediaSession.setActionHandler('play', () => void toggle());
  navigator.mediaSession.setActionHandler('pause', () => void toggle());
  navigator.mediaSession.setActionHandler('previoustrack', () => prev());
  navigator.mediaSession.setActionHandler('nexttrack', () => next(false));
};

function load(index: number, autoplay: boolean) {
  const song = state.queue[index];
  if (!song) return;
  const a = el();
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(song.blob);
  a.src = url;
  emit({ index, time: 0, duration: 0, error: false });
  setMediaSession(song);
  if (autoplay) void a.play().catch(() => emit({ playing: false }));
}

/** Play a song from a list. The list becomes the queue. */
export function play(queue: Song[], id: string) {
  const index = queue.findIndex((s) => s.id === id);
  if (index < 0) return;
  const current = state.queue[state.index];
  if (current?.id === id && audio) {
    state = { ...state, queue };
    void toggle();
    return;
  }
  state = { ...state, queue };
  load(index, true);
}

export async function toggle() {
  const a = el();
  if (!a.src) return;
  if (a.paused) await a.play().catch(() => emit({ playing: false }));
  else a.pause();
}

export function next(fromEnd: boolean) {
  if (state.queue.length === 0) return;
  const i = state.index + 1;
  if (i >= state.queue.length) {
    if (fromEnd) {
      // end of the list: start over, paused
      load(0, false);
      return;
    }
    load(0, true);
    return;
  }
  load(i, true);
}

export function prev() {
  const a = el();
  if (a.currentTime > 3 || state.index <= 0) {
    a.currentTime = 0;
    return;
  }
  load(state.index - 1, true);
}

export function seek(seconds: number) {
  const a = el();
  if (a.src) a.currentTime = seconds;
}

/** Keep the queue in step when songs are added or removed. Stops playback if the current song is gone. */
export function syncQueue(queue: Song[]) {
  const current = state.queue[state.index];
  if (!current) {
    state = { ...state, queue };
    listeners.forEach((l) => l());
    return;
  }
  const index = queue.findIndex((s) => s.id === current.id);
  if (index < 0) {
    stop();
    emit({ queue });
    return;
  }
  emit({ queue, index });
}

export function stop() {
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  if (url) URL.revokeObjectURL(url);
  url = null;
  emit({ index: -1, playing: false, time: 0, duration: 0, error: false });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const usePlayer = (): PlayerState => useSyncExternalStore(subscribe, () => state);

export const currentSong = (s: PlayerState): Song | undefined => s.queue[s.index];
