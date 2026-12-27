import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, Plus, ScanLine, Search, X } from 'lucide-react';
import { FoodThumb } from '../components/FoodThumb';
import { PageHeader } from '../components/ui/PageHeader';
import { Portal } from '../components/ui/Portal';
import { SectionTitle } from '../components/ui/Card';
import { generateId, getLocalDateISO } from '../storage';
import { navigate } from '../router';
import { Meal, UserSettings } from '../types/fitness';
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
  /** 'log' is the day's summary and meals; 'add' is the food list. */
  page: 'log' | 'add';
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

// The picked day is carried to the add-food page and back.
let carriedOffset = 0;
let openedFromLog = false;

/** Eases a number from where it was to its new value, so rings and bars fill instead of jumping. */
function useEased(target: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(target));
    return () => cancelAnimationFrame(id);
  }, [target]);
  return shown;
}

const RING = { size: 128, stroke: 11 };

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
        <span className="font-display text-[34px] leading-none font-extrabold tabular-nums">{eaten}</span>
        <span className="mt-1 font-mono text-[11px] font-semibold text-muted">/ {goal} kcal</span>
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
export const Nutrition: React.FC<NutritionProps> = ({ page, settings, onUpdateSettings }) => {
  const [offset, setOffset] = useState(carriedOffset); // 0 = today, -1 = yesterday ...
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
  useEffect(() => {
    if (page === 'log') carriedOffset = 0;
    window.scrollTo(0, 0);
  }, [page]);
  const openAdd = () => {
    carriedOffset = offset;
    openedFromLog = true;
    navigate('/food');
  };
  const closeAdd = () => {
    carriedOffset = offset;
    if (openedFromLog) window.history.back();
    else navigate('/nutrition', { replace: true });
  };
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
    const before = meals;
    setMeals(addMealEntry(meals, entry, generateId(), Date.now()));
    setSheet(null);
    navigator.vibrate?.(12);
    showToast(`Added ${entry.name}`, () => {
      setMeals(before);
      setToast(null);
    });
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

  const overlays = (
    <>
      {sheet && (
        <Portal>
          <FoodSheet
            key={sheet.food?.name ?? sheet.name ?? 'custom'}
            food={sheet.food}
            initialName={sheet.name}
            onClose={() => setSheet(null)}
            onAdd={logEntry}
          />
        </Portal>
      )}
      {toast && !sheet && (
        <Portal>
          <div className="anim-fade pointer-events-none fixed inset-x-0 bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+var(--music-height,0px))] z-[60] flex justify-center px-4">
            <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3 text-sm font-bold text-ink shadow-lg">
              <span className="truncate">{toast.text}</span>
              {toast.undo && (
                <button type="button" onClick={toast.undo} className="shrink-0 font-black text-accent">
                  Undo
                </button>
              )}
            </div>
          </div>
        </Portal>
      )}
    </>
  );

  const pagePadding = 'px-4 pt-4 pb-[calc(5rem+var(--music-height,0px)+env(safe-area-inset-bottom))]';

  if (page === 'add') {
    const sections =
      group === 'all' && q === ''
        ? FOOD_GROUPS.map((g) => ({ title: g.label, foods: matches.filter((f) => f.group === g.id) }))
        : [{ title: '', foods: matches }];
    return (
      <div className={`space-y-3 ${pagePadding}`}>
        <header className="flex min-h-11 items-center gap-1">
          <button type="button" onClick={closeAdd} aria-label="Back" className="-ml-2 flex h-11 w-11 items-center justify-center active:opacity-60">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="title truncate">Add food</h1>
            <p className="caption">
              {label} · {totals.kcal}
              {targets ? ` of ${targets.kcal}` : ''} kcal
            </p>
          </div>
          <button type="button" onClick={() => setSheet({ food: null })} className="flex min-h-11 items-center gap-1 text-sm font-bold text-accent">
            <Plus className="h-4 w-4" />
            My own
          </button>
        </header>

        <div className="sticky top-0 z-10 -mx-4 space-y-2 bg-bg px-4 py-2">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roti, biryani, burger"
              aria-label="Search food"
              className="min-h-12 w-full rounded-2xl border border-line bg-surface pr-4 pl-10 text-base outline-none focus:border-accent"
            />
          </label>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {[{ id: 'all' as const, label: 'All' }, ...FOOD_GROUPS].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroup(g.id)}
                aria-pressed={group === g.id}
                className={`min-h-10 shrink-0 rounded-full px-4 text-[13px] font-bold transition-colors ${
                  group === g.id ? 'bg-accent text-accent-ink' : 'border border-line text-muted'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="space-y-2 py-8 text-center">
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
          sections.map((sec) => (
            <section key={sec.title || 'results'}>
              {sec.title && <h2 className="section-label pt-2 pb-1">{sec.title}</h2>}
              <ul className="divide-y divide-line">
                {sec.foods.map((f) => (
                  <li key={f.name}>
                    <button
                      type="button"
                      onClick={() => setSheet({ food: f })}
                      aria-label={`Add ${f.name}`}
                      className="flex w-full items-center gap-3 py-2.5 text-left active:opacity-70"
                    >
                      <FoodThumb name={f.name} emoji={f.emoji} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold">{f.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted">
                          {f.serving} · {f.kcal} kcal · {f.proteinG} g protein
                        </span>
                      </span>
                      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {overlays}
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${pagePadding}`}>
      <PageHeader
        title="Nutrition"
        back="/"
        right={
          <button type="button" onClick={() => setReminders(true)} aria-label="Meal reminders" className="flex h-11 w-11 items-center justify-center active:opacity-60">
            <Bell className="h-5 w-5" />
          </button>
        }
      />

      {/* Today / Yesterday */}
      <div className="grid grid-cols-2 border-b border-line" role="tablist" aria-label="Day">
        {([[0, 'Today'], [-1, 'Yesterday']] as const).map(([o, text]) => (
          <button
            key={o}
            type="button"
            role="tab"
            aria-selected={offset === o}
            onClick={() => setOffset(o)}
            className={`-mb-px min-h-11 border-b-2 text-sm font-bold ${offset === o ? 'border-accent text-ink' : 'border-transparent text-muted'}`}
          >
            {text}
          </button>
        ))}
      </div>

      {targets ? (
        <section className="space-y-3">
          <div className="flex items-center gap-5">
            <CalorieRing eaten={totals.kcal} goal={targets.kcal} />
            <div className="min-w-0 flex-1 space-y-3.5">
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
        </section>
      ) : (
        <section className="space-y-1">
          <p className="num-display text-4xl font-black">{totals.kcal}</p>
          <p className="caption">kcal eaten</p>
          <p className="text-sm text-muted">Add your age, height and weight in Profile to get a daily target.</p>
        </section>
      )}

      <button
        type="button"
        onClick={openAdd}
        className="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-accent text-base font-bold text-accent-ink active:scale-[0.98]"
      >
        <Plus className="h-5 w-5" strokeWidth={2.6} />
        Add food
      </button>

      <section>
        <h2 className="heading pb-1">{offset === 0 ? "Today's meals" : offset === -1 ? "Yesterday's meals" : `${label} meals`}</h2>
        {meals.length === 0 ? (
          <p className="border-y border-line py-6 text-center text-sm text-muted">Nothing logged yet.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {meals.map((m) => {
              const servings = m.servings ?? 1;
              return (
                <li key={m.id} className="flex items-center gap-1 py-2.5">
                  <button type="button" onClick={() => setEditId(m.id)} aria-label={`Edit ${m.name}`} className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-70">
                    <FoodThumb name={m.name} emoji={emojiFor(m.name)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold">{m.name}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {servings !== 1 ? `×${quantityLabel(servings)} · ` : ''}
                        {m.kcal} kcal
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMeals(addOneMore(meals, m.id));
                      navigator.vibrate?.(10);
                    }}
                    aria-label={`One more ${m.name}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center text-accent active:opacity-60"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => removeMeal(m)} aria-label={`Remove ${m.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted active:text-danger">
                    <X className="h-[18px] w-[18px]" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button type="button" onClick={() => setScan(true)} className="flex min-h-12 w-full items-center justify-center gap-2 text-sm font-bold text-muted">
          <ScanLine className="h-5 w-5" />
          Scan food
          <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-black text-accent-ink">PRO · SOON</span>
        </button>
      </section>

      {week.some((d) => d.kcal > 0) && (
        <section className="space-y-3">
          <SectionTitle>Last 7 days</SectionTitle>
          <WeekBars days={week} goal={targets?.kcal ?? 0} selected={offset} onPick={setOffset} />
        </section>
      )}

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

      {overlays}
    </div>
  );
};
