/** Spotify links the person pastes. They play through Spotify's own embedded player, nothing is uploaded. */
export type SpotifyKind = 'track' | 'album' | 'playlist' | 'artist' | 'episode' | 'show';

export interface SpotifyItem {
  id: string;
  kind: SpotifyKind;
  label: string;
}

const KEY = 'atrova-spotify';
const URL_RE = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{22})/;
const URI_RE = /^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{22})$/;

export function parseSpotify(input: string): { kind: SpotifyKind; id: string } | null {
  const text = input.trim();
  const m = text.match(URL_RE) ?? text.match(URI_RE);
  return m ? { kind: m[1] as SpotifyKind, id: m[2] } : null;
}

export const embedUrl = (it: Pick<SpotifyItem, 'kind' | 'id'>) =>
  `https://open.spotify.com/embed/${it.kind}/${it.id}?utm_source=generator`;

export const embedHeight = (kind: SpotifyKind) => (kind === 'track' || kind === 'episode' ? 152 : 352);

export const defaultLabel = (kind: SpotifyKind) => kind[0].toUpperCase() + kind.slice(1);

export function loadSpotify(): SpotifyItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((x) => x && typeof x.id === 'string' && typeof x.kind === 'string' && typeof x.label === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveSpotify(items: SpotifyItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* the list is just not remembered */
  }
}

/** The real title from Spotify, when the network allows. Falls back to the kind. */
export async function fetchTitle(kind: SpotifyKind, id: string): Promise<string> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${kind}/${id}`)}`,
      { signal: ctrl.signal },
    );
    clearTimeout(timer);
    const data = (await res.json()) as { title?: string };
    if (data.title) return data.title;
  } catch {
    /* offline or blocked */
  }
  return defaultLabel(kind);
}
