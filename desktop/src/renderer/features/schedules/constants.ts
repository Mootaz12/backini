import { DaemonEvent } from '@backup-manager/shared';
import type { FieldOption } from '@/components';
import { ScheduleMode, type ScheduleFormValues } from './types';

export const SCHEDULES_QUERY_KEY = [DaemonEvent.Schedules];

export const MODE_OPTIONS: FieldOption<ScheduleMode>[] = [
  { value: ScheduleMode.Daily, label: 'Every day' },
  {
    value: ScheduleMode.Cron,
    label: 'Cron expression',
    hint: 'Minute, hour, day of the month, month, day of the week.',
  },
];

export const EMPTY_SCHEDULE_FORM: ScheduleFormValues = {
  mode: ScheduleMode.Daily,
  time: '03:00',
  exceptDays: [],
  cron: '0 3 * * *',
};
