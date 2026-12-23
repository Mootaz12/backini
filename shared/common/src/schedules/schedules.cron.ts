import { Cron } from 'croner';
import dayjs from 'dayjs';
import { DAY_WITHOUT_CLOCK_CHANGE } from '../dates/date-formats.constants';
import { DAILY_CRON_PATTERN, WEEKDAYS } from './schedules.constants';
import type { DailySchedule } from './schedules.types';

/** In the computer's time zone; null if it is invalid or never runs. */
export function nextRun(cron: string, from?: Date): Date | null {
  // Croner also takes dates and nicknames.
  if (cron.trim().split(/\s+/).length !== 5) return null;
  try {
    return new Cron(cron, { mode: '5-part' }).nextRun(from);
  } catch {
    return null;
  }
}

export function dailyToCron({ time, exceptDays }: DailySchedule): string {
  const at = dayjs(`${DAY_WITHOUT_CLOCK_CHANGE} ${time}`);
  const days = WEEKDAYS.map(({ day }) => day).filter(
    (day) => !exceptDays.includes(day),
  );
  return `${at.minute()} ${at.hour()} * * ${exceptDays.length ? days.join(',') : '*'}`;
}

/** Undefined when it is more than a time and days of the week. */
export function cronToDaily(cron: string): DailySchedule | undefined {
  const [, minute, hour, days] = DAILY_CRON_PATTERN.exec(cron) ?? [];
  if (!days || !nextRun(cron)) return undefined;
  const included = days === '*' ? [0, 1, 2, 3, 4, 5, 6] : toDays(days);
  return {
    time: `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`,
    exceptDays: WEEKDAYS.map(({ day }) => day).filter(
      (day) => !included.includes(day),
    ),
  };
}

/** "0 3 * * 1-5" → "Every day at 03:00, except Sat, Sun". */
export function describeCron(cron: string): string {
  const daily = cronToDaily(cron);
  if (!daily) return `Cron: ${cron}`;
  const except = WEEKDAYS.filter(({ day }) => daily.exceptDays.includes(day));
  const labels = except.map(({ label }) => label).join(', ');
  return `Every day at ${daily.time}${labels && `, except ${labels}`}`;
}

/** "1-3,7" → [1, 2, 3, 0]. */
const toDays = (days: string): number[] =>
  days.split(',').flatMap((part) => {
    const [first, last = first] = part.split('-').map(Number);
    return Array.from(
      { length: last - first + 1 },
      (_, index) => (first + index) % 7,
    );
  });
