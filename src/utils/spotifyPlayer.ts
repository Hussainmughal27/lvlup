import { useSyncExternalStore } from 'react';
import { SpotifyItem } from './spotify';

/**
 * Which Spotify item is loaded, and where the player should sit. The embed itself lives
 * in SpotifyDock at the app root, so changing screens never reloads it or stops the music.
 */
interface State {
  item: SpotifyItem | null;
  /** The space on the Music screen. Without it the player shrinks to a bar. */
  slot: HTMLElement | null;
  /** Whichever started last. Only its bar is shown. */
  front: 'spotify' | 'local';
  playing: boolean;
  /** The edge the music bar was swiped to, if any. */
  tucked: 'left' | 'right' | null;
}

let state: State = { item: null, slot: null, front: 'spotify', playing: false, tucked: null };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const loadInSpotify = (item: SpotifyItem | null) =>
  set(item?.id === state.item?.id ? { item } : { item, tucked: null });
export const setSpotifyPlaying = (playing: boolean) => set({ playing });
export const setTucked = (tucked: State['tucked']) => set({ tucked });
export const setSpotifySlot = (slot: HTMLElement | null) => set({ slot });

export const bringToFront = (front: State['front']) => set({ front });

export const useSpotifyPlayer = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
