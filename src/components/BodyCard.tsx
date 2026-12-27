import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { SectionTitle } from './ui/Card';
import { Button } from './ui/Button';
import { Portal } from './ui/Portal';
import { BodyEntry, UserSettings } from '../types/fitness';
import { getLocalDateISO } from '../storage';
import { entriesInRange, removeBodyEntry, upsertBodyEntry, weightChangeKg } from '../utils/bodyLog';
import { bmi, bmiLabel, LIMITS, OPTIONAL_LIMITS, parseBounded } from '../utils/profile';
import { fromDisplayWeight, toDisplayWeight } from '../utils/planHelpers';

interface BodyCardProps {
  settings: UserSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<Pick<UserSettings, 'bodyLog' | 'weightKg' | 'waistCm'>>) => void;
}

const RANGES = [
  { id: '30', label: '30 days', days: 30 },
  { id: '90', label: '90 days', days: 90 },
  { id: 'all', label: 'All', days: null },
] as const;

const W = 320;
const H = 150;
const PAD = { l: 46, r: 14, t: 14, b: 24 };

const shortDate = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${Number(d)}/${Number(m)}`;
};

/** Line chart of weight over time, with the goal weight as a dashed line. */
const WeightChart: React.FC<{ entries: BodyEntry[]; goalKg: number | null; unit: UserSettings['weightUnit'] }> = ({
  entries,
  goalKg,
  unit,
}) => {
  const vals = entries.map((e) => toDisplayWeight(e.weightKg, unit));
  const goal = goalKg !== null ? toDisplayWeight(goalKg, unit) : null;
  const all = goal !== null ? [...vals, goal] : vals;
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (max - min < 2) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.1;
  max += span * 0.1;
  // Keep a week without a reading visible as a week, not one equal step.
  const dates = entries.map(entry => Date.parse(entry.date));
  const duration = dates[dates.length - 1] - dates[0];
  const x = (i: number) => PAD.l + (duration ? (dates[i] - dates[0]) / duration : 0.5) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const area = `M${x(0).toFixed(1)},${H - PAD.b} L${pts.join(' L')} L${x(vals.length - 1).toFixed(1)},${H - PAD.b} Z`;
  const ticks = [max - (max - min) * 0.1, (max + min) / 2, min + (max - min) * 0.1];
  const last = vals.length - 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Weight over time">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth="1" />
          <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-muted font-mono" fontSize="12">
            {Math.round(v * 10) / 10}
          </text>
        </g>
      ))}
      {goal !== null && (
        <g>
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={y(goal)}
            y2={y(goal)}
            className="stroke-accent"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.8"
          />
          <text x={W - PAD.r} y={y(goal) - 4} textAnchor="end" className="fill-accent font-bold" fontSize="12">
            Goal
          </text>
        </g>
      )}
      {vals.length > 1 && <path d={area} className="fill-accent" opacity="0.07" />}
      {vals.length > 1 && (
        <polyline
          points={pts.join(' ')}
          fill="none"
          className="stroke-accent"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <circle cx={x(last)} cy={y(vals[last])} r="4.5" className="fill-accent" />
      <text x={x(0)} textAnchor={last ? 'start' : 'middle'} y={H - 5} className="fill-muted" fontSize="12">
        {shortDate(entries[0].date)}
      </text>
      {last > 0 && <text x={W - PAD.r} y={H - 5} textAnchor="end" className="fill-muted" fontSize="12">
        {shortDate(entries[last].date)}
      </text>}
    </svg>
  );
};

/** Profile Overview card: log weight and waist, see the trend and BMI. */
export const BodyCard: React.FC<BodyCardProps> = ({ settings, onUpdate, onClose }) => {
  const unit = settings.weightUnit;
  const [range, setRange] = useState<(typeof RANGES)[number]['id']>('90');
  const [open, setOpen] = useState(false);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const today = getLocalDateISO();

  const log = settings.bodyLog;
  const days = RANGES.find((r) => r.id === range)?.days ?? null;
  const shown = entriesInRange(log, days);
  const latest = log[log.length - 1];
  const change = weightChangeKg(shown);
  const currentKg = latest?.weightKg ?? settings.weightKg;
  const bmiValue = currentKg && settings.heightCm ? bmi(currentKg, settings.heightCm) : null;
  const goalKg = settings.goalWeightKg;

  const openForm = () => {
    const kg = latest?.weightKg ?? settings.weightKg;
    setWeight(kg !== null && kg !== undefined ? String(toDisplayWeight(kg, unit)) : '');
    setWaist(latest?.waistCm ?? settings.waistCm ? String(latest?.waistCm ?? settings.waistCm) : '');
    setOpen(true);
  };

  const weightLimits = [
    toDisplayWeight(LIMITS.weight[0], unit),
    toDisplayWeight(LIMITS.weight[1] + 150, unit),
  ] as const;
  const weightNum = parseBounded(weight, weightLimits);
  const waistNum = parseBounded(waist, OPTIONAL_LIMITS.waist);
  const waistOk = waist === '' || waistNum !== null;
  const canSave = weightNum !== null && waistOk;

  const nudge = (delta: number) => {
    const base = parseBounded(weight, weightLimits) ?? 0;
    setWeight(String(Math.round((base + delta) * 10) / 10));
  };

  const save = () => {
    if (weightNum === null || !waistOk) return;
    const kg = fromDisplayWeight(weightNum, unit);
    onUpdate({
      bodyLog: upsertBodyEntry(log, { date: today, weightKg: kg, waistCm: waistNum }),
      // Calorie targets follow the latest weight
      weightKg: kg,
      ...(waistNum !== null ? { waistCm: waistNum } : {}),
    });
    setOpen(false);
  };

  const remove = (date: string) => {
    const next = removeBodyEntry(log, date);
    const last = next[next.length - 1];
    onUpdate({ bodyLog: next, ...(last ? { weightKg: last.weightKg } : {}) });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionTitle>Body measurements</SectionTitle>
        <button
          type="button"
          onClick={openForm}
          className="ml-auto flex min-h-11 items-center gap-1 text-sm font-semibold text-accent"
        >
          <Plus className="h-4 w-4" />
          Log weight
        </button>
        <button className="grid size-11 place-items-center" aria-label="Close" onClick={onClose}><X size={20} /></button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-line text-center">
        <div className="px-2">
          <p className="num-lg">
            {currentKg ? toDisplayWeight(currentKg, unit) : '-'}
          </p>
          <p className="caption mt-1">Weight ({unit})</p>
        </div>
        <div className="px-2">
          <p className="num-lg">
            {change === null ? '-' : `${change > 0 ? '+' : ''}${toDisplayWeight(Math.abs(change), unit) * (change < 0 ? -1 : 1)}`}
          </p>
          <p className="caption mt-1">Change</p>
        </div>
        <div className="px-2">
          <p className="num-lg">{bmiValue ?? '-'}</p>
          <p className="caption mt-1">BMI</p>
        </div>
      </div>

      {log.length > 0 ? (
        <>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-bg p-1" role="tablist">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={range === r.id}
                onClick={() => setRange(r.id)}
                className={`min-h-11 rounded-lg text-sm font-semibold ${
                  range === r.id ? 'bg-elevated text-ink' : 'text-muted'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {shown.length ? <WeightChart entries={shown} goalKg={goalKg} unit={unit} /> : (
            <p className="py-2 text-center text-sm text-muted">No entries in this period. Pick a longer range.</p>
          )}
        </>
      ) : (
        <p className="py-2 text-center text-sm text-muted">
          Your weight trend will appear here after you log a measurement.
        </p>
      )}

      {bmiValue !== null && (
        <p className="text-xs leading-snug text-muted">
          {settings.ageYears !== null && settings.ageYears < 18
            ? 'For teens, BMI needs to be interpreted by age and sex.'
            : `BMI is ${bmiLabel(bmiValue)}. It doesn’t distinguish muscle from fat.`}
          {goalKg !== null && currentKg
            ? ` ${Math.abs(Math.round(toDisplayWeight(currentKg - goalKg, unit) * 10) / 10)} ${unit} ${currentKg > goalKg ? 'to lose' : currentKg < goalKg ? 'to gain' : 'away'} to reach your goal.`
            : ''}
        </p>
      )}

      {log.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {[...log]
            .reverse()
            .slice(0, 5)
            .map((e) => (
              <li key={e.date} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="font-mono text-xs text-muted">{e.date}</span>
                <span className="font-mono font-bold">
                  {toDisplayWeight(e.weightKg, unit)} {unit}
                  {e.waistCm ? <span className="text-muted"> · {e.waistCm} cm</span> : null}
                </span>
                <button
                  type="button"
                  onClick={() => remove(e.date)}
                  aria-label={`Delete entry ${e.date}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
        </ul>
      )}

      {open && (
        <Portal>
          <div
            className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div
              className="anim-sheet w-full max-w-[480px] rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
              <h2 className="text-xl font-extrabold">Log today</h2>
              

              <p className="mt-4 text-sm font-bold">Weight ({unit})</p>
              <div className="mt-2 grid grid-cols-[3.5rem_1fr_3.5rem] gap-2">
                <button
                  type="button"
                  onClick={() => nudge(unit === 'lbs' ? -1 : -0.5)}
                  aria-label="Less"
                  className="flex min-h-14 items-center justify-center rounded-2xl border border-line bg-bg"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  aria-label="Weight"
                  className="min-h-14 w-full rounded-2xl border border-line bg-bg px-4 text-center font-mono text-xl font-black text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => nudge(unit === 'lbs' ? 1 : 0.5)}
                  aria-label="More"
                  className="flex min-h-14 items-center justify-center rounded-2xl border border-line bg-bg"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <label className="mt-4 block">
                <span className="text-sm font-bold">Waist (cm), optional</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={waist}
                  onChange={(e) => setWaist(e.target.value)}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base text-ink focus:border-accent focus:outline-none"
                />
              </label>
              {(!waistOk || (weight !== '' && weightNum === null)) && (
                <p className="mt-2 text-xs font-semibold text-danger">Check the numbers. They look out of range.</p>
              )}

              <div className="mt-5 space-y-2.5">
                <Button size="lg" full disabled={!canSave} onClick={save}>
                  Save
                </Button>
                <Button variant="ghost" full onClick={() => setOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </section>
  );
};
