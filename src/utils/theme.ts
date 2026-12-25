export type ThemeMode = 'dark' | 'light';
export type ThemeId = 'solid' | 'pink' | 'blue' | 'gold';
export type FontId = 'athletic' | 'modern' | 'friendly';
type Accent = 'amber' | 'pink' | 'blue' | 'gold';

export interface ThemeChoice {
  mode: ThemeMode;
  theme: ThemeId;
  font: FontId;
}

export interface ThemeInfo {
  id: ThemeId;
  label: string;
  pro: boolean;
  accent: Accent;
}

export const THEMES: ThemeInfo[] = [
  { id: 'solid', label: 'Amber', pro: false, accent: 'amber' },
  { id: 'blue', label: 'Blue', pro: true, accent: 'blue' },
  { id: 'pink', label: 'Pink', pro: true, accent: 'pink' },
  { id: 'gold', label: 'Gold', pro: true, accent: 'gold' },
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
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Record<keyof ThemeChoice, string>>;
    return {
      mode: raw.mode === 'light' ? 'light' : 'dark',
      // Match index.html on first paint. Retired surfaces fall back without a migration.
      theme: raw.theme === 'star' ? 'gold' : THEMES.find((t) => t.id === raw.theme)?.id ?? 'solid',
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
  root.setAttribute('data-font', choice.font);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', choice.mode === 'light' ? '#ffffff' : '#0c0d0f');
}

export function saveTheme(choice: ThemeChoice): void {
  applyTheme(choice);
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    // private mode: the theme still applies for this visit
  }
}
