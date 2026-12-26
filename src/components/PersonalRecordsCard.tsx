import React, { useMemo, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { SectionTitle } from './ui/Card';
import { Sheet } from './ui/Sheet';
import { WeightUnit, WorkoutSession } from '../types/fitness';
import { computeRecords, recentRecords, RecordEntry } from '../utils/records';
import { formatShortDate, getExerciseById, toDisplayWeight } from '../utils/planHelpers';

const NEW_DAYS = 14;

const describe = (r: RecordEntry, unit: WeightUnit): string => {
  if (r.loadType === 'time') return `${r.reps}s`;
  if (r.weightKg > 0) return `${toDisplayWeight(r.weightKg, unit)} ${unit} × ${r.reps}`;
  return `${r.reps} reps`;
};

const isNew = (date: string): boolean => {
  const d = new Date(`${date}T00:00:00`);
  return Date.now() - d.getTime() < NEW_DAYS * 86400000;
};

const Row: React.FC<{ r: RecordEntry; unit: WeightUnit }> = ({ r, unit }) => (
  <li className="flex items-center justify-between gap-3 py-2.5">
    <span className="min-w-0">
      <span className="flex items-center gap-2">
        <span className="truncate text-sm font-extrabold">{getExerciseById(r.exerciseId)?.name ?? r.exerciseId}</span>
        {isNew(r.date) && (
          <span className="shrink-0 text-xs font-bold tracking-wider text-accent">NEW</span>
        )}
      </span>
      <span className="block text-xs text-muted">{formatShortDate(r.date)}</span>
    </span>
    <span className="shrink-0 font-mono text-sm font-black text-accent">{describe(r, unit)}</span>
  </li>
);

/** Best set for every exercise, newest records first. */
export const PersonalRecordsCard: React.FC<{ sessions: WorkoutSession[]; unit: WeightUnit }> = ({
  sessions,
  unit,
}) => {
  const [open, setOpen] = useState(false);
  const records = useMemo(() => recentRecords(computeRecords(sessions)), [sessions]);

  return (
    <section>
      <div className="flex min-h-11 items-center justify-between">
        <SectionTitle>Personal records</SectionTitle>
        {!!records.length && <button onClick={() => setOpen(true)} className="min-h-11 text-sm font-semibold text-accent">All lifts</button>}
      </div>
      {!records.length && <p className="flex items-center gap-3 py-2 text-sm text-muted">
        <Trophy size={18} className="shrink-0 text-accent" />Your best sets will appear here.
      </p>}
      <ul className="divide-y divide-line">
        {records.slice(0, 3).map(r => <Row key={r.exerciseId} r={r} unit={unit} />)}
      </ul>
      {open && <Sheet label="All lifts" onClose={() => setOpen(false)}>
        <div className="flex items-center justify-between">
          <h2 className="heading">All lifts</h2>
          <button aria-label="Close" className="grid size-11 place-items-center" onClick={() => setOpen(false)}><X /></button>
        </div>
        <ul className="divide-y divide-line">
          {records.map(r => <Row key={r.exerciseId} r={r} unit={unit} />)}
        </ul>
      </Sheet>}
    </section>
  );
};
