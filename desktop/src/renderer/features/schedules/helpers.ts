import dayjs from 'dayjs';
import {
  cronToDaily,
  type DailySchedule,
  dailyToCron,
  RUN_FORMAT,
  WEEKDAYS,
} from '@backup-manager/shared';
import type { ScheduleResponse } from '@backup-manager/shared/api';
import { isTime } from '@/components';
import { EMPTY_SCHEDULE_FORM } from './constants';
import { ScheduleMode, type ScheduleFormValues } from './types';

export function toFormValues(schedule?: ScheduleResponse): ScheduleFormValues {
  if (!schedule) return EMPTY_SCHEDULE_FORM;
  const { cron } = schedule;
  const daily = cronToDaily(cron);
  return daily
    ? { ...daily, cron, mode: ScheduleMode.Daily }
    : { ...EMPTY_SCHEDULE_FORM, cron, mode: ScheduleMode.Cron };
}

/** Empty until the form can be a schedule. */
export function toCron({
  mode,
  time,
  exceptDays,
  cron,
}: ScheduleFormValues): string {
  if (mode === ScheduleMode.Cron) return cron.trim();
  const isComplete = isTime(time) && exceptDays.length < WEEKDAYS.length;
  return isComplete ? dailyToCron({ time, exceptDays }) : '';
}

/** The expression follows, so that it is never lost. */
export function withDaily(
  values: ScheduleFormValues,
  patch: Partial<DailySchedule>,
): ScheduleFormValues {
  const changed = { ...values, ...patch };
  return { ...changed, cron: toCron(changed) || values.cron };
}

/** The days and time start from the expression, if they can. */
export function withMode(
  values: ScheduleFormValues,
  mode: ScheduleMode,
): ScheduleFormValues {
  if (mode === ScheduleMode.Cron) return { ...values, mode };
  return { ...values, ...cronToDaily(values.cron.trim()), mode };
}

export const formatRun = (run: string | Date): string =>
  dayjs(run).format(RUN_FORMAT);
