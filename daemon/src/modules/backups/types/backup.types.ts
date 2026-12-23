import type { Backup } from '@backups/entities/backup.entity';

export type BackupResult = Pick<Backup, 'status'> &
  Partial<Pick<Backup, 'location' | 'sizeBytes' | 'error'>>;
