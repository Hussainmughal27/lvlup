import { Goal, Meal, Sex, UserSettings } from '../types/fitness';

export interface DailyTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

// How active a week is, from the training days. Mostly sitting plus training.
const ACTIVITY: Record<number, number> = { 2: 1.375, 3: 1.45, 4: 1.5, 5: 1.55, 6: 1.6, 7: 1.65 };

// Share of maintenance calories eaten for each goal.
const GOAL_FACTOR: Record<Goal, number> = {
  fat_loss: 0.8,
  shape: 0.93,
  muscle_gain: 1.1,
  strength: 1.05,
  general: 1,
};

// Grams of protein per kg of body weight.
const PROTEIN_PER_KG: Record<Goal, number> = {
  fat_loss: 2,
  shape: 1.8,
  muscle_gain: 1.8,
  strength: 1.8,
  general: 1.6,
};

/** Mifflin St Jeor resting energy, in kcal a day. */
function restingKcal(sex: Sex | null, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (sex === 'male') return base + 5;
  if (sex === 'female') return base - 161;
  return base - 78; // halfway, when sex is not given
}

/**
 * A starting estimate of daily calories and protein. Everyone differs, so it is a
 * starting point to adjust from real weight changes, not a medical figure.
 */
export function dailyTargets(
  s: Pick<UserSettings, 'sex' | 'ageYears' | 'heightCm' | 'weightKg' | 'goal' | 'trainingDays'>
): DailyTargets | null {
  if (s.ageYears === null || s.heightCm === null || s.weightKg === null) return null;
  const maintenance =
    restingKcal(s.sex, s.weightKg, s.heightCm, s.ageYears) *
    (ACTIVITY[Math.min(7, Math.max(2, s.trainingDays))] ?? 1.45);
  // Never plan below a basic safe amount, even for fat loss
  const floor = s.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenance * GOAL_FACTOR[s.goal]) / 10) * 10);
  const proteinG = Math.round(s.weightKg * PROTEIN_PER_KG[s.goal]);
  const fatG = Math.round((kcal * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { kcal, proteinG, carbsG, fatG };
}

/** What one add action puts in the day: a food, how many portions, and what one portion holds. */
export interface MealEntry {
  key: string;
  name: string;
  servings: number;
  perKcal: number;
  perProteinG: number;
  perCarbsG: number;
  perFatG: number;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function mealFrom(entry: MealEntry, servings: number): Pick<Meal, 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'servings'> {
  return {
    servings: round3(servings),
    kcal: Math.round(entry.perKcal * servings),
    proteinG: Math.round(entry.perProteinG * servings),
    carbsG: Math.round(entry.perCarbsG * servings),
    fatG: Math.round(entry.perFatG * servings),
  };
}

function perPortionFields(entry: MealEntry): Pick<Meal, 'key' | 'perKcal' | 'perProteinG' | 'perCarbsG' | 'perFatG'> {
  return {
    key: entry.key,
    perKcal: entry.perKcal,
    perProteinG: entry.perProteinG,
    perCarbsG: entry.perCarbsG,
    perFatG: entry.perFatG,
  };
}

/** Adds a food to a day. The same food (same portion size) joins the entry already there. */
export function addMealEntry(meals: Meal[], entry: MealEntry, id: string, at: number): Meal[] {
  const i = meals.findIndex(
    (m) => m.key === entry.key && m.perKcal !== undefined && Math.abs(m.perKcal - entry.perKcal) < 0.5
  );
  if (i === -1) {
    return [...meals, { id, at, name: entry.name, ...perPortionFields(entry), ...mealFrom(entry, entry.servings) }];
  }
  const old = meals[i];
  const next = [...meals];
  next[i] = { ...old, ...perPortionFields(entry), ...mealFrom(entry, (old.servings ?? 1) + entry.servings) };
  return next;
}

/** The meal as portion data. Older entries without it count as one portion, or the "×3" in their name. */
function entryOf(m: Meal): MealEntry & { servings: number } {
  if (m.key && m.perKcal !== undefined && m.servings !== undefined) {
    return {
      key: m.key,
      name: m.name,
      servings: m.servings,
      perKcal: m.perKcal,
      perProteinG: m.perProteinG ?? 0,
      perCarbsG: m.perCarbsG ?? 0,
      perFatG: m.perFatG ?? 0,
    };
  }
  const found = /^(.*?)\s×(\d*)(½?)$/.exec(m.name.trim());
  const qty = found && (found[2] !== '' || found[3] !== '') ? Number(found[2] || 0) + (found[3] ? 0.5 : 0) : 1;
  const name = found && qty > 0 ? found[1] : m.name.trim();
  const n = found && qty > 0 ? qty : 1;
  return {
    key: name.toLowerCase(),
    name,
    servings: n,
    perKcal: m.kcal / n,
    perProteinG: m.proteinG / n,
    perCarbsG: (m.carbsG ?? 0) / n,
    perFatG: (m.fatG ?? 0) / n,
  };
}

/** Puts the same food on one line. Used on older logs that have the same food twice. */
export function consolidateMeals(meals: Meal[]): Meal[] {
  const out: Meal[] = [];
  for (const m of meals) {
    const e = entryOf(m);
    const i = out.findIndex((o) => entryOf(o).key === e.key && Math.abs(entryOf(o).perKcal - e.perKcal) < 0.5);
    if (i === -1) {
      out.push(m);
      continue;
    }
    const old = entryOf(out[i]);
    out[i] = { ...out[i], ...perPortionFields(old), name: old.name, ...mealFrom(old, old.servings + e.servings) };
  }
  return out;
}

/** How many portions a logged meal is, and what one portion holds. Works on older entries too. */
export function mealPortion(m: Meal): MealEntry {
  return entryOf(m);
}

/** Sets how many portions a meal is. Zero or less takes it out of the day. */
export function setMealServings(meals: Meal[], id: string, servings: number): Meal[] {
  if (!(servings > 0)) return meals.filter((m) => m.id !== id);
  return meals.map((m) => {
    if (m.id !== id) return m;
    const e = entryOf(m);
    return { ...m, name: e.name, ...perPortionFields(e), ...mealFrom(e, servings) };
  });
}

/** One more portion of something already logged. */
export function addOneMore(meals: Meal[], id: string): Meal[] {
  return meals.map((m) => {
    if (m.id !== id) return m;
    const e = entryOf(m);
    return { ...m, name: e.name, ...perPortionFields(e), ...mealFrom(e, e.servings + 1) };
  });
}

/** 1.5 -> "1½", 0.5 -> "½", 2 -> "2", 0.8 -> "0.8" */
export function quantityLabel(q: number): string {
  if (Math.abs(q * 2 - Math.round(q * 2)) > 1e-9) return String(Math.round(q * 100) / 100);
  const whole = Math.floor(q);
  if (q - whole >= 0.5) return whole > 0 ? `${whole}½` : '½';
  return String(whole);
}

export function dayTotals(meals: Meal[]): { kcal: number; proteinG: number; carbsG: number; fatG: number } {
  return meals.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + (m.carbsG ?? 0),
      fatG: acc.fatG + (m.fatG ?? 0),
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}
