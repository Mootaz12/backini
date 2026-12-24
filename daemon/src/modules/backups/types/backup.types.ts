import type { ConnectionTarget } from '@connections';
import type { Backup } from '@backups/entities/backup.entity';

/** By backup: the settings may change before its test. */
export type DumpTargets = Map<string, ConnectionTarget>;

export type BackupResult = Pick<Backup, 'status'> &
  Partial<Pick<Backup, 'location' | 'sizeBytes' | 'error' | 'restoreTest'>>;
