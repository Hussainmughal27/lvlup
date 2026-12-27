import React, { useMemo, useState } from 'react';
import { ChevronRight, Trophy, X } from 'lucide-react';
import { SectionTitle } from './ui/Card';
import { Sheet } from './ui/Sheet';
import { ExerciseThumbnail } from './ExerciseAnimation';
import { ExerciseDetailSheet } from './ExerciseDetailSheet';
import { Portal } from './ui/Portal';
import { Exercise, WeightUnit, WorkoutSession } from '../types/fitness';
import { computeRecords, recentRecords, RecordEntry } from '../utils/records';
import { formatShortDate, getExerciseById, toDisplayWeight } from '../utils/planHelpers';

const NEW_DAYS = 14;

const isNew = (date: string): boolean => {
  const d = new Date(`${date}T00:00:00`);
  return Date.now() - d.getTime() < NEW_DAYS * 86400000;
};

const Row: React.FC<{ r: RecordEntry; unit: WeightUnit; onSelect: (e: Exercise) => void }> = ({ r, unit, onSelect }) => {
  const exercise = getExerciseById(r.exerciseId);
  const weighted = r.loadType !== 'time' && r.weightKg > 0;
  return (
    <li>
      <button type="button" disabled={!exercise} onClick={() => exercise && onSelect(exercise)} className="flex min-h-16 w-full items-center gap-2 py-1 text-left">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
          <ExerciseThumbnail src={exercise?.media?.frames?.[0]} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{exercise?.name ?? r.exerciseId}</span>
          <span className="block text-xs text-muted">{formatShortDate(r.date)}{weighted && ` · ${r.reps} reps`}{isNew(r.date) && <strong className="text-accent"> · NEW</strong>}</span>
        </span>
        <span className="shrink-0 font-display text-3xl leading-none font-bold">
          {weighted ? toDisplayWeight(r.weightKg, unit) : r.reps}
          <small className="ml-1 text-sm">{weighted ? unit : r.loadType === 'time' ? 'sec' : 'reps'}</small>
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted" />
      </button>
    </li>
  );
};

/** Best set for every exercise, newest records first. */
export const PersonalRecordsCard: React.FC<{ sessions: WorkoutSession[]; unit: WeightUnit }> = ({
  sessions,
  unit,
}) => {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Exercise | null>(null);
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
        {records.slice(0, 3).map(r => <Row key={r.exerciseId} r={r} unit={unit} onSelect={setDetail} />)}
      </ul>
      {open && <Sheet label="All lifts" onClose={() => setOpen(false)}>
        <div className="flex items-center justify-between">
          <h2 className="heading">All lifts</h2>
          <button aria-label="Close" className="grid size-11 place-items-center" onClick={() => setOpen(false)}><X /></button>
        </div>
        <ul className="divide-y divide-line">
          {records.map(r => <Row key={r.exerciseId} r={r} unit={unit} onSelect={setDetail} />)}
        </ul>
      </Sheet>}
      {detail && <Portal><ExerciseDetailSheet exercise={detail} onClose={() => setDetail(null)} /></Portal>}
    </section>
  );
};
