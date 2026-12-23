import { z } from 'zod';
import { BackupFormat } from '../../backups/backup-format.enum';
import { BackupStatus } from '../../backups/backup-status.enum';

/** A backup of a database, started at `createdAt`. */
export const BackupResponseSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  databaseId: z.uuid(),
  format: z.enum(BackupFormat).exclude(['Both']),
  status: z.enum(BackupStatus),
  location: z.string().nullable(),
  sizeBytes: z.int().nullable(),
  durationMs: z.int().nullable(),
  error: z.string().nullable(),
});
export type BackupResponse = z.infer<typeof BackupResponseSchema>;

/** Query of GET /backups/failed. */
export const FailedBackupsQuerySchema = z.strictObject({
  /** Those that failed then or later, to the second. */
  since: z.iso.datetime({ offset: true }).optional(),
});
export type FailedBackupsQuery = z.infer<typeof FailedBackupsQuerySchema>;
