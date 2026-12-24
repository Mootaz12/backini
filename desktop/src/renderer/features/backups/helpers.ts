import { isBackupRunning } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';

export const isBackingUp = (backups: BackupResponse[] = []): boolean =>
  backups.some(isBackupRunning);
