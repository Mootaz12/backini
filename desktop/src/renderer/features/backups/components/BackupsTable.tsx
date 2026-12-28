import dayjs from 'dayjs';
import {
  DATE_TIME_FORMAT,
  FORMAT_LABELS,
  formatDuration,
  formatSize,
  RESTORE_TEST_LABELS,
  RestoreTestStatus,
} from '@backini/shared';
import { DataTable } from '@/components';
import { BACKUPS_PAGE_SIZE, STATUS_LABELS } from '../constants';
import type { BackupsTableProps } from '../types';

export function BackupsTable({ backups, databases }: BackupsTableProps) {
  return (
    <DataTable
      label="Backups"
      pageSize={BACKUPS_PAGE_SIZE}
      isLastText
      columns={[
        ...(databases ? ['Database'] : []),
        'Started at',
        'Format',
        'Status',
        'Restore test',
        'Size',
        'Time taken',
        'File or reason',
      ]}
      rows={backups.map((backup) => ({
        id: backup.id,
        cells: [
          ...(databases
            ? [databases.find(({ id }) => id === backup.databaseId)?.name]
            : []),
          dayjs(backup.createdAt).format(DATE_TIME_FORMAT),
          FORMAT_LABELS[backup.format],
          <span className="backup-status" data-status={backup.status}>
            {STATUS_LABELS[backup.status]}
          </span>,
          backup.restoreTest && (
            <span className="backup-status" data-status={backup.restoreTest}>
              {RESTORE_TEST_LABELS[backup.restoreTest]}
            </span>
          ),
          backup.sizeBytes !== null && formatSize(backup.sizeBytes),
          backup.durationMs !== null && formatDuration(backup.durationMs),
          <>
            {backup.location ?? backup.error}
            {backup.restoreTestNote && (
              <p className="backup-note">
                {backup.restoreTest === RestoreTestStatus.Passed
                  ? `Restored in ${backup.restoreTestNote}`
                  : backup.restoreTestNote}
              </p>
            )}
          </>,
        ],
      }))}
    />
  );
}
