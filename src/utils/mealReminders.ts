import { MealReminder } from '../types/fitness';
import { isValidTime } from './reminder';

export const MAX_MEAL_REMINDERS = 8;

export const DEFAULT_MEAL_REMINDERS: MealReminder[] = [
  { id: 'breakfast', label: 'Breakfast', time: '08:00', on: true },
  { id: 'lunch', label: 'Lunch', time: '13:00', on: true },
  { id: 'snack', label: 'Snack', time: '17:00', on: true },
  { id: 'dinner', label: 'Dinner', time: '20:00', on: true },
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Text in a calendar file: commas, semicolons, backslashes and line breaks need escaping. */
function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Calendar lines should not pass 75 characters. Longer lines continue on the next line after a space. */
function fold(line: string): string {
  if (line.length <= 74) return line;
  const parts = [line.slice(0, 74)];
  for (let i = 74; i < line.length; i += 73) parts.push(` ${line.slice(i, i + 73)}`);
  return parts.join('\r\n');
}

const stamp = (d: Date, utc: boolean) =>
  utc
    ? `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
    : `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

/** What to aim for at each meal if the day is shared evenly, rounded to numbers that are easy to read. */
export function perMealTarget(
  targets: { kcal: number; proteinG: number } | null,
  meals: number
): { kcal: number; proteinG: number } | null {
  if (!targets || meals <= 0) return null;
  return {
    kcal: Math.round(targets.kcal / meals / 10) * 10,
    proteinG: Math.round(targets.proteinG / meals / 5) * 5,
  };
}

/** A calendar file with one daily event per turned-on reminder, each with an alarm at its time. */
export function buildMealRemindersIcs(
  reminders: MealReminder[],
  targets: { kcal: number; proteinG: number } | null,
  from: Date = new Date()
): string {
  const active = reminders.filter((r) => r.on && isValidTime(r.time));
  const share = perMealTarget(targets, active.length);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atrova//Meal reminders//EN', 'CALSCALE:GREGORIAN'];
  for (const r of active) {
    const [hh, mm] = r.time.split(':').map(Number);
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), hh, mm, 0);
    const end = new Date(start.getTime() + 15 * 60000);
    const note = share
      ? `Eat and log it in Atrova. Aim for about ${share.kcal} kcal and ${share.proteinG} g protein.`
      : 'Eat and log it in Atrova.';
    lines.push(
      'BEGIN:VEVENT',
      `UID:atrova-meal-${r.id}@atrova`,
      `DTSTAMP:${stamp(from, true)}`,
      `DTSTART:${stamp(start, false)}`,
      `DTEND:${stamp(end, false)}`,
      'RRULE:FREQ=DAILY',
      fold(`SUMMARY:${escapeText(r.label)}`),
      fold(`DESCRIPTION:${escapeText(note)}`),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      fold(`DESCRIPTION:${escapeText(r.label)}`),
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}
