import { useState } from 'react';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import { UserSettings, WorkoutSession } from '../types/fitness';
import { computeSessionVolumeKg, countDoneSets, formatShortDate, formatVolume, getExerciseById, toDisplayWeight } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';
import { HistoryCalendar } from './HistoryCalendar';
import { Sheet } from './ui/Sheet';

interface Props {
  sessions: WorkoutSession[];
  settings: UserSettings;
  onClose: () => void;
  initial?: WorkoutSession;
}

export function WorkoutHistory({ sessions, settings, onClose, initial }: Props) {
  const [selected, select] = useState(initial);
  const unit = settings.weightUnit;
  return (
    <Sheet label="Workout history" onClose={onClose}>
      <div className="flex items-center">
        {selected && <button className="grid size-11 place-items-center" aria-label="Back to calendar" onClick={() => select(undefined)}><ArrowLeft /></button>}
        <h2 className="heading">Workout history</h2>
        <button aria-label="Close" className="ml-auto grid size-11 place-items-center" onClick={onClose}><X /></button>
      </div>
      <div hidden={!!selected}>
        <HistoryCalendar sessions={sessions} sickDays={settings.sickDays} onSelect={select} />
        <h3 className="mt-5 mb-2 font-bold">Recent workouts</h3>
        {!sessions.length && <p className="text-sm text-muted">Your finished workouts will appear here.</p>}
        {sessions.slice(0, 10).map(s => (
          <button key={s.id} onClick={() => select(s)} className="flex min-h-14 w-full items-center gap-2 border-t border-line text-left text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{sessionName(s)}</span>
              <span className="block text-xs text-muted">{formatShortDate(s.date)} · {countDoneSets(s).done} {countDoneSets(s).done === 1 ? 'set' : 'sets'} · {formatVolume(computeSessionVolumeKg(s), unit)}</span>
            </span><ChevronRight size={16} />
          </button>
        ))}
      </div>
      {selected && <>
        <h3 className="mt-3 text-lg font-bold">{sessionName(selected)}</h3>
        <p className="mb-4 text-sm text-muted">{selected.date}</p>
        {selected.exercises.map((ex, i) => {
          const exercise = getExerciseById(ex.exerciseId);
          const type = ex.loadType ?? exercise?.loadType;
          const sets = ex.sets.filter(s => s.done);
          return <section key={i} className="border-t border-line py-3 text-sm">
            <h4 className="mb-1 font-bold">{ex.name ?? exercise?.name ?? ex.exerciseId}</h4>
            {!sets.length && <p className="text-muted">No completed sets</p>}
            {sets.map((s, j) => (
              <div key={j} className="flex justify-between py-1">
                <span className="text-muted">Set {j + 1} {s.setType !== 'working' && s.setType}</span>
                <span>{s.weightKg > 0 && `${toDisplayWeight(s.weightKg, unit)} ${unit}${type === 'assist' ? ' assist' : ''} × `}
                  {s.reps} {type === 'time' ? 'sec' : s.reps === 1 ? 'rep' : 'reps'}</span>
              </div>
            ))}
          </section>;
        })}
      </>}
    </Sheet>
  );
}
