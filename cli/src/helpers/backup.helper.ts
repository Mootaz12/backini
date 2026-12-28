import { setTimeout as wait } from 'node:timers/promises';
import { isBackupRunning } from '@backini/shared';
import type { BackupResponse } from '@backini/shared/api';
import { DaemonError, type DaemonClient } from '@backini/shared/client';
import { BACKUP_POLL_MS } from '../constants';

/** Resolves once all are done and tested, or failed. */
export async function waitForBackups(
  daemon: DaemonClient,
  databaseId: string,
  started: BackupResponse[],
): Promise<BackupResponse[]> {
  for (;;) {
    await wait(BACKUP_POLL_MS);
    const listed = await daemon.listBackups(databaseId);
    const backups = listed.filter(({ id }) =>
      started.some((backup) => backup.id === id),
    );
    if (backups.length < started.length) {
      throw new DaemonError('The backup was removed');
    }
    if (!backups.some(isBackupRunning)) {
      return backups;
    }
  }
}
