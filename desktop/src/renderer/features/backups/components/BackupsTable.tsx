import dayjs from 'dayjs';
import {
  DATE_TIME_FORMAT,
  FORMAT_LABELS,
  formatDuration,
  formatSize,
} from '@backup-manager/shared';
import { DataTable } from '@/components';
import { STATUS_LABELS } from '../constants';
import type { BackupsTableProps } from '../types';

export function BackupsTable({ backups }: BackupsTableProps) {
  return (
    <DataTable
      label="Backups"
      columns={[
        'Started at',
        'Format',
        'Status',
        'Size',
        'Time taken',
        'File or reason',
      ]}
      rows={backups.map((backup) => ({
        id: backup.id,
        cells: [
          dayjs(backup.createdAt).format(DATE_TIME_FORMAT),
          FORMAT_LABELS[backup.format],
          <span className="backup-status" data-status={backup.status}>
            {STATUS_LABELS[backup.status]}
          </span>,
          backup.sizeBytes !== null && formatSize(backup.sizeBytes),
          backup.durationMs !== null && formatDuration(backup.durationMs),
          backup.location ?? backup.error,
        ],
      }))}
    />
  );
}
