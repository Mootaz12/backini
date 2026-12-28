import { BackupOutcome, BackupStatus, DaemonEvent } from '@backini/shared';

export const BACKUPS_QUERY_KEY = [DaemonEvent.Backups];

export const STATUS_LABELS: Record<BackupStatus, string> = {
  [BackupStatus.Running]: 'Running…',
  [BackupStatus.Done]: 'Done',
  [BackupStatus.Failed]: 'Failed',
};

export const OUTCOME_LABELS: Record<BackupOutcome, string> = {
  [BackupOutcome.Succeeded]: 'Succeeded',
  [BackupOutcome.Failed]: 'Failed',
  [BackupOutcome.Running]: 'Running',
};

export const BACKUPS_PAGE_SIZE = 8;
