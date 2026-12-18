import { openDB, DBSchema, IDBPDatabase } from 'idb';

/** Songs the person adds from their own device. The files stay on this device, in the browser's storage. */
export interface Song {
  id: string;
  name: string;
  size: number;
  addedAt: number;
  blob: Blob;
}

interface MusicDB extends DBSchema {
  songs: { key: string; value: Song };
}

let dbPromise: Promise<IDBPDatabase<MusicDB>> | null = null;
const db = () => {
  dbPromise ??= openDB<MusicDB>('atrova-music', 1, {
    upgrade(d) {
      d.createObjectStore('songs', { keyPath: 'id' });
    },
  });
  return dbPromise;
};

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm)$/i;

export const isAudioFile = (f: File) => f.type.startsWith('audio/') || AUDIO_EXT.test(f.name);

const titleOf = (fileName: string) =>
  fileName.replace(AUDIO_EXT, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled';

export async function listSongs(): Promise<Song[]> {
  const all = await (await db()).getAll('songs');
  return all.sort((a, b) => a.addedAt - b.addedAt);
}

export async function addSongs(files: File[]): Promise<{ added: Song[]; skipped: number }> {
  const store = await db();
  const added: Song[] = [];
  let skipped = 0;
  let order = Date.now();
  for (const f of files) {
    if (!isAudioFile(f)) {
      skipped += 1;
      continue;
    }
    const song: Song = {
      id: `${order}-${Math.random().toString(36).slice(2, 8)}`,
      name: titleOf(f.name),
      size: f.size,
      addedAt: order,
      blob: f,
    };
    order += 1;
    await store.put('songs', song);
    added.push(song);
  }
  // Ask the browser not to clear the songs when space runs low. A refusal is fine.
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* ignore */
  }
  return { added, skipped };
}

export async function removeSong(id: string): Promise<void> {
  await (await db()).delete('songs', id);
}
