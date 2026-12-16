import React, { useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { ProBadge } from './PaywallSheet';
import { openPaywall } from '../utils/paywall';
import { FONTS, THEMES, ThemeChoice, ThemeMode, getTheme, saveTheme } from '../utils/theme';

interface ThemeCardProps {
  isPro: boolean;
}

/** One list: a coloured dots row, the name, a check on the chosen one and a thin line under it. */
const Row: React.FC<{
  on: boolean;
  first: boolean;
  label: string;
  hint: string;
  pro: boolean;
  locked: boolean;
  lead: React.ReactNode;
  onPick: () => void;
}> = ({ on, first, label, hint, pro, locked, lead, onPick }) => (
  <button
    type="button"
    role="radio"
    aria-checked={on}
    onClick={onPick}
    className={`relative flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors active:bg-elevated ${
      first ? '' : 'border-t border-line'
    } ${on ? 'bg-accent/10' : ''}`}
  >
    {lead}
    <span className="min-w-0 flex-1">
      <span className={`flex items-center gap-2 text-sm font-bold ${on ? 'text-ink' : 'text-muted'}`}>
        {label}
        {pro && locked && <ProBadge />}
      </span>
      <span className="block text-[11px] text-muted">{hint}</span>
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

/** Profile > Appearance: dark or light, the theme list and the font list. Themes and fonts beyond the first are Pro. */
export const ThemeCard: React.FC<ThemeCardProps> = ({ isPro }) => {
  const [choice, setChoice] = useState<ThemeChoice>(getTheme);

  const update = (next: Partial<ThemeChoice>) => {
    const merged = { ...choice, ...next };
    setChoice(merged);
    saveTheme(merged);
  };

  return (
    <Card className="space-y-6">
      <SectionTitle>Appearance</SectionTitle>

      <div className="grid grid-cols-2 gap-2">
        {(['dark', 'light'] as ThemeMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => update({ mode: m })}
            aria-pressed={choice.mode === m}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold capitalize ${
              choice.mode === m ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-bg text-muted'
            }`}
          >
            {m === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {m}
          </button>
        ))}
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Theme</p>
        <div className="overflow-hidden rounded-xl border border-line" role="radiogroup" aria-label="Theme">
          {THEMES.map((t, i) => (
            <Row
              key={t.id}
              first={i === 0}
              on={choice.theme === t.id}
              label={t.label}
              hint={t.hint}
              pro={t.pro}
              locked={!isPro}
              lead={
                <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                  {t.dots.map((c, k) => (
                    <span key={k} className="h-5 w-5 rounded-full border border-black/30" style={{ background: c }} />
                  ))}
                </span>
              }
              onPick={() => (t.pro && !isPro ? openPaywall(`${t.label} theme`) : update({ theme: t.id }))}
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Font</p>
        <div className="overflow-hidden rounded-xl border border-line" role="radiogroup" aria-label="Font">
          {FONTS.map((f, i) => (
            <Row
              key={f.id}
              first={i === 0}
              on={choice.font === f.id}
              label={f.label}
              hint={f.hint}
              pro={f.pro}
              locked={!isPro}
              lead={
                <span
                  className="w-9 shrink-0 text-center text-2xl leading-none font-bold"
                  style={{ fontFamily: `"${f.sample}", system-ui, sans-serif` }}
                  aria-hidden="true"
                >
                  Aa
                </span>
              }
              onPick={() => (f.pro && !isPro ? openPaywall(`${f.label} font`) : update({ font: f.id }))}
            />
          ))}
        </div>
      </div>
    </Card>
  );
};
