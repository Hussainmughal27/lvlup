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
}

let state: State = { item: null, slot: null };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const loadInSpotify = (item: SpotifyItem | null) => set({ item });
export const setSpotifySlot = (slot: HTMLElement | null) => set({ slot });

export const useSpotifyPlayer = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
