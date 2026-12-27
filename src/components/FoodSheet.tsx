import { FoodThumb } from './FoodThumb';
import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Food } from '../data/foods';
import { MealEntry, quantityLabel } from '../utils/nutrition';
import { amountOf, clampQuantity, entryFor, isLiquid, unitsFor } from '../utils/foodUnits';

interface FoodSheetProps {
  /** A food from the list, or null to type your own. */
  food: Food | null;
  /** Name to start with when typing your own. */
  initialName?: string;
  onAdd: (entry: MealEntry) => void;
  onClose: () => void;
}

const num = (value: string) => {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const fieldClass =
  'min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base outline-none focus:border-accent';

const stepButton =
  'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg active:bg-elevated';

/** Asks how much was eaten, in the unit that fits the food, then logs it. */
export const FoodSheet: React.FC<FoodSheetProps> = ({ food, initialName, onAdd, onClose }) => {
  const units = food ? unitsFor(food) : [];
  const [unitId, setUnitId] = useState(units[0]?.id ?? 'portion');
  const [name, setName] = useState(initialName ?? '');
  const [kcalText, setKcalText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [fatText, setFatText] = useState('');
  const [qtyText, setQtyText] = useState('1');

  const unit = units.find((u) => u.id === unitId) ?? units[0] ?? null;
  const qty = unit ? clampQuantity(unit, num(qtyText)) : Math.min(20, num(qtyText));
  const entered = num(qtyText);

  let entry: MealEntry | null = null;
  if (food && unit) {
    if (entered > 0) entry = entryFor(food, unit, entered);
  } else if (name.trim() !== '' && num(kcalText) > 0 && entered > 0) {
    entry = {
      key: `own:${name.trim().toLowerCase()}`,
      name: name.trim(),
      servings: Math.min(20, entered),
      perKcal: num(kcalText),
      perProteinG: num(proteinText),
      perCarbsG: num(carbsText),
      perFatG: num(fatText),
    };
  }
  const totalKcal = entry ? Math.round(entry.perKcal * entry.servings) : 0;
  const totalProtein = entry ? Math.round(entry.perProteinG * entry.servings) : 0;
  const totalCarbs = entry ? Math.round(entry.perCarbsG * entry.servings) : 0;
  const totalFat = entry ? Math.round(entry.perFatG * entry.servings) : 0;
  const unitText = food ? (isLiquid(food) ? 'ml' : 'g') : '';

  const bump = (dir: 1 | -1) => {
    const step = unit?.step ?? 0.5;
    const base = entered > 0 ? entered : unit?.start ?? 1;
    const next = Math.round((base + dir * step) * 100) / 100;
    setQtyText(String(unit ? clampQuantity(unit, next) : Math.min(20, Math.max(0.5, next))));
  };

  const pickUnit = (id: string) => {
    const u = units.find((x) => x.id === id);
    if (!u) return;
    setUnitId(id);
    setQtyText(String(u.start));
  };

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog" aria-label="Add food"
        className="anim-sheet max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-center gap-3">
          {food && <FoodThumb name={food.name} />}
          <div className="min-w-0 flex-1">
            <h2 className="heading [overflow-wrap:anywhere]">
              {food ? food.name : name.trim() || 'Your own food'}
            </h2>
            {food && (
              <p className="text-sm text-muted">
                {food.serving} ≈ {food.grams} {unitText} · {food.kcal} kcal
              </p>
            )}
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

        {!food && (
          <div className="mt-4 space-y-2">
            <input
              aria-label="Food name" value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Name, for example mom's pulao"
              className={fieldClass}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="Calories per portion" value={kcalText}
                onChange={(e) => setKcalText(e.target.value)}
                inputMode="numeric"
                placeholder="kcal in 1 portion"
                className={fieldClass}
              />
              <input
                aria-label="Protein in grams" value={proteinText}
                onChange={(e) => setProteinText(e.target.value)}
                inputMode="numeric"
                placeholder="Protein g"
                className={fieldClass}
              />
              <input
                aria-label="Carbohydrates in grams" value={carbsText}
                onChange={(e) => setCarbsText(e.target.value)}
                inputMode="numeric"
                placeholder="Carbs g"
                className={fieldClass}
              />
              <input
                aria-label="Fat in grams" value={fatText}
                onChange={(e) => setFatText(e.target.value)}
                inputMode="numeric"
                placeholder="Fat g"
                className={fieldClass}
              />
            </div>
          </div>
        )}

        <p className="mt-5 text-xs font-bold tracking-wider text-muted uppercase">
          {!food ? 'How many portions?' : units.length > 1 ? 'How much?' : 'How many?'}
        </p>
        {units.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Unit">
            {units.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => pickUnit(u.id)}
                aria-pressed={u.id === unitId}
                className={`min-h-11 rounded-xl px-3.5 text-sm font-semibold ${
                  u.id === unitId ? 'bg-accent text-accent-ink' : 'soft-glass border text-muted'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center gap-3">
          <button type="button" aria-label="Less" onClick={() => bump(-1)} className={stepButton}>
            <Minus className="h-5 w-5" />
          </button>
          <input
            value={qtyText}
            onChange={(e) => setQtyText(e.target.value)}
            onBlur={() => setQtyText(String(qty > 0 ? qty : unit?.start ?? 1))}
            inputMode="decimal"
            aria-label="Amount"
            className="h-14 min-w-0 flex-1 rounded-2xl border border-line bg-bg text-center num-display text-3xl font-black outline-none focus:border-accent"
          />
          <button type="button" aria-label="More" onClick={() => bump(1)} className={stepButton}>
            <Plus className="h-5 w-5" />
          </button>
        </div>
        {food && units.length > 1 && unit && entry && (
          <p className="mt-2 text-center text-xs font-semibold text-muted">
            {unit.id === 'portion'
              ? `${quantityLabel(qty)} × ${food.serving} = ${amountOf(unit, qty)} ${unitText}`
              : `${amountOf(unit, qty)} ${unitText}`}
          </p>
        )}

        <div className="mt-4 border-t border-line py-2">
          <p className="num-display text-3xl font-black text-accent">
            {totalKcal}
            <span className="text-base text-muted"> kcal</span>
          </p>
        </div>
        {entry && (
          <div className="grid grid-cols-3 divide-x divide-line text-center">
            {[
              ['Protein', totalProtein],
              ['Carbs', totalCarbs],
              ['Fat', totalFat],
            ].map(([label, value]) => (
              <div key={label} className="py-1">
                <p className="text-base font-semibold tabular-nums">{value} g</p>
                <p className="text-xs font-medium text-muted">{label}</p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => entry && onAdd(entry)}
          disabled={!entry}
          className="mt-4 min-h-14 w-full rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40 active:opacity-90"
        >
          Add
        </button>
      </div>
    </div>
  );
};
