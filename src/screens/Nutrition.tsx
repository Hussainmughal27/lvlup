import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bell, Plus, ScanLine, Search, X } from 'lucide-react';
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

/** Eases a number from where it was to its new value, so rings and bars fill instead of jumping. */
function useEased(target: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(target));
    return () => cancelAnimationFrame(id);
  }, [target]);
  return shown;
}

const RING = { size: 168, stroke: 14 };

/** The calorie ring. The arc fills smoothly whenever food is added. */
const CalorieRing: React.FC<{ eaten: number; goal: number }> = ({ eaten, goal }) => {
  const r = (RING.size - RING.stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = useEased(goal > 0 ? Math.min(1, eaten / goal) : 0);
  const over = goal > 0 && eaten > goal;
  return (
    <div className="relative shrink-0" style={{ width: RING.size, height: RING.size }}>
      <svg width={RING.size} height={RING.size} viewBox={`0 0 ${RING.size} ${RING.size}`} className="-rotate-90">
        <circle cx={RING.size / 2} cy={RING.size / 2} r={r} fill="none" stroke="color-mix(in srgb, var(--color-ink) 12%, transparent)" strokeWidth={RING.stroke} />
        <circle
          cx={RING.size / 2}
          cy={RING.size / 2}
          r={r}
          fill="none"
          stroke={over ? 'var(--color-danger)' : 'var(--color-accent)'}
          strokeWidth={RING.stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className="ring-fill"
          style={{ filter: 'drop-shadow(0 0 6px color-mix(in srgb, var(--color-accent) 40%, transparent))' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[40px] leading-none font-extrabold tabular-nums">{eaten}</span>
        <span className="mt-1 font-mono text-xs font-semibold text-muted">/ {goal} kcal</span>
      </div>
    </div>
  );
};

/** One nutrient line: what was eaten against the goal, in its own theme colour. */
const Macro: React.FC<{ label: string; value: number; goal: number; color: string }> = ({ label, value, goal, color }) => {
  const ratio = useEased(goal > 0 ? Math.min(1, value / goal) : 0);
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs font-bold">
        <span style={{ color }}>{label}</span>
        <span className="font-mono">
          {value}
          <span className="text-muted"> / {goal}g</span>
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--color-ink) 12%, transparent)" }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${ratio * 100}%`,
            background: color,
            transition: 'width 900ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
    </div>
  );
};

/** Last 7 days of calories. The picked day is lit; tap a bar to open that day. */
const WeekBars: React.FC<{
  days: { offset: number; label: string; kcal: number }[];
  goal: number;
  selected: number;
  onPick: (offset: number) => void;
}> = ({ days, goal, selected, onPick }) => {
  const max = Math.max(goal, ...days.map((d) => d.kcal), 1);
  const H = 96;
  return (
    <div className="relative">
      {goal > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-muted/50"
          style={{ bottom: 22 + (goal / max) * H }}
        />
      )}
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => {
          const on = d.offset === selected;
          return (
            <button
              key={d.offset}
              type="button"
              onClick={() => onPick(d.offset)}
              aria-label={`${d.label}: ${d.kcal} kcal`}
              aria-pressed={on}
              className="flex flex-col items-center gap-1.5"
            >
              <span className="flex w-full items-end justify-center" style={{ height: H }}>
                <span
                  className="grow-y w-full max-w-7 rounded-md"
                  style={{
                    height: Math.max(4, (d.kcal / max) * H),
                    background: on ? 'var(--color-accent)' : 'color-mix(in srgb, var(--color-accent) 30%, var(--color-elevated))',
                    animationDelay: `${(6 + d.offset) * 50}ms`,
                  }}
                />
              </span>
              <span className={`text-[10px] font-bold ${on ? 'text-accent' : 'text-muted'}`}>{d.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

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
  const addRef = useRef<HTMLDivElement>(null);
  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const o = i - 6;
        const d = new Date();
        d.setDate(d.getDate() + o);
        return {
          offset: o,
          label: o === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'narrow' }),
          kcal: dayTotals(settings.mealLog[getLocalDateISO(d)] ?? []).kcal,
        };
      }),
    [settings.mealLog],
  );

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
    <div className="space-y-4 px-4 pt-5 pb-[calc(2.5rem+var(--music-height,0px)+env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back"
          className="flex h-11 w-11 items-center justify-center liquid-ctl"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="title flex-1">Nutrition</h1>
        <button
          type="button"
          onClick={() => setReminders(true)}
          aria-label="Meal reminders"
          className="flex h-11 w-11 items-center justify-center liquid-ctl"
        >
          <Bell className="h-5 w-5" />
        </button>
      </header>

      {/* Today / Yesterday */}
      <div className="soft-glass grid grid-cols-2 gap-1 rounded-full border p-1" role="tablist" aria-label="Day">
        {([[0, 'Today'], [-1, 'Yesterday']] as const).map(([o, text]) => (
          <button
            key={o}
            type="button"
            role="tab"
            aria-selected={offset === o}
            onClick={() => setOffset(o)}
            className={`min-h-10 rounded-full text-sm font-bold transition-colors duration-200 ${
              offset === o ? 'bg-accent text-accent-ink' : 'text-muted'
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      <Card className="space-y-5">
        {targets ? (
          <>
            <div className="flex items-center gap-5">
              <CalorieRing eaten={totals.kcal} goal={targets.kcal} />
              <div className="min-w-0 flex-1 space-y-4">
                <Macro label="Protein" value={totals.proteinG} goal={targets.proteinG} color="var(--macro-protein)" />
                <Macro label="Carbs" value={totals.carbsG} goal={targets.carbsG} color="var(--macro-carbs)" />
                <Macro label="Fat" value={totals.fatG} goal={targets.fatG} color="var(--macro-fat)" />
              </div>
            </div>
            <p className={`text-center text-sm font-bold ${totals.kcal > targets.kcal ? 'text-danger' : 'text-muted'}`}>
              {totals.kcal > targets.kcal
                ? `${totals.kcal - targets.kcal} kcal over your goal`
                : `${targets.kcal - totals.kcal} kcal left`}
            </p>
          </>
        ) : (
          <div className="space-y-2">
            <p className="num-display text-4xl font-black">{totals.kcal}</p>
            <p className="text-xs font-semibold text-muted">kcal eaten</p>
            <p className="text-sm text-muted">Add your age, height and weight in Profile to get a daily target.</p>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Last 7 days</SectionTitle>
        <WeekBars days={week} goal={targets?.kcal ?? 0} selected={offset} onPick={setOffset} />
      </Card>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="heading">{offset === 0 ? "Today's meals" : offset === -1 ? "Yesterday's meals" : `${label} meals`}</h2>
          <button
            type="button"
            onClick={() => addRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="flex min-h-9 items-center gap-1 text-sm font-bold text-accent"
          >
            Add
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setScan(true)}
          className="soft-glass flex min-h-12 w-full items-center justify-center gap-2 rounded-full border text-sm font-extrabold"
        >
          <ScanLine className="h-5 w-5" />
          Scan food
          <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-black text-accent-ink">PRO · SOON</span>
        </button>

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

      <div ref={addRef} className="scroll-mt-4" />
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
                group === g.id ? 'bg-accent text-accent-ink' : 'soft-glass border text-muted'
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
