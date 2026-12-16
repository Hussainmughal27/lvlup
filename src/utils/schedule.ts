import { UserSettings, WeekdayKey } from '../types/fitness';
import { PLAN } from './planHelpers';
import { defaultWeekdays } from './program';

const KEYS: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/**
 * Which weekdays count as training days (anything else is 'rest'), for the streak.
 * With a plan it is the plan's week. Without one it is the days picked in onboarding.
 */
export function weekTemplate(settings: Pick<UserSettings, 'program' | 'trainWeekdays' | 'trainingDays'>): Record<WeekdayKey, string> {
  if (settings.program) return PLAN.week_template;
  const days = settings.trainWeekdays ?? defaultWeekdays(settings.trainingDays);
  const out = {} as Record<WeekdayKey, string>;
  KEYS.forEach((k, i) => {
    out[k] = days.includes(i) ? 'train' : 'rest';
  });
  return out;
}
