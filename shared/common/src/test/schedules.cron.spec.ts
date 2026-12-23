import { describe, expect, it } from '@jest/globals';
import { SaveScheduleRequestSchema } from '../api';
import { cronToDaily, dailyToCron, describeCron, nextRun } from '../index';

describe('schedules', () => {
  it.each([
    ['0 3 * * *', '03:00', []],
    ['5 14 * * 1,2,3,4,5', '14:05', [6, 0]],
  ])('reads and writes %s', (cron, time, exceptDays) => {
    expect(cronToDaily(cron)).toEqual({ time, exceptDays });
    expect(dailyToCron({ time, exceptDays })).toBe(cron);
  });

  it('knows ranges, and 7 as Sunday', () => {
    expect(cronToDaily('0 3 * * 1-3,7')?.exceptDays).toEqual([4, 5, 6]);
    expect(cronToDaily('0 3 * * 5-7')?.exceptDays).toEqual([1, 2, 3, 4]);
  });

  it.each(['*/15 * * * *', '0 3 1 * *', '0 99 * * *', '0 3 * * 5-1'])(
    'does not take %s for a daily one',
    (cron) => expect(cronToDaily(cron)).toBeUndefined(),
  );

  it('describes a schedule', () => {
    expect(describeCron('0 3 * * *')).toBe('Every day at 03:00');
    expect(describeCron('0 3 * * 1-5')).toBe(
      'Every day at 03:00, except Sat, Sun',
    );
    expect(describeCron('0 3 1 * *')).toBe('Cron: 0 3 1 * *');
  });

  it('gives the next run in local time', () => {
    const friday = new Date(2026, 11, 25, 12);
    expect(nextRun('0 3 * * 1-5', friday)).toEqual(new Date(2026, 11, 28, 3));
  });

  it.each([
    '',
    'hello',
    '60 3 * * *',
    '0 0 3 * * *',
    '0 0 31 2 *',
    '2030-01-01T03:00:00',
    '@daily',
  ])('refuses "%s"', (cron) =>
    expect(SaveScheduleRequestSchema.safeParse({ cron }).success).toBe(false),
  );
});
