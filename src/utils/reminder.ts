/** Builds a repeating weekly calendar event with alarms, as an .ics file text. */
export function buildReminderIcs(
  /** Weekdays to train on, 0 = Monday. */
  weekdays: number[],
  /** "HH:MM", 24 hour. */
  time: string,
  from: Date = new Date(),
  name = 'Atrova workout',
  minutes = 45
): string {
  const days = Array.from(new Set(weekdays)).filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  const [hh, mm] = time.split(':').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

  // First day (today or later) that is a training day
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), hh, mm, 0);
  for (let i = 0; i < 7 && !days.includes((start.getDay() + 6) % 7); i += 1) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + minutes * 60000);
  const byDay = days.map((d) => ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][d]).join(',');
  const stamp = `${from.getUTCFullYear()}${pad(from.getUTCMonth() + 1)}${pad(from.getUTCDate())}T${pad(
    from.getUTCHours()
  )}${pad(from.getUTCMinutes())}00Z`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Atrova//Workout reminders//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:atrova-workout-reminder@atrova',
    `DTSTAMP:${stamp}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
    `SUMMARY:${name}`,
    'DESCRIPTION:Time to train. Open Atrova and start today\'s workout.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Workout time',
    'TRIGGER:-PT10M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Workout time',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcs(ics: string, filename: string): void {
  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadReminderIcs(ics: string): void {
  downloadIcs(ics, 'atrova-workout-reminder.ics');
}

export const isValidTime = (v: unknown): v is string =>
  typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
