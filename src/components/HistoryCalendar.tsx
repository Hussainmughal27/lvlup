import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { WorkoutSession } from '../types/fitness';
import { countDoneSets } from '../utils/planHelpers';
import { sessionName } from '../utils/sessionName';

const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Month view: days you trained are filled, sick days are blue. Tap a day to see its workouts. */
export const HistoryCalendar: React.FC<{ sessions: WorkoutSession[]; sickDays: string[]; onSelect?: (session: WorkoutSession) => void }> = ({
  onSelect,
  sessions,
  sickDays,
}) => {
  const now = new Date();
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const todayISO = iso(now.getFullYear(), now.getMonth(), now.getDate());

  const byDate = new Map<string, WorkoutSession[]>();
  for (const s of sessions) {
    if (s.status !== 'completed') continue;
    byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  }
  const sick = new Set(sickDays);
  const monthLabel = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const monthCount = Array.from(byDate.keys()).filter((d) => d.startsWith(iso(year, month, 1).slice(0, 7))).length;
  const chosen = selected ? byDate.get(selected) ?? [] : [];

  const Container = onSelect ? "section" : Card;
  return (
    <Container className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionTitle>{onSelect ? "Calendar" : "History"}</SectionTitle>
        <span className="font-mono text-xs font-bold text-muted">{monthCount} {monthCount === 1 ? 'day' : 'days'} trained</span>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setOffset((o) => o - 1);
            setSelected(null);
          }}
          aria-label="Previous month"
          className="flex h-11 w-11 items-center justify-center liquid-ctl"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="text-sm font-extrabold">{monthLabel}</p>
        <button
          type="button"
          disabled={offset >= 0}
          onClick={() => {
            setOffset((o) => o + 1);
            setSelected(null);
          }}
          aria-label="Next month"
          className="flex h-11 w-11 items-center justify-center liquid-ctl disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-x-0.5 text-center">
        {LETTERS.map((l, i) => (
          <span key={i} className="text-xs font-bold text-muted">
            {l}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const d = i + 1;
          const key = iso(year, month, d);
          const trained = byDate.has(key);
          const isSick = sick.has(key);
          const isToday = key === todayISO;
          const isSel = key === selected;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(isSel ? null : key)}
              aria-pressed={isSel}
              aria-label={`${key}${trained ? ', trained' : isSick ? ', sick day' : ''}`}
              className={`mx-auto flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold ${
                trained
                  ? 'bg-signal text-signal-ink'
                  : isSick
                    ? 'bg-[#2b7bbf] text-white'
                    : 'text-ink'
              } ${isToday && !trained ? 'ring-1 ring-inset ring-accent' : ''} ${isSel ? 'outline-2 -outline-offset-2 outline-ink' : ''}`}
            >
              {d}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="border-t border-line pt-2">
          <p className="text-xs font-bold text-muted">{selected}</p>
          {chosen.length === 0 ? (
            <p className="mt-1 text-sm text-muted">{sick.has(selected) ? 'Sick day. Your streak was safe.' : 'No workout.'}</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {chosen.map((s) => (
                <li key={s.id}>
                  <button disabled={!onSelect} onClick={() => onSelect?.(s)} className="flex min-h-11 w-full items-center justify-between gap-3 text-sm">
                    <span className="truncate font-extrabold">{sessionName(s)}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{countDoneSets(s).done} {countDoneSets(s).done === 1 ? 'set' : 'sets'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Container>
  );
};
