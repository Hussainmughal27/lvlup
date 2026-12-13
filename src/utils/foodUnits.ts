import { carbsOf, Food } from '../data/foods';
import { MealEntry } from './nutrition';

/** One way to say how much was eaten: portions, grams, pao, glasses, ml. */
export interface FoodUnit {
  id: string;
  label: string;
  amount: number; // grams (or ml for drinks) in one of this unit
  step: number;
  start: number;
  min: number;
  max: number;
}

const unit = (id: string, label: string, amount: number, step: number, start: number, min: number, max: number): FoodUnit => ({
  id,
  label,
  amount,
  step,
  start,
  min,
  max,
});

export const isLiquid = (food: Food) => food.kind === 'glass' || food.kind === 'cup';

/**
 * The units offered for a food, only the ones that make sense for it.
 * Roti is counted, a curry is a bowl or grams, nuts also go by the pao, a lassi is a glass or ml.
 */
export function unitsFor(food: Food): FoodUnit[] {
  const own = unit('portion', food.serving, food.grams, 0.5, 1, 0.5, 20);
  const grams = unit('g', 'Grams', 1, 10, 100, 5, 5000);
  const ml = unit('ml', 'ml', 1, 50, 250, 10, 5000);
  switch (food.kind) {
    case 'piece':
      return [own];
    case 'dish':
      return [own, grams];
    case 'dry':
      return [
        own,
        grams,
        unit('pao', 'Pao · 250 g', 250, 0.5, 1, 0.5, 20),
        unit('halfkg', '½ kg', 500, 1, 1, 1, 10),
      ];
    case 'glass':
      return food.grams === 500 ? [own, ml] : [own, unit('large', 'Large · 500 ml', 500, 0.5, 1, 0.5, 10), ml];
    case 'cup':
      return [own, ml];
  }
}

export function clampQuantity(u: FoodUnit, qty: number): number {
  if (!Number.isFinite(qty)) return u.start;
  return Math.min(u.max, Math.max(u.min, qty));
}

/** The weight (or volume) eaten, for showing next to the calories. */
export function amountOf(u: FoodUnit, qty: number): number {
  return Math.round(u.amount * qty);
}

export function entryFor(food: Food, u: FoodUnit, qty: number): MealEntry {
  const servings = (u.amount * clampQuantity(u, qty)) / food.grams;
  return {
    key: food.name.toLowerCase(),
    name: food.name,
    servings,
    perKcal: food.kcal,
    perProteinG: food.proteinG,
    perCarbsG: carbsOf(food),
    perFatG: food.fatG,
  };
}
