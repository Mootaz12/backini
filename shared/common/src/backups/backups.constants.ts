import { BackupFormat } from './backup-format.enum';

/** Per database; as many failed ones stay listed. */
export const BACKUPS_KEPT = 30;

export const BACKUP_EXTENSIONS: Record<BackupFormat, string> = {
  [BackupFormat.Sql]: 'sql',
  [BackupFormat.Compressed]: 'bak',
};

export const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
