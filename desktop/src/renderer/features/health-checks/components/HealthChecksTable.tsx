import dayjs from 'dayjs';
import { DATE_TIME_FORMAT } from '@backini/shared';
import { DataTable } from '@/components';
import type { HealthChecksTableProps } from '../types';

export function HealthChecksTable({ checks }: HealthChecksTableProps) {
  return (
    <DataTable
      label="Health checks"
      isLastText
      columns={['Checked at', 'Status', 'Time taken', 'Reason']}
      rows={checks.map((check) => ({
        id: check.id,
        cells: [
          dayjs(check.createdAt).format(DATE_TIME_FORMAT),
          <span className="health-checks-status" data-up={check.isUp}>
            {check.isUp ? 'Up' : 'Down'}
          </span>,
          check.durationMs !== null && `${check.durationMs} ms`,
          check.error,
        ],
      }))}
    />
  );
}
