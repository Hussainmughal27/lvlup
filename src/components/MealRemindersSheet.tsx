import React, { useState } from 'react';
import { Bell, Plus, Trash2, X } from 'lucide-react';
import { MealReminder } from '../types/fitness';
import { generateId } from '../storage';
import { buildMealRemindersIcs, MAX_MEAL_REMINDERS, perMealTarget } from '../utils/mealReminders';
import { downloadIcs, isValidTime } from '../utils/reminder';

interface MealRemindersSheetProps {
  reminders: MealReminder[];
  targets: { kcal: number; proteinG: number } | null;
  onChange: (list: MealReminder[]) => void;
  onClose: () => void;
}

/**
 * Meal times. A web app cannot ring once it is closed, so they go to the phone's calendar as a file
 * and the calendar app does the ringing.
 */
export const MealRemindersSheet: React.FC<MealRemindersSheetProps> = ({ reminders, targets, onChange, onClose }) => {
  const [saved, setSaved] = useState(false);
  const active = reminders.filter((r) => r.on);
  const share = perMealTarget(targets, active.length);

  const update = (id: string, patch: Partial<MealReminder>) => {
    setSaved(false);
    onChange(reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const add = () => {
    if (reminders.length >= MAX_MEAL_REMINDERS) return;
    setSaved(false);
    onChange([...reminders, { id: generateId(), label: 'Meal', time: '12:00', on: true }]);
  };

  const remove = (id: string) => {
    setSaved(false);
    onChange(reminders.filter((r) => r.id !== id));
  };

  const download = () => {
    downloadIcs(buildMealRemindersIcs(reminders, targets), 'atrova-meal-reminders.ics');
    setSaved(true);
  };

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <Bell className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold">Meal reminders</h2>
              {share && (
                <p className="text-xs text-muted">
                  About {share.kcal} kcal and {share.proteinG} g protein per meal
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {reminders.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              No reminders yet.
            </p>
          )}
          {reminders.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-bg p-3">
              <div className="flex items-center gap-2">
                <input
                  value={r.label}
                  onChange={(e) => update(r.id, { label: e.target.value.slice(0, 24) })}
                  onBlur={() => r.label.trim() === '' && update(r.id, { label: 'Meal' })}
                  aria-label="Name"
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 text-base font-bold outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => remove(r.id)}
                  aria-label={`Delete ${r.label}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted active:bg-elevated"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3">
                <input
                  type="time"
                  value={r.time}
                  onChange={(e) => isValidTime(e.target.value) && update(r.id, { time: e.target.value })}
                  aria-label={`${r.label} time`}
                  className="min-h-12 w-40 rounded-xl border border-line bg-surface px-3 text-base font-bold text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.on}
                  aria-label={`${r.label} on or off`}
                  onClick={() => update(r.id, { on: !r.on })}
                  className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${r.on ? 'bg-accent' : 'bg-line'}`}
                >
                  <span
                    className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                      r.on ? 'translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        {reminders.length < MAX_MEAL_REMINDERS && (
          <button
            type="button"
            onClick={add}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-bold text-muted active:bg-elevated"
          >
            <Plus className="h-4 w-4" />
            Add a reminder
          </button>
        )}

        <button
          type="button"
          onClick={download}
          disabled={active.length === 0}
          className="mt-4 min-h-14 w-full rounded-2xl bg-accent text-base font-black text-accent-ink disabled:opacity-40 active:opacity-90"
        >
          Add to my calendar
        </button>
        <p className="mt-2 text-center text-xs text-muted">
          {saved ? 'Open the downloaded file to add them.' : 'Your calendar rings them. Add again after any change.'}
        </p>
      </div>
    </div>
  );
};
