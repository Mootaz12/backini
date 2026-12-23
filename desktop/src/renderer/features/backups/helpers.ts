import { BackupStatus } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';

export const isBackingUp = (backups: BackupResponse[] = []): boolean =>
  backups.some(({ status }) => status === BackupStatus.Running);
