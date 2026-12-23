import { HealthCheckStatus } from '@backup-manager/shared';
import type { FieldOption } from '@/components';
import type { HealthChecksFilter } from './types';

/** Keeps the year to 4 digits. */
export const MAX_DATE_INPUT = '9999-12-31T23:59';

export const ALL_HEALTH_CHECKS: HealthChecksFilter = {
  from: '',
  to: '',
  status: '',
};

export const STATUS_OPTIONS: FieldOption<HealthChecksFilter['status']>[] = [
  { value: '', label: 'All' },
  { value: HealthCheckStatus.Up, label: 'Up' },
  { value: HealthCheckStatus.Down, label: 'Down' },
];
