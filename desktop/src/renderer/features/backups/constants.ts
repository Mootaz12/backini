import { BackupStatus, DaemonEvent } from '@backup-manager/shared';

export const BACKUPS_QUERY_KEY = [DaemonEvent.Backups];

export const STATUS_LABELS: Record<BackupStatus, string> = {
  [BackupStatus.Running]: 'Running…',
  [BackupStatus.Done]: 'Done',
  [BackupStatus.Failed]: 'Failed',
};
