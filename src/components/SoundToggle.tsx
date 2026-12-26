import React, { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { t } from '../i18n';
import { getSoundOn, setSoundOn, subscribeSoundPref } from '../utils/audio';

/** The one sound icon: mutes or unmutes the lines that play by themselves. */
export const SoundToggle: React.FC = () => {
  const on = useSyncExternalStore(subscribeSoundPref, getSoundOn, () => true);
  return (
    <button
      type="button"
      aria-label={on ? t('audio.soundOff') : t('audio.soundOn')}
      aria-pressed={on}
      onClick={() => setSoundOn(!on)}
      className={`flex h-11 w-11 shrink-0 items-center justify-center ${on ? 'text-accent' : 'text-muted'}`}
    >
      {on ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
    </button>
  );
};
