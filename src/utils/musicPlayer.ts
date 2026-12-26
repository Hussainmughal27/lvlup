import { useSyncExternalStore } from 'react';
import { Song } from './musicStore';

/**
 * One player for the whole app, so a song keeps playing while you move between pages
 * (and into a workout). The screen only shows and controls it.
 */
export interface PlayerState {
  queue: Song[];
  index: number;
  started: boolean;
  playing: boolean;
  time: number;
  duration: number;
  error: boolean;
}

let audio: HTMLAudioElement | null = null;
let url: string | null = null;
let state: PlayerState = { queue: [], index: -1, started: false, playing: false, time: 0, duration: 0, error: false };
const listeners = new Set<() => void>();

const emit = (patch: Partial<PlayerState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const el = (): HTMLAudioElement => {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'auto';
  const player = audio;
  player.addEventListener('playing', () => {
    if (!player.paused && url) {
      emit({ started: true, playing: true, error: false });
      updateSession();
    }
  });
  player.addEventListener('pause', () => {
    if (!player.paused) return;
    emit({ playing: false });
    updateSession();
  });
  player.addEventListener('timeupdate', () => emit({ time: player.currentTime }));
  player.addEventListener('loadedmetadata', () => {
    emit({ duration: player.duration || 0 });
    updateSession();
  });
  player.addEventListener('seeked', updateSession);
  player.addEventListener('ended', () => next(true));
  player.addEventListener('error', () => {
    if (player.error && url) playbackFailed();
  });
  return player;
};

// Support varies by browser. One unsupported action must not disable the rest.
const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
  play: () => void resume(),
  pause: () => audio?.pause(),
  previoustrack: () => prev(),
  nexttrack: () => next(false),
  seekto: ({ seekTime }) => { if (seekTime !== undefined) seek(seekTime); },
  stop: () => stop(),
};

function setMediaSession(song?: Song) {
  const session = navigator.mediaSession;
  if (!session) return;
  if (typeof MediaMetadata !== 'undefined') {
    session.metadata = song ? new MediaMetadata({
      title: song.name,
      artist: 'ATROVA',
      artwork: [192, 512].map(size => ({
        src: import.meta.env.BASE_URL + 'icon-' + size + '.png',
        sizes: size + 'x' + size,
        type: 'image/png',
      })),
    }) : null;
  }
  for (const action of Object.keys(actions) as MediaSessionAction[]) {
    try {
      session.setActionHandler(action, song ? actions[action]! : null);
    } catch { /* Unsupported action */ }
  }
  updateSession();
}

function updateSession() {
  const session = navigator.mediaSession;
  if (!session) return;
  const active = state.started && !state.error;
  session.playbackState = !active ? 'none' : state.playing ? 'playing' : 'paused';
  // Android advances the clock itself between play, pause and seek events.
  const duration = state.duration;
  if (active && audio && Number.isFinite(duration) && duration > 0) {
    session.setPositionState?.({
      duration, playbackRate: audio.playbackRate,
      position: Math.max(0, Math.min(duration, audio.currentTime)),
    });
  } else {
    session.setPositionState?.();
  }
}

function playbackFailed() {
  emit({ error: true, playing: false });
  setMediaSession();
}

async function resume() {
  if (!audio || !url || !audio.paused) return;
  if (state.error) {
    load(state.index, true);
    return;
  }
  const source = url;
  try {
    await audio.play();
  } catch (error) {
    if (source === url && !(error instanceof DOMException && error.name === 'AbortError')) {
      playbackFailed();
    }
  }
}

function load(index: number, autoplay: boolean) {
  const song = state.queue[index];
  if (!song) return;
  const a = el();
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(song.blob);
  a.src = url;
  emit({ index, started: autoplay && state.started, playing: false, time: 0, duration: 0, error: false });
  setMediaSession(autoplay ? song : undefined);
  if (autoplay) void resume();
}

/** Play a song from a list. The list becomes the queue. */
export function play(queue: Song[], id: string) {
  const index = queue.findIndex((s) => s.id === id);
  if (index < 0) return;
  const current = state.queue[state.index];
  if (current?.id === id && audio) {
    emit({ queue, index });
    void toggle();
    return;
  }
  state = { ...state, queue };
  load(index, true);
}

export async function toggle() {
  const a = el();
  if (!a.src) return;
  if (a.paused) {
    if (!state.started) setMediaSession(state.queue[state.index]);
    await resume();
  } else a.pause();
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
  emit({ index: -1, started: false, playing: false, time: 0, duration: 0, error: false });
  setMediaSession();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const usePlayer = (): PlayerState => useSyncExternalStore(subscribe, () => state);

export const currentSong = (s: PlayerState): Song | undefined => s.queue[s.index];
