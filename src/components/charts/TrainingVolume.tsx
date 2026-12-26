import { useEffect, useMemo, useRef, useState } from 'react';
import { WeightUnit, WorkoutSession } from '../../types/fitness';
import { RangeId, isoOf } from '../../utils/analytics';
import { computeSessionVolumeKg, countDoneSets, formatVolume } from '../../utils/planHelpers';

function buckets(sessions: WorkoutSession[], range: RangeId, today: Date) {
  const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
  const start = new Date(today);
  start.setDate(start.getDate() - days + 1);
  const first = range === 'all' ? sessions.reduce((min, s) => s.date < min ? s.date : min, isoOf(today)) : isoOf(start);
  const year = Math.min(today.getFullYear(), Number(first.slice(0, 4)));
  const count = range === 'week' ? 7 : range === 'month' ? 6 : range === 'year' ? 12 : today.getFullYear() - year + 1;
  const groups = Array.from({ length: count }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + Math.floor(i * days / count));
    const label = range === 'all' ? String(year + i) : date.toLocaleDateString('en-GB',
      range === 'week' ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
    return { label, start: range === 'all' ? `${year + i}-01-01` : isoOf(date), kg: 0, sets: 0, workouts: 0 };
  });
  for (const s of sessions) {
    let i = groups.length - 1;
    while (i > 0 && groups[i].start > s.date) i--;
    const group = groups[i];
    group.kg += computeSessionVolumeKg(s);
    group.sets += countDoneSets(s).done;
    group.workouts++;
  }
  return groups;
}

export function TrainingVolume({ sessions, range, unit }: {
  sessions: WorkoutSession[]; range: RangeId; unit: WeightUnit;
}) {
  const [today] = useState(() => new Date());
  const groups = useMemo(() => buckets(sessions, range, today), [sessions, range, today]);
  const chart = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (chart.current) chart.current.scrollLeft = chart.current.scrollWidth;
  }, [range]);
  const [index, select] = useState<number | null>(null);
  const total = groups.reduce((sum, g) => ({
    kg: sum.kg + g.kg, sets: sum.sets + g.sets, workouts: sum.workouts + g.workouts,
  }), { kg: 0, sets: 0, workouts: 0 });
  const current = index === null ? total : groups[index];
  const peak = Math.max(1, ...groups.map(g => g.kg));
  const active = index ?? groups.reduce((last, g, i) => g.workouts ? i : last, -1);
  const format = (kg: number) => Number.parseFloat(formatVolume(kg, unit)).toLocaleString();
  const date = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: range === 'all' ? 'numeric' : undefined });
  const from = groups[index ?? 0].start;
  const end = new Date(today);
  if (index !== null && groups[index + 1]) {
    end.setTime(new Date(groups[index + 1].start + 'T12:00:00').getTime());
    end.setDate(end.getDate() - 1);
  }
  return (
    <section className="border-b border-line pb-3" aria-label="Volume lifted">
      <div className="flex items-center justify-between text-xs font-semibold text-muted">
        <h2 className="uppercase tracking-wide">Volume lifted</h2>
        {date(from)}{isoOf(end) !== from && ` – ${date(isoOf(end))}`}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 py-2" aria-live="polite">
        <span className="font-display text-5xl leading-none font-bold">{format(current.kg)} <small className="text-xl">{unit}</small></span>
        <span className="text-sm text-muted">{current.workouts} workout{current.workouts !== 1 && 's'} · {current.sets} set{current.sets !== 1 && 's'}</span>
      </div>
      <div ref={chart} className="flex overflow-x-auto">
        {groups.map((g, i) => (
          <button key={g.start} type="button" aria-pressed={index === i}
            aria-label={`From ${date(g.start)}, ${format(g.kg)} ${unit} lifted, ${g.workouts} workouts`}
            onClick={() => select(index === i ? null : i)}
            className="min-w-11 flex-1 text-xs font-medium text-muted">
            <span className="flex h-28 items-end justify-center border-b border-line">
              {g.kg > 0 && <span className={`w-5 rounded-t-sm ${active === i ? 'bg-signal' : 'bg-muted/60'}`}
                style={{ height: `${Math.max(2, g.kg / peak * 100)}%` }} />}
            </span>
            <span className={`block pt-2 ${active === i ? 'text-accent' : ''}`}>{g.label}</span>
          </button>
        ))}
      </div>
      {index !== null && <button type="button" className="min-h-11 text-sm font-semibold text-accent" onClick={() => select(null)}>Show range totals</button>}
      {!total.kg && <p className="mt-2 text-sm text-muted">No weight logged in this range.</p>}
    </section>
  );
}
