import { setTimeout as wait } from 'node:timers/promises';
import { BackupStatus } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import { DaemonError, type DaemonClient } from '@backup-manager/shared/client';
import { BACKUP_POLL_MS } from '../constants';

/** Resolves once it is done or failed. */
export async function waitForBackup(
  daemon: DaemonClient,
  { id, databaseId }: BackupResponse,
): Promise<BackupResponse> {
  for (;;) {
    await wait(BACKUP_POLL_MS);
    const backups = await daemon.listBackups(databaseId);
    const backup = backups.find((other) => other.id === id);
    if (!backup) throw new DaemonError('The backup was deleted');
    if (backup.status !== BackupStatus.Running) return backup;
  }
}
