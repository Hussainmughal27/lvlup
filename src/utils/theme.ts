export type ThemeMode = 'dark' | 'light';
export type ThemeId = 'solid' | 'matte' | 'liquid' | 'pink' | 'blue' | 'star' | 'silver';
export type FontId = 'athletic' | 'modern' | 'friendly';
type Surface = 'solid' | 'matte' | 'liquid';
type Accent = 'amber' | 'pink' | 'blue' | 'gold' | 'silver';

export interface ThemeChoice {
  mode: ThemeMode;
  theme: ThemeId;
  font: FontId;
}

export interface ThemeInfo {
  id: ThemeId;
  label: string;
  hint: string;
  /** Three colours shown as dots in the picker */
  dots: string[];
  /** Solid is free, every other theme is Pro */
  pro: boolean;
  surface: Surface;
  accent: Accent;
}

/** To add a theme: add a row here and its colours in src/index.css (data-accent / data-surface). */
export const THEMES: ThemeInfo[] = [
  { id: 'solid', label: 'Solid', hint: 'Flat and simple', dots: ['#0b0b0d', '#1c1c21', '#f2994a'], pro: false, surface: 'solid', accent: 'amber' },
  { id: 'matte', label: 'Matte', hint: 'Frosted glass', dots: ['#1c2026', '#5668dc', '#f2994a'], pro: true, surface: 'matte', accent: 'amber' },
  { id: 'liquid', label: 'Liquid', hint: 'Bright glass, floating bar', dots: ['#2f8f83', '#7c3aed', '#ffffff'], pro: true, surface: 'liquid', accent: 'amber' },
  { id: 'pink', label: 'Pink', hint: 'Rose glass', dots: ['#2a1022', '#f472b6', '#c084fc'], pro: true, surface: 'matte', accent: 'pink' },
  { id: 'blue', label: 'Blue', hint: 'Deep blue glass', dots: ['#0a1630', '#5b9dff', '#22d3ee'], pro: true, surface: 'matte', accent: 'blue' },
  { id: 'star', label: 'Star', hint: 'Night sky', dots: ['#0b1026', '#f5c451', '#ffffff'], pro: true, surface: 'matte', accent: 'gold' },
  { id: 'silver', label: 'Silver', hint: 'Steel and chrome', dots: ['#1a1d23', '#c9ced8', '#8a93a6'], pro: true, surface: 'matte', accent: 'silver' },
];

export interface FontInfo {
  id: FontId;
  label: string;
  hint: string;
  sample: string;
  pro: boolean;
}

export const FONTS: FontInfo[] = [
  { id: 'athletic', label: 'Athletic', hint: 'Barlow Condensed', sample: 'Barlow Condensed', pro: false },
  { id: 'modern', label: 'Modern', hint: 'Space Grotesk', sample: 'Space Grotesk', pro: true },
  { id: 'friendly', label: 'Friendly', hint: 'Poppins', sample: 'Poppins', pro: true },
];

const KEY = 'lvlup-theme';
export const DEFAULT_THEME: ThemeChoice = { mode: 'dark', theme: 'solid', font: 'athletic' };

export function themeInfo(id: ThemeId): ThemeInfo {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function getTheme(): ThemeChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<ThemeChoice>;
    return {
      mode: raw.mode === 'light' ? 'light' : 'dark',
      theme: THEMES.some((t) => t.id === raw.theme) ? (raw.theme as ThemeId) : 'solid',
      font: FONTS.some((f) => f.id === raw.font) ? (raw.font as FontId) : 'athletic',
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** Puts the theme on <html> (CSS reads the data attributes). */
export function applyTheme(choice: ThemeChoice): void {
  const info = themeInfo(choice.theme);
  const root = document.documentElement;
  root.setAttribute('data-theme', choice.mode);
  root.setAttribute('data-accent', info.accent);
  root.setAttribute('data-surface', info.surface);
  root.setAttribute('data-look', info.id);
  root.setAttribute('data-font', choice.font);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', choice.mode === 'light' ? '#F4F5F8' : '#0A0A0B');
}

export function saveTheme(choice: ThemeChoice): void {
  applyTheme(choice);
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    // private mode: the theme still applies for this visit
  }
}
