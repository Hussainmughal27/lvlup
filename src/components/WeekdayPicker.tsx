import React from 'react';

const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeekdayPickerProps {
  /** Selected weekdays, 0 = Monday. */
  selected: number[];
  onChange: (days: number[]) => void;
}

/** Seven equal buttons. Tap a day to train on it; the others are rest days. */
export const WeekdayPicker: React.FC<WeekdayPickerProps> = ({ selected, onChange }) => (
  <div className="grid grid-cols-7 gap-0.5" role="group" aria-label="Training days">
    {LABELS.map((label, i) => {
      const on = selected.includes(i);
      return (
        <button
          key={label}
          type="button"
          aria-pressed={on}
          onClick={() =>
            onChange(on ? selected.filter((d) => d !== i) : [...selected, i].sort((a, b) => a - b))
          }
          className={`flex min-h-14 flex-col items-center justify-center rounded-lg border text-xs font-extrabold ${
            on
              ? 'border-accent bg-accent text-accent-ink'
              : 'border-line bg-surface text-muted active:bg-elevated'
          }`}
        >
          {label}
          <span className="mt-0.5 text-xs font-semibold opacity-80">{on ? 'Train' : 'Rest'}</span>
        </button>
      );
    })}
  </div>
);
