export type ThemeMode = 'dark' | 'light';
export type ThemeAccent = 'lime' | 'green' | 'blue' | 'red' | 'mono';
export type ThemeSurface = 'matte' | 'liquid' | 'solid';
export type WallpaperPreset = 'aurora' | 'ember' | 'ocean' | 'forest' | 'dusk' | 'graphite';
export type WallpaperChoice = 'none' | 'custom' | WallpaperPreset;

export interface ThemeChoice {
  mode: ThemeMode;
  accent: ThemeAccent;
  wallpaper: WallpaperChoice;
  surface: ThemeSurface;
}

const KEY = 'lvlup-theme';
export const DEFAULT_THEME: ThemeChoice = {
  mode: 'dark',
  accent: 'lime',
  wallpaper: 'none',
  surface: 'matte',
};

export const ACCENT_IDS: ThemeAccent[] = ['lime', 'green', 'blue', 'red', 'mono'];
export const PRESET_IDS: WallpaperPreset[] = ['aurora', 'ember', 'ocean', 'forest', 'dusk', 'graphite'];

export function getTheme(): ThemeChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<ThemeChoice>;
    return {
      mode: raw.mode === 'light' ? 'light' : 'dark',
      accent: ACCENT_IDS.includes(raw.accent as ThemeAccent) ? (raw.accent as ThemeAccent) : 'lime',
      wallpaper:
        raw.wallpaper === 'custom' || PRESET_IDS.includes(raw.wallpaper as WallpaperPreset)
          ? (raw.wallpaper as WallpaperChoice)
          : 'none',
      surface: raw.surface === 'liquid' || raw.surface === 'solid' ? raw.surface : 'matte',
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** Puts the theme on <html> (CSS reads the data attributes). */
export function applyTheme(theme: ThemeChoice): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.mode);
  root.setAttribute('data-accent', theme.accent);
  root.setAttribute('data-wallpaper', theme.wallpaper);
  root.setAttribute('data-surface', theme.surface);
  const dark = theme.accent === 'mono' ? '#000000' : '#0A0A0B';
  const light = theme.accent === 'mono' ? '#F3F3F3' : '#F4F5F8';
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme.mode === 'light' ? light : dark);
}

export function saveTheme(theme: ThemeChoice): void {
  applyTheme(theme);
  try {
    localStorage.setItem(KEY, JSON.stringify(theme));
  } catch {
    // private mode: the theme still applies for this visit
  }
}
