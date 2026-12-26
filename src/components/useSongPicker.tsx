import { useRef, useState } from 'react';
import { addSongs, listSongs } from '../utils/musicStore';
import { syncQueue } from '../utils/musicPlayer';

export const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export function useSongPicker() {
  const [note, setNote] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setNote('');
    try {
      const { added, skipped } = await addSongs(Array.from(files));
      const all = await listSongs();
      syncQueue(all);
      if (skipped > 0) setNote(`${skipped} file${skipped > 1 ? 's were' : ' was'} not audio and skipped.`);
      else if (added.length === 0) setNote('No songs were added.');
    } catch {
      setNote('Could not save the songs. Your phone may be out of space.');
    }
    if (input.current) input.current.value = '';
  };

  const picker = (
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac"
        multiple
        className="hidden"
        onChange={(e) => void onFiles(e.target.files)}
      />
  );
  return { picker, note, choose: () => input.current?.click() };
}
