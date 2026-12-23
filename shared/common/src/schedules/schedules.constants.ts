import dayjs from 'dayjs';
import type { Weekday } from './schedules.types';

/** From Monday; Sunday is 0, as in cron. */
export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 0].map((day) => {
  const label = dayjs().day(day).format('ddd');
  return { day, name: label.toLowerCase(), label };
});

export const CRON_MAX_LENGTH = 100;

/** Minute, hour, then days of the week: "0 3 * * 1-5". */
export const DAILY_CRON_PATTERN =
  /^(\d{1,2})\s+(\d{1,2})\s+\*\s+\*\s+(\*|[0-7](?:-[0-7])?(?:,[0-7](?:-[0-7])?)*)$/;
