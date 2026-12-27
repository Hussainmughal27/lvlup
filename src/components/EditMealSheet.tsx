import { FoodThumb } from './FoodThumb';
import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { Meal } from '../types/fitness';
import { mealPortion, quantityLabel } from '../utils/nutrition';

interface EditMealSheetProps {
  meal: Meal;
  /** Portions to keep. Zero takes the food out. */
  onSave: (servings: number) => void;
  onRemove: () => void;
  onClose: () => void;
}

const MAX = 50;

const stepButton =
  'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg active:bg-elevated';

/** Change how much of a logged food was eaten, or take it out. */
export const EditMealSheet: React.FC<EditMealSheetProps> = ({ meal, onSave, onRemove, onClose }) => {
  const e = mealPortion(meal);
  const [text, setText] = useState(String(Math.round(e.servings * 100) / 100));

  const parsed = Number(text.replace(',', '.'));
  const qty = Number.isFinite(parsed) && parsed > 0 ? Math.min(MAX, parsed) : 0;
  const bump = (dir: 1 | -1) => {
    const base = qty > 0 ? qty : 0;
    const next = Math.max(0, Math.round((base + dir * 0.5) * 100) / 100);
    setText(String(Math.min(MAX, next)));
  };

  const kcal = Math.round(e.perKcal * qty);
  const stats: [string, number][] = [
    ['Protein', Math.round(e.perProteinG * qty)],
    ['Carbs', Math.round(e.perCarbsG * qty)],
    ['Fat', Math.round(e.perFatG * qty)],
  ];

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog" aria-label="Edit meal"
        className="anim-sheet max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-center gap-3">
          <FoodThumb name={e.name} custom={e.key.startsWith('own:')} />
          <div className="min-w-0 flex-1">
            <h2 className="heading [overflow-wrap:anywhere]">
              {e.name}
            </h2>
            <p className="text-sm text-muted">1 portion = {Math.round(e.perKcal)} kcal</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center liquid-ctl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-5 text-xs font-bold tracking-wider text-muted uppercase">Portions eaten</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="Less" onClick={() => bump(-1)} className={stepButton}>
            <Minus className="h-5 w-5" />
          </button>
          <input
            value={text}
            onChange={(ev) => setText(ev.target.value)}
            inputMode="decimal"
            aria-label="Portions"
            className="h-14 min-w-0 flex-1 rounded-2xl border border-line bg-bg text-center num-display text-3xl font-black outline-none focus:border-accent"
          />
          <button type="button" aria-label="More" onClick={() => bump(1)} className={stepButton}>
            <Plus className="h-5 w-5" />
          </button>
        </div>
        {qty === 0 && <p className="mt-2 text-center text-xs font-semibold text-danger">Saving zero removes this entry.</p>}

        <div className="mt-4 border-t border-line py-2">
          <p className="num-display text-3xl font-black text-accent">
            {kcal}
            <span className="text-base text-muted"> kcal</span>
            {qty > 0 && <span className="ml-2 text-sm text-muted">· ×{quantityLabel(qty)}</span>}
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-line text-center">
          {stats.map(([label, value]) => (
            <div key={label} className="py-1">
              <p className="text-base font-semibold tabular-nums">{value} g</p>
              <p className="text-xs font-medium text-muted">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={onRemove}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-line px-5 text-sm font-bold text-danger active:bg-elevated"
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </button>
          <button
            type="button"
            onClick={() => onSave(qty)}
            className="min-h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink active:opacity-90"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
