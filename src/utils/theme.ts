export type ThemeMode = 'dark' | 'light';
export type ThemeAccent = 'lime' | 'green' | 'blue' | 'red' | 'mono';
/** solid = plain cards, glass = frosted bar and buttons, liquid = everything is frosted glass. */
export type ThemeSurface = 'solid' | 'glass' | 'liquid';
export type WallpaperPreset = 'aurora' | 'ember' | 'ocean' | 'forest' | 'dusk' | 'graphite';
export type WallpaperChoice = 'none' | 'custom' | WallpaperPreset;

export interface ThemeChoice {
  mode: ThemeMode;
  accent: ThemeAccent;
  surface: ThemeSurface;
  wallpaper: WallpaperChoice;
}

const KEY = 'lvlup-theme';
export const DEFAULT_THEME: ThemeChoice = {
  mode: 'dark',
  accent: 'lime',
  surface: 'solid',
  wallpaper: 'none',
};

export const ACCENT_IDS: ThemeAccent[] = ['lime', 'green', 'blue', 'red', 'mono'];
export const SURFACE_IDS: ThemeSurface[] = ['solid', 'glass', 'liquid'];
export const PRESET_IDS: WallpaperPreset[] = ['aurora', 'ember', 'ocean', 'forest', 'dusk', 'graphite'];

export function getTheme(): ThemeChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<ThemeChoice>;
    return {
      mode: raw.mode === 'light' ? 'light' : 'dark',
      accent: ACCENT_IDS.includes(raw.accent as ThemeAccent) ? (raw.accent as ThemeAccent) : 'lime',
      surface: SURFACE_IDS.includes(raw.surface as ThemeSurface)
        ? (raw.surface as ThemeSurface)
        : 'glass',
      wallpaper:
        raw.wallpaper === 'custom' || PRESET_IDS.includes(raw.wallpaper as WallpaperPreset)
          ? (raw.wallpaper as WallpaperChoice)
          : 'none',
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
  root.setAttribute('data-surface', theme.surface);
  root.setAttribute('data-wallpaper', theme.wallpaper);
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
