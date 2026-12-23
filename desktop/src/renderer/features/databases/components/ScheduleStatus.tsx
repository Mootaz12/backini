import { formatRun } from '@/features/schedules/helpers';
import type { ScheduleStatusProps } from '../types';

export function ScheduleStatus({
  schedule: { nextRunAt },
}: ScheduleStatusProps) {
  return (
    <p className="database-row-details">
      {nextRunAt
        ? `Next backup: ${formatRun(nextRunAt)}`
        : 'Scheduled backups paused'}
    </p>
  );
}
