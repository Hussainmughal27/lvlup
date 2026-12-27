import manifest from '../data/audio-manifest.json';
import { assetUrl } from './assetUrl';

interface AudioManifest {
  exercises: Record<string, { cue?: string[]; howto?: string }>;
  messages: Record<string, string>;
  events: Record<string, string>;
}

const MANIFEST = manifest as unknown as AudioManifest;

/** Clip for one form cue (index starts at 0). */
export const cueClip = (id: string, index: number): string | undefined =>
  assetUrl(MANIFEST.exercises[id]?.cue?.[index] || undefined);

/** Clip that reads the whole "How to do it" list. */
export const howtoClip = (id: string): string | undefined =>
  assetUrl(MANIFEST.exercises[id]?.howto || undefined);

/** A hype line only has audio if it was pre-recorded with exactly this text. */
export const messageClip = (text: string | null | undefined): string | undefined =>
  text ? assetUrl(MANIFEST.messages[text]) : undefined;

/** Fixed lines: welcome, workout_start, workout_complete, rest_start, keep_going. */
export const eventClip = (name: string): string | undefined =>
  assetUrl(MANIFEST.events[name] || undefined);

/* ---------- sound on/off (a device preference, like in other apps) ---------- */
const PREF_KEY = 'lvlup_sound_on';
function readPref(): boolean {
  try {
    return localStorage.getItem(PREF_KEY) !== '0';
  } catch {
    return true;
  }
}
let soundOn = readPref();
const prefListeners = new Set<() => void>();

export const getSoundOn = () => soundOn;
export const subscribeSoundPref = (l: () => void) => {
  prefListeners.add(l);
  return () => {
    prefListeners.delete(l);
  };
};
export function setSoundOn(on: boolean): void {
  soundOn = on;
  try {
    localStorage.setItem(PREF_KEY, on ? '1' : '0');
  } catch {
    // private mode: keep it in memory only
  }
  if (!on) stopClip();
  prefListeners.forEach((l) => l());
}

/* ---------- playback: one shared audio element, one clip at a time ---------- */
let el: HTMLAudioElement | null = null;
let playingKey: string | null = null;
let token = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribeAudio = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const getPlayingKey = () => playingKey;

const player = (): HTMLAudioElement => {
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
  }
  return el;
};

// Phones only allow sound after a tap. The first tap anywhere "unlocks" the
// shared element, so lines that play by themselves later are allowed too.
const SILENT =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlocked = false;
function unlock(): void {
  if (unlocked) return;
  unlocked = true;
  const a = player();
  a.muted = true;
  a.src = SILENT;
  a.play()
    .then(() => {
      if (a.src === SILENT) a.pause();
      a.muted = false;
    })
    .catch(() => {
      a.muted = false;
      unlocked = false;
    });
}
if (typeof document !== 'undefined') {
  for (const type of ['click', 'touchend'] as const) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

// Download a clip once and keep it in memory so playback starts instantly.
// The service worker caches the file too, so it also works offline.
const blobCache = new Map<string, Promise<string>>();
function blobUrl(src: string): Promise<string> {
  let p = blobCache.get(src);
  if (!p) {
    p = fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(`audio ${r.status}`);
        return r.blob();
      })
      .then((b) => URL.createObjectURL(b));
    p.catch(() => blobCache.delete(src));
    blobCache.set(src, p);
  }
  return p;
}

export function warmClip(src: string): void {
  void blobUrl(src).catch(() => {});
}

let fadeTimer: ReturnType<typeof setInterval> | undefined;
function endFade(): void {
  clearInterval(fadeTimer);
  fadeTimer = undefined;
  if (el) el.volume = 1;
}

/** Lets the current line die away over a moment instead of cutting it off, then runs `then`. */
export function fadeClip(then?: () => void): void {
  token += 1; // no further clips from the old line
  const mine = token;
  const finish = () => {
    stopClip();
    then?.();
  };
  clearInterval(fadeTimer);
  if (!el || el.paused) return finish();
  let steps = 8;
  fadeTimer = setInterval(() => {
    if (mine !== token || !el || --steps <= 0) return finish();
    el.volume = Math.max(0, el.volume - 0.125);
  }, 45);
}

export function stopClip(): void {
  token += 1;
  endFade();
  if (el) {
    el.onended = null;
    el.onerror = null;
    el.pause();
  }
  if (playingKey !== null) {
    playingKey = null;
    emit();
  }
}

/** Plays the clips one after another. Starting a new one stops the old one. */
export function playClips(key: string, srcs: string[]): void {
  stopClip();
  if (!srcs.length) return;
  const mine = ++token;
  playingKey = key;
  emit();
  const a = player();
  let i = 0;
  const next = () => {
    if (token !== mine) return;
    if (i >= srcs.length) {
      stopClip();
      return;
    }
    blobUrl(srcs[i++])
      .then((url) => {
        if (token !== mine) return;
        a.onended = next;
        a.onerror = () => {
          if (token === mine) stopClip();
        };
        a.muted = false;
        a.src = url;
        return a.play();
      })
      .catch(() => {
        if (token === mine) stopClip();
      });
  };
  next();
}

export function toggleClips(key: string, srcs: string[]): void {
  if (playingKey === key) stopClip();
  else playClips(key, srcs);
}
