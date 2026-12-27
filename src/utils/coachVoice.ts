import { fadeClip, getSoundOn, messageClip, playClips } from './audio';

// A short wait, so a line is never started for a rest that is skipped straight away.
const DELAY_MS = 350;
let pending: ReturnType<typeof setTimeout> | undefined;

/** Fades out whatever the coach is saying and drops a line that has not started. */
export function hush(): void {
  clearTimeout(pending);
  fadeClip();
}

/** Speaks a coach line if it has a recording and sound is on. */
export function say(text: string | null | undefined): void {
  hush();
  const src = messageClip(text);
  if (!src) return;
  pending = setTimeout(() => {
    if (getSoundOn()) fadeClip(() => playClips(`coach|${src}`, [src]));
  }, DELAY_MS);
}
