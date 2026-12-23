import { InvalidArgumentError } from 'commander';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import {
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  DAY_WITHOUT_CLOCK_CHANGE,
} from '@backup-manager/shared';
import { DATE_INPUT_FORMATS, TIME_INPUT_FORMATS } from '../constants';

dayjs.extend(customParseFormat);

/** Parses a date in local time. */
function toDate(value: string): dayjs.Dayjs {
  const date = dayjs(value, DATE_INPUT_FORMATS, true);
  if (!date.isValid()) {
    throw new InvalidArgumentError('Use a date like "2026-12-22 14:30".');
  }
  return date;
}

export function toTime(value: string): string {
  const time = dayjs(
    `${DAY_WITHOUT_CLOCK_CHANGE} ${value}`,
    TIME_INPUT_FORMATS,
    true,
  );
  if (!time.isValid()) {
    throw new InvalidArgumentError('Use a time like "03:00".');
  }
  return time.format('HH:mm');
}

export const toRangeStart = (value: string): string =>
  toDate(value).toISOString();

/** The whole day or minute is included, as precise as it was typed. */
export function toRangeEnd(value: string): string {
  const date = toDate(value);
  if (value.length === DATE_FORMAT.length)
    return date.endOf('day').toISOString();
  const hasSeconds = value.length === DATE_TIME_FORMAT.length;
  return date.endOf(hasSeconds ? 'second' : 'minute').toISOString();
}
