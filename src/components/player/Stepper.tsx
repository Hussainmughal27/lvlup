import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  label: string;
  value: number;
  step: number;
  min?: number;
  max?: number;
  unit?: string;
  size?: 'md' | 'lg' | 'xl';
  onChange: (value: number) => void;
  onAttemptedValue?: (attempted: number, clamped: number) => void;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export const Stepper: React.FC<StepperProps> = ({
  label,
  value,
  step,
  min = 0,
  max = 999,
  unit,
  size = 'lg',
  onChange,
  onAttemptedValue,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const xl = size === 'xl';
  const big = size === 'lg' || xl;

  const clamp = (n: number) => Math.min(max, Math.max(min, round1(n)));
  const applyValue = (raw: number) => {
    const rounded = round1(raw);
    const clamped = clamp(rounded);
    onAttemptedValue?.(rounded, clamped);
    onChange(clamped);
  };
  const commit = () => {
    const n = Number(draft.replace(',', '.'));
    if (draft.trim() !== '' && Number.isFinite(n)) applyValue(n);
    setEditing(false);
  };

  const btn = xl ? 'h-12 w-12' : big ? 'h-14 w-14' : 'h-11 w-11';
  const numClass = xl ? 'num-xl' : big ? 'text-3xl font-mono font-black' : 'text-xl font-mono font-black';

  return (
    <div>
      <p className="section-label mb-1.5">{label}</p>
      <div
        className={`flex items-center justify-between ${
          xl ? 'gap-2' : 'rounded-2xl border border-line bg-bg p-1.5'
        }`}
      >
        <button
          type="button"
          aria-label={`${label} -`}
          onClick={() => applyValue(value - step)}
          className={`${btn} flex shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink active:bg-elevated`}
        >
          <Minus className={xl ? 'h-6 w-6' : 'h-5 w-5'} />
        </button>

        {editing ? (
          <input
            type="text"
            inputMode="decimal"
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
            }}
            className={`${xl ? 'w-48' : 'w-32'} bg-transparent text-center text-accent focus:outline-none ${numClass}`}
          />
        ) : (
          <button
            type="button"
            aria-label={`${label} edit`}
            onClick={() => {
              setDraft(String(value));
              setEditing(true);
            }}
            className="min-h-11 flex-1 text-center"
          >
            <span className={numClass}>{value}</span>
            {unit && <span className="ml-1.5 text-base font-bold text-muted">{unit}</span>}
          </button>
        )}

        <button
          type="button"
          aria-label={`${label} +`}
          onClick={() => applyValue(value + step)}
          className={`${btn} flex shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink active:bg-elevated`}
        >
          <Plus className={xl ? 'h-6 w-6' : 'h-5 w-5'} />
        </button>
      </div>
    </div>
  );
};
