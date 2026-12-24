import { BackupFormat } from './backup-format.enum';
import { RestoreTestStatus } from './restore-test-status.enum';
import type { BackupFileFormat } from './backups.types';

/** Per database and format; as many failed ones stay listed. */
export const BACKUPS_KEPT = 30;

export const BACKUP_EXTENSIONS: Record<BackupFileFormat, string> = {
  [BackupFormat.Sql]: 'sql',
  [BackupFormat.Compressed]: 'bak',
};

export const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export const FORMAT_LABELS: Record<BackupFileFormat, string> = {
  [BackupFormat.Sql]: 'SQL',
  [BackupFormat.Compressed]: 'BAK',
};

export const RESTORE_TEST_LABELS: Record<RestoreTestStatus, string> = {
  [RestoreTestStatus.Running]: 'Testing…',
  [RestoreTestStatus.Passed]: 'Restored',
  [RestoreTestStatus.Failed]: 'Restore failed',
  [RestoreTestStatus.Skipped]: 'Not tested',
};

/** The backups each choice makes. */
export const FILE_FORMATS: Record<BackupFormat, BackupFileFormat[]> = {
  [BackupFormat.Sql]: [BackupFormat.Sql],
  [BackupFormat.Compressed]: [BackupFormat.Compressed],
  [BackupFormat.Both]: [BackupFormat.Compressed, BackupFormat.Sql],
};
