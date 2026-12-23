import { setTimeout as wait } from 'node:timers/promises';
import { BackupStatus } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import { DaemonError, type DaemonClient } from '@backup-manager/shared/client';
import { BACKUP_POLL_MS } from '../constants';

/** Resolves once all are done or failed. */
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
      throw new DaemonError('The backup was deleted');
    }
    if (backups.every(({ status }) => status !== BackupStatus.Running)) {
      return backups;
    }
  }
}
