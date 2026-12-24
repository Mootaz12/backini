import type { BackupResponse } from '../api';
import { BackupOutcome } from './backup-outcome.enum';
import { BackupStatus } from './backup-status.enum';
import { FORMAT_LABELS } from './backups.constants';
import { RestoreTestStatus } from './restore-test-status.enum';

/** Its restore test included. */
export const isBackupRunning = ({
  status,
  restoreTest,
}: BackupResponse): boolean =>
  status === BackupStatus.Running || restoreTest === RestoreTestStatus.Running;

/** Why there is no backup that restores; undefined if there is. */
export function failureOf({
  format,
  status,
  error,
  restoreTest,
  restoreTestNote,
}: BackupResponse): string | undefined {
  if (status === BackupStatus.Failed) {
    return `${FORMAT_LABELS[format]}: ${error ?? 'unknown reason'}`;
  }
  return restoreTest === RestoreTestStatus.Failed
    ? `${FORMAT_LABELS[format]}: it does not restore: ${restoreTestNote}`
    : undefined;
}

export function outcomeOf(backup: BackupResponse): BackupOutcome {
  if (isBackupRunning(backup)) return BackupOutcome.Running;
  return failureOf(backup) ? BackupOutcome.Failed : BackupOutcome.Succeeded;
}
