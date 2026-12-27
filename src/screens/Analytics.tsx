import { TrainingVolume } from '../components/charts/TrainingVolume';
import React, { useMemo, useState } from 'react';
import { navigate } from '../router';
import { PersonalRecordsCard } from '../components/PersonalRecordsCard';
import { RadarChart } from '../components/charts/RadarChart';
import { BodyCard } from '../components/BodyCard';
import { CalendarDays, ChevronRight, Radar, Ruler, X } from 'lucide-react';
import { RANGES, RangeId, inRange, muscleShare } from '../utils/analytics';
import { UserSettings, WorkoutSession } from '../types/fitness';
import { WorkoutHistory } from '../components/WorkoutHistory';
import { Sheet } from '../components/ui/Sheet';

interface AnalyticsProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  onUpdateProfile: React.ComponentProps<typeof BodyCard>['onUpdate'];
}

const sections = [
  ['Workout history', CalendarDays],
  ['Training balance', Radar],
  ['Body measurements', Ruler],
] as const;

export const Analytics: React.FC<AnalyticsProps> = ({ settings, sessions, onUpdateProfile }) => {
  const [sheet, show] = useState<typeof sections[number][0]>();
  const [picked, pick] = useState<WorkoutSession>();
  const close = () => { show(undefined); pick(undefined); };
  const { weightUnit } = settings;
  const done = useMemo(() => sessions.filter((s) => s.status === 'completed'), [sessions]);
  const [range, setRange] = useState<RangeId>('week');
  const scoped = useMemo(() => inRange(done, range), [done, range]);
  const share = useMemo(() => muscleShare(scoped), [scoped]);

  return (
    <div className="tab-page px-4">
      <header className="flex min-h-16 items-center justify-between">
        <h1 className="title">Analytics</h1>
        <button aria-label="Open workout calendar" className="grid size-11 place-items-center" onClick={() => show('Workout history')}>
          <CalendarDays size={21} />
        </button>
      </header>
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-surface p-1" role="tablist" aria-label="Range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className={`min-h-11 rounded-lg text-sm font-semibold ${
              range === r.id ? 'bg-ink text-bg' : 'text-muted'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {scoped.length === 0 ? (
        <section className="border-y border-line py-5">
          <h2 className="heading">{done.length ? 'No workouts in this range' : 'No completed workouts yet'}</h2>
          <p className="mt-2 text-sm text-muted">
            {done.length ? 'Choose All-time to see your full history.' : 'Finish a workout to see your sets, volume and muscle distribution here.'}
          </p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded-xl bg-signal px-4 text-sm font-bold text-black"
            onClick={() => done.length ? setRange('all') : navigate('/train')}
          >
            {done.length ? 'Show all time' : 'Go to Workout'}
          </button>
        </section>
      ) : (
        <TrainingVolume key={range} sessions={scoped} range={range} unit={weightUnit}
          onOpen={s => { pick(s); show('Workout history'); }} />
      )}

      <PersonalRecordsCard sessions={done} unit={weightUnit} />
      <div className="mt-3 border-b border-line">
        {sections.map(([label, Icon]) => (
          <button key={label} onClick={() => show(label)} className="flex min-h-14 w-full items-center gap-3 border-t border-line text-sm font-semibold">
            <Icon size={18} />{label}<ChevronRight size={16} className="ml-auto text-muted" />
          </button>
        ))}
      </div>
      {sheet === 'Workout history' && <WorkoutHistory initial={picked} sessions={done} settings={settings} onClose={close} />}
      {sheet === 'Body measurements' && <Sheet label={sheet} onClose={close}>
        <BodyCard onClose={close} settings={settings} onUpdate={onUpdateProfile} />
      </Sheet>}
      {sheet === 'Training balance' && <Sheet label={sheet} onClose={close}>
        <div className="flex items-center justify-between">
          <h2 className="heading">{sheet}</h2>
          <button aria-label="Close" className="grid size-11 place-items-center" onClick={close}><X /></button>
        </div>
        <p className="mb-3 text-sm text-muted">{RANGES.find(r => r.id === range)?.label} · Share of completed sets</p>
        {share.some(m => m.sets) ? <>
          <RadarChart data={share} />
          <ul className="mt-2">
            {[...share].sort((x, y) => y.sets - x.sets).map(m => (
              <li key={m.id} className="border-t border-line py-2.5">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-semibold">{m.label}</span>
                  <span className="text-muted tabular-nums">{m.pct}% · {m.sets} {m.sets === 1 ? 'set' : 'sets'}</span>
                </div>
                <div className="progress-track" aria-hidden="true"><span style={{ transform: `scaleX(${m.pct / 100})` }} /></div>
              </li>
            ))}
          </ul>
        </> : <p className="text-sm">No sets with muscle data in this range.</p>}
      </Sheet>}
    </div>
  );
};
