import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, ChevronRight, Plus, ScanLine, Search, X } from 'lucide-react';
import { Card, SectionTitle } from '../components/ui/Card';
import { generateId, getLocalDateISO } from '../storage';
import { navigate } from '../router';
import { Meal, UserSettings } from '../types/fitness';
import { FadeScroll } from '../components/FadeScroll';
import { EditMealSheet } from '../components/EditMealSheet';
import { FoodSheet } from '../components/FoodSheet';
import { MealRemindersSheet } from '../components/MealRemindersSheet';
import { ScanSoonSheet } from '../components/ScanSoonSheet';
import { emojiFor, Food, FOODS, FOOD_GROUPS, FoodGroup } from '../data/foods';
import {
  addMealEntry,
  addOneMore,
  consolidateMeals,
  dailyTargets,
  dayTotals,
  MealEntry,
  quantityLabel,
  setMealServings,
} from '../utils/nutrition';

interface NutritionProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

// Two rows of logged foods show, with a hint of the third. The food list shows about five and a half rows.
const MEALS_HEIGHT = 222;
const FOODS_HEIGHT = 244; // three rows of two foods and a hint of the fourth

const Bar: React.FC<{ value: number; max: number; over?: boolean }> = ({ value, max, over }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-bg">
    <div
      className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-danger' : 'bg-accent'}`}
      style={{ width: `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }}
    />
  </div>
);

/** One small nutrient line: what was eaten against the goal. */
const Macro: React.FC<{ label: string; value: number; goal: number }> = ({ label, value, goal }) => (
  <div>
    <div className="flex items-baseline justify-between text-[11px] font-bold">
      <span className="text-muted">{label}</span>
      <span className="font-mono">
        {value}
        <span className="text-muted">/{goal}g</span>
      </span>
    </div>
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg">
      <div
        className="h-full rounded-full bg-accent transition-all duration-500"
        style={{ width: `${Math.min(100, goal > 0 ? (value / goal) * 100 : 0)}%` }}
      />
    </div>
  </div>
);

const dayButton =
  'flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface disabled:opacity-30';

/** Daily calories and protein: a target from the person's body and goal, and a simple food log. */
export const Nutrition: React.FC<NutritionProps> = ({ settings, onUpdateSettings }) => {
  const [offset, setOffset] = useState(0); // 0 = today, -1 = yesterday ...
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | 'all'>('all');
  const [scan, setScan] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ food: Food | null; name?: string } | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  const date = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d;
  }, [offset]);
  const dateKey = getLocalDateISO(date);
  const meals = settings.mealLog[dateKey] ?? [];
  const totals = dayTotals(meals);
  const targets = dailyTargets(settings);

  const setMeals = (list: Meal[]) => {
    const next = { ...settings.mealLog };
    if (list.length === 0) delete next[dateKey];
    else next[dateKey] = list;
    onUpdateSettings({ mealLog: next });
  };

  // Older logs can have the same food on two lines. Put them together once.
  useEffect(() => {
    const merged = consolidateMeals(meals);
    if (merged.length !== meals.length) setMeals(merged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, meals]);

  const editMeal = editId ? (meals.find((m) => m.id === editId) ?? null) : null;

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      FOODS.filter(
        (f) => (group === 'all' || f.group === group) && (q === '' || f.name.toLowerCase().includes(q)),
      ),
    [group, q],
  );

  const showToast = (text: string, undo?: () => void) => {
    setToast({ text, undo });
    window.setTimeout(() => setToast((cur) => (cur && cur.text === text ? null : cur)), 3500);
  };

  const logEntry = (entry: MealEntry) => {
    setMeals(addMealEntry(meals, entry, generateId(), Date.now()));
    setSheet(null);
    navigator.vibrate?.(12);
    showToast(`Added ${entry.name}`);
  };

  const removeMeal = (meal: Meal) => {
    const before = meals;
    setMeals(meals.filter((x) => x.id !== meal.id));
    showToast(`Removed ${meal.name}`, () => {
      setMeals(before);
      setToast(null);
    });
  };

  const label =
    offset === 0
      ? 'Today'
      : offset === -1
        ? 'Yesterday'
        : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const inputClass =
    'min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base outline-none focus:border-accent';

  return (
    <div className="space-y-4 px-4 pt-5 pb-10">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="flex-1 text-2xl font-black">Calories</h1>
        <button
          type="button"
          onClick={() => setReminders(true)}
          aria-label="Meal reminders"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface"
        >
          <Bell className="h-5 w-5" />
        </button>
      </header>

      <Card className="space-y-4">
        {targets ? (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="font-mono text-4xl font-black">
                  {totals.kcal}
                  <span className="text-lg text-muted"> / {targets.kcal}</span>
                </p>
                <p className="text-xs font-semibold text-muted">kcal eaten</p>
              </div>
              <p className={`text-sm font-extrabold ${totals.kcal > targets.kcal ? 'text-danger' : 'text-accent'}`}>
                {totals.kcal > targets.kcal
                  ? `${totals.kcal - targets.kcal} over`
                  : `${targets.kcal - totals.kcal} left`}
              </p>
            </div>
            <Bar value={totals.kcal} max={targets.kcal} over={totals.kcal > targets.kcal} />
            <div className="grid grid-cols-3 gap-3">
              <Macro label="Protein" value={totals.proteinG} goal={targets.proteinG} />
              <Macro label="Carbs" value={totals.carbsG} goal={targets.carbsG} />
              <Macro label="Fat" value={totals.fatG} goal={targets.fatG} />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-mono text-4xl font-black">{totals.kcal}</p>
            <p className="text-xs font-semibold text-muted">kcal eaten</p>
            <p className="text-sm text-muted">Add your age, height and weight in Profile to get a daily target.</p>
          </div>
        )}
      </Card>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => setOffset((o) => o - 1)}
              className={dayButton}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="min-w-24 text-center text-sm font-extrabold">{label}</span>
            <button
              type="button"
              aria-label="Next day"
              disabled={offset >= 0}
              onClick={() => setOffset((o) => Math.min(0, o + 1))}
              className={dayButton}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setScan(true)}
            className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-extrabold active:opacity-70"
          >
            <ScanLine className="h-5 w-5" />
            Scan food
            <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-black text-accent-ink">PRO</span>
          </button>
        </div>

        {meals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
            Nothing logged yet.
          </p>
        ) : (
          <FadeScroll maxHeight={MEALS_HEIGHT} resetKey={dateKey}>
            <div className="grid grid-cols-2 gap-2.5 py-1">
              {meals.map((m) => {
                const servings = m.servings ?? 1;
                return (
                  <div key={m.id} className="flex flex-col rounded-2xl border border-line bg-surface p-2.5">
                    <button
                      type="button"
                      onClick={() => setEditId(m.id)}
                      aria-label={`Edit ${m.name}`}
                      className="flex items-start gap-2 text-left active:opacity-70"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bg text-lg"
                        aria-hidden
                      >
                        {emojiFor(m.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-[13px] leading-tight font-bold">{m.name}</span>
                        <span className="mt-0.5 block font-mono text-[11px] text-muted">
                          {servings !== 1 ? `×${quantityLabel(servings)} · ` : ''}
                          {m.kcal} kcal
                        </span>
                      </span>
                    </button>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => removeMeal(m)}
                        className="flex h-8 items-center justify-center gap-1 rounded-lg border border-line text-[11px] font-bold text-muted active:bg-elevated"
                      >
                        <X className="h-3 w-3" />
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMeals(addOneMore(meals, m.id));
                          navigator.vibrate?.(10);
                        }}
                        className="flex h-8 items-center justify-center gap-1 rounded-lg border border-accent text-[11px] font-bold text-accent active:opacity-70"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </FadeScroll>
        )}
      </section>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle>Add food</SectionTitle>
          <button
            type="button"
            onClick={() => setSheet({ food: null })}
            className="flex h-9 items-center gap-1.5 rounded-full border border-accent px-3.5 text-xs font-extrabold text-accent active:opacity-70"
          >
            <Plus className="h-3.5 w-3.5" />
            My own
          </button>
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roti, biryani, burger"
            className={`${inputClass} pl-10`}
          />
        </label>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {[{ id: 'all' as const, label: 'All' }, ...FOOD_GROUPS].map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              aria-pressed={group === g.id}
              className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                group === g.id ? 'bg-accent text-accent-ink' : 'border border-line bg-bg text-muted'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        {matches.length === 0 ? (
          <div className="space-y-2 py-2 text-center">
            <p className="text-sm text-muted">Not in the list.</p>
            <button
              type="button"
              onClick={() => setSheet({ food: null, name: query.trim() })}
              className="min-h-11 rounded-2xl bg-accent px-5 text-sm font-black text-accent-ink"
            >
              Add your own
            </button>
          </div>
        ) : (
          <FadeScroll maxHeight={FOODS_HEIGHT} resetKey={`${group}|${q}`}>
            <ul className="grid grid-cols-2 gap-2 py-1">
              {matches.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => setSheet({ food: f })}
                    className="flex h-[58px] w-full items-center gap-2 rounded-xl border border-line bg-bg px-2 text-left active:bg-elevated"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center text-xl" aria-hidden>
                      {f.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] leading-tight font-bold">{f.name}</span>
                      <span className="block truncate font-mono text-[10.5px] text-muted">
                        {f.serving} · {f.kcal}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </FadeScroll>
        )}
      </Card>

      {scan && <ScanSoonSheet onClose={() => setScan(false)} />}

      {reminders && (
        <MealRemindersSheet
          reminders={settings.mealReminders}
          targets={targets ? { kcal: targets.kcal, proteinG: targets.proteinG } : null}
          onChange={(list) => onUpdateSettings({ mealReminders: list })}
          onClose={() => setReminders(false)}
        />
      )}

      {editMeal && (
        <EditMealSheet
          key={editMeal.id}
          meal={editMeal}
          onClose={() => setEditId(null)}
          onSave={(servings) => {
            setMeals(setMealServings(meals, editMeal.id, servings));
            setEditId(null);
          }}
          onRemove={() => {
            setEditId(null);
            removeMeal(editMeal);
          }}
        />
      )}

      {sheet && (
        <FoodSheet
          key={sheet.food?.name ?? sheet.name ?? 'custom'}
          food={sheet.food}
          initialName={sheet.name}
          onClose={() => setSheet(null)}
          onAdd={logEntry}
        />
      )}

      {toast && (
        <div className="anim-fade pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
          <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3 text-sm font-bold shadow-lg">
            <span className="truncate">{toast.text}</span>
            {toast.undo && (
              <button type="button" onClick={toast.undo} className="shrink-0 font-black text-accent">
                Undo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
