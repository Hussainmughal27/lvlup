import React, { useEffect } from 'react';
import { getSoundOn, messageClip, getPlayingKey, playClips, fadeClip } from '../utils/audio';

interface SpokenTextProps {
  text: string;
  className?: string;
  /** Speak the line by itself when it appears (only if sound is on). */
  autoPlay?: boolean;
  /** Play even if the sound icon is muted (used after an explicit tap, e.g. Shuffle). */
  force?: boolean;
}

/** A hype line. If it was recorded and sound is on, it is spoken automatically. */
export const SpokenText: React.FC<SpokenTextProps> = ({
  text,
  className = '',
  autoPlay = true,
  force = false,
}) => {
  useEffect(() => {
    const src = messageClip(text);
    if (!autoPlay || !src || (!force && !getSoundOn())) return;
    const key = `auto|${src}`;
    playClips(key, [src]);
    return () => {
      if (getPlayingKey() === key) fadeClip();
    };
  }, [text, autoPlay, force]);

  return <p className={className}>{text}</p>;
};
