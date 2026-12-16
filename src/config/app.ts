export const APP_CONFIG = {
  name: 'ATROVA',
  tagline: 'Train sharp. Rise.',
  // Storage names keep the old LVLUP spelling on purpose, so nobody loses their data.
  dbName: 'lvlup-personal-db',
  // Shown on the Privacy page. Add the address people should write to before a public launch.
  contactEmail: '',
  defaultLocale: 'en' as const,
  theme: {
    background: '#0A0A0B',
    surface: '#16161D',
    surfaceElevated: '#1E1E28',
    border: '#272733',
    accent: '#F2994A',
    accentText: '#1A0F05',
    text: '#F2F2F5',
    textMuted: '#8A8A93',
  },
  layout: {
    maxWidthPx: 390,
    minTapTargetPx: 48,
  },
} as const;

export type AppConfig = typeof APP_CONFIG;