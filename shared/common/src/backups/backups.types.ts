import type { BackupFormat } from './backup-format.enum';

/** What one backup can be. */
export type BackupFileFormat = Exclude<BackupFormat, BackupFormat.Both>;
