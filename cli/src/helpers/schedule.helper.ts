import { type Command, InvalidArgumentError } from 'commander';
import { dailyToCron, WEEKDAYS } from '@backup-manager/shared';
import type { ScheduleOptions } from '../types';

/** "sat,sun" → [6, 0]. */
export const toDays = (value: string): number[] =>
  value.split(',').map((name) => {
    const weekday = WEEKDAYS.find(
      (other) => other.name === name.trim().toLowerCase(),
    );
    if (!weekday) {
      const names = WEEKDAYS.map((other) => other.name).join(',');
      throw new InvalidArgumentError(`Use days among ${names}.`);
    }
    return weekday.day;
  });

/** Undefined when the options don't set a time. */
export function toCron(
  { at, except = [], cron }: ScheduleOptions,
  command: Command,
): string | undefined {
  if (!at) {
    if (except.length) command.error('error: --except needs --at');
    return cron;
  }
  if (new Set(except).size === WEEKDAYS.length) {
    command.error('error: --except leaves no day');
  }
  return dailyToCron({ time: at, exceptDays: except });
}
