/** Spotify's official iFrame API. Loaded only once someone actually uses Spotify. */
export interface PlaybackUpdate {
  isPaused: boolean;
  position: number;
  duration: number;
}

export interface EmbedController {
  togglePlay(): void;
  loadUri(uri: string): void;
  destroy(): void;
  addListener(event: 'playback_update', cb: (e: { data: PlaybackUpdate }) => void): void;
}

export interface IframeApi {
  createController(
    el: HTMLElement,
    options: { uri: string; width: string; height: string },
    cb: (controller: EmbedController) => void,
  ): void;
}

let api: Promise<IframeApi> | null = null;

export function loadSpotifyApi(): Promise<IframeApi> {
  api ??= new Promise<IframeApi>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      api = null;
      script.remove();
      reject(new Error('Spotify API unavailable'));
    };
    const timer = window.setTimeout(fail, 6000);
    (window as unknown as { onSpotifyIframeApiReady: (a: IframeApi) => void }).onSpotifyIframeApiReady = (a) => {
      window.clearTimeout(timer);
      resolve(a);
    };
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    document.body.appendChild(script);
  });
  return api;
}
