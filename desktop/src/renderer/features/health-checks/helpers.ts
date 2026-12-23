import dayjs from 'dayjs';
import type { HealthChecksQuery } from '@backup-manager/shared/api';
import type { HealthChecksFilter } from './types';

const toDate = (local: string): dayjs.Dayjs | undefined => {
  const date = dayjs(local);
  return local && date.isValid() ? date : undefined;
};

export const toQuery = (
  filter: HealthChecksFilter,
  page: number,
): HealthChecksQuery => ({
  from: toDate(filter.from)?.toISOString(),
  // The input has no seconds: the whole minute is included.
  to: toDate(filter.to)?.endOf('minute').toISOString(),
  status: filter.status || undefined,
  page,
});
