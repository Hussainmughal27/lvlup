import React, { useMemo, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { Portal } from './ui/Portal';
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
          <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-[9px] font-black text-accent-ink">NEW</span>
        )}
      </span>
      <span className="block text-[11px] text-muted">{formatShortDate(r.date)}</span>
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
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionTitle>Personal records</SectionTitle>
        <span className="font-mono text-xs font-bold text-muted">{records.length} lifts</span>
      </div>
      {records.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl bg-bg p-4 text-sm text-muted">
          <Trophy className="h-5 w-5 shrink-0 text-accent" />
          Finish a workout and your best sets show up here.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {records.slice(0, 5).map((r) => (
              <Row key={r.exerciseId} r={r} unit={unit} />
            ))}
          </ul>
          {records.length > 5 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="btn-glass min-h-11 w-full rounded-2xl text-sm font-bold"
            >
              See all {records.length} records
            </button>
          )}
        </>
      )}

      {open && (
        <Portal>
          <div
            className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div
              className="anim-sheet flex max-h-[85dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-line" />
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xl font-extrabold">All records</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-bg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="divide-y divide-line overflow-y-auto">
                {records.map((r) => (
                  <Row key={r.exerciseId} r={r} unit={unit} />
                ))}
              </ul>
            </div>
          </div>
        </Portal>
      )}
    </Card>
  );
};
