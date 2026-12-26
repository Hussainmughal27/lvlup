import React, { useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { Row } from './ui/Row';
import { Button } from './ui/Button';
import { Card, SectionTitle } from './ui/Card';
import { ProBadge } from './PaywallSheet';
import { openPaywall } from '../utils/paywall';
import { FONTS, THEMES, ThemeChoice, ThemeMode, getTheme, saveTheme } from '../utils/theme';

interface ThemeCardProps {
  isPro: boolean;
}

const SWATCH = {
  amber: 'bg-amber-signal',
  blue: 'bg-blue-signal',
  pink: 'bg-pink-signal',
  gold: 'bg-gold-signal',
};

const ChoiceRow: React.FC<{
  on: boolean;
  label: string;
  hint?: string;
  locked: boolean;
  lead: React.ReactNode;
  onPick: () => void;
}> = ({ on, label, hint, locked, lead, onPick }) => (
  <Row
    aria-pressed={on}
    onClick={onPick}
    className={`border-line not-first:border-t ${on ? 'bg-accent/10' : ''}`}
  >
    {lead}
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2">
        {label}
        {locked && <ProBadge />}
      </span>
      {hint && <span className="block text-xs font-medium text-muted">{hint}</span>}
    </span>
    {on && <Check aria-hidden className="h-5 w-5 shrink-0 text-accent" />}
  </Row>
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
          <Button
            key={m}
            variant={choice.mode === m ? 'primary' : 'secondary'}
            onClick={() => update({ mode: m })}
            aria-pressed={choice.mode === m}
            className="capitalize"
          >
            {m === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {m}
          </Button>
        ))}
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Accent colour</p>
        <div className="overflow-hidden rounded-xl border border-line" role="group" aria-label="Accent colour">
          {THEMES.map((t) => (
            <ChoiceRow
              key={t.id}
              on={choice.theme === t.id}
              label={t.label}
              locked={t.pro && !isPro}
              lead={<span aria-hidden className={`h-5 w-5 rounded-full border border-black/15 ${SWATCH[t.accent]}`} />}
              onPick={() => (t.pro && !isPro ? openPaywall(`${t.label} theme`) : update({ theme: t.id }))}
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Font</p>
        <div className="overflow-hidden rounded-xl border border-line" role="group" aria-label="Font">
          {FONTS.map((f) => (
            <ChoiceRow
              key={f.id}
              on={choice.font === f.id}
              label={f.label}
              hint={f.hint}
              locked={f.pro && !isPro}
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
