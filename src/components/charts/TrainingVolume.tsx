import { useEffect, useMemo, useRef, useState } from 'react';
import { WeightUnit, WorkoutSession } from '../../types/fitness';
import { RangeId, isoOf } from '../../utils/analytics';
import { computeSessionVolumeKg, countDoneSets, formatVolume } from '../../utils/planHelpers';
import { sessionName } from '../../utils/sessionName';
import { ChevronRight } from 'lucide-react';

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
    return { label, start: range === 'all' ? `${year + i}-01-01` : isoOf(date), kg: 0, sets: 0, workouts: 0, items: [] as WorkoutSession[] };
  });
  for (const s of sessions) {
    let i = groups.length - 1;
    while (i > 0 && groups[i].start > s.date) i--;
    const group = groups[i];
    group.kg += computeSessionVolumeKg(s);
    group.sets += countDoneSets(s).done;
    group.workouts++;
    group.items.push(s);
  }
  return groups;
}

export function TrainingVolume({ sessions, range, unit, onOpen }: {
  sessions: WorkoutSession[]; range: RangeId; unit: WeightUnit; onOpen: (session: WorkoutSession) => void;
}) {
  const [metric, setMetric] = useState<'kg' | 'sets'>('kg');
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
  const peak = Math.max(1, ...groups.map(g => g[metric]));
  const active = index ?? groups.reduce((last, g, i) => g[metric] > 0 ? i : last, -1);
  const format = (kg: number) => Number.parseFloat(formatVolume(kg, unit)).toLocaleString();
  const peakIndex = groups.findIndex(group => group[metric] === peak);
  const peakValue = metric === 'kg' ? Number.parseFloat(formatVolume(peak, unit)) : peak;
  const peakLabel = peakValue.toLocaleString('en', peakValue >= 10000
    ? { notation: 'compact', maximumSignificantDigits: 2 }
    : { maximumFractionDigits: peakValue >= 1000 ? 0 : 1 });
  const showYear = range === 'all' || range === 'year' || groups[0].start.slice(0, 4) !== String(today.getFullYear());
  const date = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: showYear ? 'numeric' : undefined,
  });
  const from = groups[index ?? 0].start;
  const end = new Date(today);
  if (index !== null && groups[index + 1]) {
    end.setTime(new Date(groups[index + 1].start + 'T12:00:00').getTime());
    end.setDate(end.getDate() - 1);
  }
  return (
    <section className="border-b border-line pb-3" aria-label="Training chart">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-semibold text-muted">
        <h2 className="uppercase tracking-wide">{metric === 'kg' ? 'Volume lifted' : 'Sets completed'}</h2>
        {date(from)}{isoOf(end) !== from && ` – ${date(isoOf(end))}`}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 py-2">
        <span className="min-w-0" aria-live="polite">
          <span className="font-display text-[44px] leading-none font-bold">{metric === 'kg' ? format(current.kg) : current.sets} <small className="text-xl">{metric === 'kg' ? unit : current.sets === 1 ? 'set' : 'sets'}</small></span>
          <span className="block text-sm text-muted">{current.workouts} workout{current.workouts !== 1 && 's'}</span>
        </span>
        <span className="flex shrink-0 rounded-lg bg-surface p-0.5" role="group" aria-label="Chart shows">
          {(['kg', 'sets'] as const).map(m => (
            <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}
              className="min-h-11 rounded-md px-3 text-sm font-semibold text-muted aria-pressed:bg-bg aria-pressed:text-ink">
              {m === 'kg' ? 'Volume' : 'Sets'}
            </button>
          ))}
        </span>
      </div>
      <div ref={chart} className="flex overflow-x-auto">
        {groups.map((g, i) => (
          <button key={g.start} type="button" aria-pressed={index === i}
            aria-label={`From ${date(g.start)}, ${metric === 'kg' ? `${format(g.kg)} ${unit} lifted` : `${g.sets} ${g.sets === 1 ? 'set' : 'sets'}`}, ${g.workouts} ${g.workouts === 1 ? 'workout' : 'workouts'}`}
            onClick={() => select(index === i ? null : i)}
            className={`flex-1 rounded-t-lg text-xs font-medium text-muted aria-pressed:bg-surface ${range === 'year' ? 'min-w-16' : 'min-w-11'}`}>
            <span className="relative flex h-28 items-end justify-center border-b border-line">
              <span aria-hidden className="absolute inset-x-0 top-5 border-t border-line/70" />
              <span aria-hidden className="absolute inset-x-0 top-[66px] border-t border-line/70" />
              {i === peakIndex && (
                <span aria-hidden className="absolute inset-x-0 top-0 truncate text-xs font-semibold text-ink">
                  {peakLabel}
                </span>
              )}
              {g[metric] > 0 && <span className={`chart-bar relative w-5 rounded-t-sm ${active === i ? 'text-signal' : 'text-muted/60'}`}
                style={{ height: `${Math.max(2, g[metric] / peak * 91)}px` }} />}
            </span>
            <span className={`block whitespace-nowrap py-2 ${active === i ? 'text-accent' : ''}`}>{g.label}</span>
          </button>
        ))}
      </div>
      {index !== null && <button type="button" className="min-h-11 text-sm font-semibold text-accent" onClick={() => select(null)}>Show range totals</button>}
      {index !== null && groups[index].items.map(item => (
        <button key={item.id} type="button" onClick={() => onOpen(item)} className="flex min-h-14 w-full items-center gap-2 border-t border-line text-left text-sm">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{sessionName(item)}</span>
            <span className="block text-xs text-muted">{date(item.date)} · {countDoneSets(item).done} {countDoneSets(item).done === 1 ? 'set' : 'sets'} · {formatVolume(computeSessionVolumeKg(item), unit)}</span>
          </span>
          <ChevronRight size={16} className="text-muted" />
        </button>
      ))}
      {metric === 'kg' && !total.kg && <p className="mt-2 text-sm text-muted">No weight logged in this range.</p>}
    </section>
  );
}
