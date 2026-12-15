import React, { useEffect, useRef, useState } from 'react';
import { Check, Moon, Plus, X } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import {
  PRESET_IDS,
  ThemeSurface,
  ThemeAccent,
  ThemeChoice,
  ThemeMode,
  WallpaperChoice,
  WallpaperPreset,
  applyTheme,
  getTheme,
  saveTheme,
} from '../utils/theme';
import {
  clearCustomWallpaper,
  loadCustomWallpaper,
  saveCustomWallpaper,
  showWallpaperLayer,
} from '../utils/wallpaper';

const ACCENTS: { id: ThemeAccent; label: string; dark: string; light: string; ink: string }[] = [
  { id: 'lime', label: 'Lime', dark: '#c6ff3d', light: '#4f7d00', ink: '#0a0a0b' },
  { id: 'green', label: 'Green', dark: '#2ee59d', light: '#0a8f5e', ink: '#04130c' },
  { id: 'blue', label: 'Blue', dark: '#4da3ff', light: '#1d6fe8', ink: '#04121f' },
  { id: 'red', label: 'Red', dark: '#ff4d4d', light: '#d92f2f', ink: '#1a0505' },
  { id: 'mono', label: 'B & W', dark: '#f5f5f5', light: '#111111', ink: '#808080' },
];

const PRESETS: Record<WallpaperPreset, { label: string; css: string }> = {
  aurora: { label: 'Aurora', css: 'linear-gradient(135deg,#2ee59d,#4da3ff 55%,#7c3aed)' },
  ember: { label: 'Ember', css: 'linear-gradient(135deg,#ff7a1a,#d11f2f 55%,#7a0f2a)' },
  ocean: { label: 'Ocean', css: 'linear-gradient(135deg,#22d3ee,#2563eb 55%,#0e7490)' },
  forest: { label: 'Forest', css: 'linear-gradient(135deg,#a3e635,#16a34a 55%,#14532d)' },
  dusk: { label: 'Dusk', css: 'linear-gradient(135deg,#f472b6,#8b5cf6 55%,#fb923c)' },
  graphite: { label: 'Graphite', css: 'linear-gradient(135deg,#71717a,#3f3f46 55%,#18181b)' },
};

const STYLES: { id: ThemeSurface; label: string; hint: string; dots: string[] }[] = [
  { id: 'matte', label: 'Matte', hint: 'Frosted glass cards', dots: ['#1c2026', '#5668dc', '#c6ff3d'] },
  { id: 'liquid', label: 'Liquid', hint: 'Bright glass, floating bar', dots: ['#2f8f83', '#7c3aed', '#ffffff'] },
  { id: 'solid', label: 'Solid', hint: 'Flat and simple', dots: ['#08080a', '#1a1a1f', '#c6ff3d'] },
];

const tile = (on: boolean) =>
  `flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border text-[11px] font-bold ${
    on ? 'border-accent bg-accent/10 text-ink' : 'border-line bg-bg text-muted'
  }`;

/** Profile card: dark or light, accent color and wallpaper. Applies instantly. */
export const ThemeCard: React.FC = () => {
  const [theme, setTheme] = useState<ThemeChoice>(getTheme);
  const [thumb, setThumb] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Small preview of the saved photo
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    void loadCustomWallpaper().then((blob) => {
      if (!alive || !blob) return;
      url = URL.createObjectURL(blob);
      setThumb(url);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  const update = (next: Partial<ThemeChoice>) => {
    const merged = { ...theme, ...next };
    setTheme(merged);
    saveTheme(merged);
  };

  const chooseWallpaper = async (w: WallpaperChoice) => {
    setError(null);
    if (w === 'custom') {
      if (!thumb) {
        fileRef.current?.click();
        return;
      }
      await showWallpaperLayer(true);
    } else {
      await showWallpaperLayer(false);
    }
    update({ wallpaper: w });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      await saveCustomWallpaper(file);
      const blob = await loadCustomWallpaper();
      if (blob) setThumb(URL.createObjectURL(blob));
      await showWallpaperLayer(true);
      update({ wallpaper: 'custom' });
    } catch {
      setError('Could not use that picture. Try a different photo.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const removePhoto = async () => {
    await clearCustomWallpaper();
    await showWallpaperLayer(false);
    setThumb(null);
    const next = { ...theme, wallpaper: 'none' as WallpaperChoice };
    setTheme(next);
    saveTheme(next);
    applyTheme(next);
  };

  return (
    <Card className="space-y-5">
      <SectionTitle>Appearance</SectionTitle>

      <div className="grid grid-cols-2 gap-2">
        {(['dark', 'light'] as ThemeMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => update({ mode: m })}
            aria-pressed={theme.mode === m}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold capitalize ${
              theme.mode === m
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-line bg-bg text-muted'
            }`}
          >
            {m === 'dark' && <Moon className="h-4 w-4" />}
            {m}
          </button>
        ))}
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Color</p>
        <div className="grid grid-cols-5 gap-1.5">
          {ACCENTS.map((a) => {
            const on = theme.accent === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => update({ accent: a.id })}
                aria-pressed={on}
                className={tile(on)}
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-line"
                  style={{
                    backgroundColor: theme.mode === 'light' ? a.light : a.dark,
                    color: a.id === 'mono' ? (theme.mode === 'light' ? '#fff' : '#000') : a.ink,
                  }}
                >
                  {on && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                {a.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Style</p>
        <div className="overflow-hidden rounded-2xl border border-line" role="radiogroup" aria-label="Style">
          {STYLES.map((o, i) => {
            const on = theme.surface === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => update({ surface: o.id })}
                className={`relative flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors ${
                  i > 0 ? 'border-t border-line' : ''
                } ${on ? 'bg-accent/10' : ''}`}
              >
                <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                  {o.dots.map((c, k) => (
                    <span key={k} className="h-5 w-5 rounded-full border border-black/30" style={{ background: c }} />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-bold ${on ? 'text-ink' : 'text-muted'}`}>{o.label}</span>
                  <span className="block text-[11px] text-muted">{o.hint}</span>
                </span>
                {on && <Check className="h-4 w-4 shrink-0 text-accent" strokeWidth={3} />}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-4 bottom-0 h-0.5 origin-left rounded-full bg-accent transition-transform duration-300 ${
                    on ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Wallpaper</p>
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => void chooseWallpaper('none')}
            aria-pressed={theme.wallpaper === 'none'}
            className={tile(theme.wallpaper === 'none')}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface">
              <X className="h-4 w-4" />
            </span>
            None
          </button>
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => void chooseWallpaper(id)}
              aria-pressed={theme.wallpaper === id}
              className={tile(theme.wallpaper === id)}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-white"
                style={{ background: PRESETS[id].css }}
              >
                {theme.wallpaper === id && <Check className="h-4 w-4 stroke-[3]" />}
              </span>
              {PRESETS[id].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void chooseWallpaper('custom')}
            aria-pressed={theme.wallpaper === 'custom'}
            className={tile(theme.wallpaper === 'custom')}
          >
            <span
              className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface bg-cover bg-center"
              style={thumb ? { backgroundImage: `url("${thumb}")` } : undefined}
            >
              {!thumb && <Plus className="h-4 w-4" />}
              {thumb && theme.wallpaper === 'custom' && (
                <Check className="h-4 w-4 stroke-[3] text-white drop-shadow" />
              )}
            </span>
            My photo
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {thumb && (
          <div className="mt-2 flex gap-4 text-xs font-bold">
            <button type="button" onClick={() => fileRef.current?.click()} className="text-accent">
              Change photo
            </button>
            <button type="button" onClick={() => void removePhoto()} className="text-muted">
              Remove photo
            </button>
          </div>
        )}
        {error && <p className="mt-2 text-xs font-semibold text-danger">{error}</p>}
      </div>
    </Card>
  );
};
