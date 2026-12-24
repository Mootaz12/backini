import { z } from 'zod';
import { BackupFormat } from '../../backups/backup-format.enum';
import { RestoreTestStatus } from '../../backups/restore-test-status.enum';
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
  /** Null when the database does not ask for it, or it failed. */
  restoreTest: z.enum(RestoreTestStatus).nullable(),
  /** The server it was restored in, or why it was not. */
  restoreTestNote: z.string().nullable(),
});
export type BackupResponse = z.infer<typeof BackupResponseSchema>;

/** Query of GET /backups. */
export const BackupsQuerySchema = z.strictObject({
  /** Those started with one that changed then or later, to the second. */
  since: z.iso.datetime({ offset: true }).optional(),
});
export type BackupsQuery = z.infer<typeof BackupsQuerySchema>;

/** Where the backups of a database without a chosen folder go. */
export const DefaultFolderResponseSchema = z.object({ folder: z.string() });
export type DefaultFolderResponse = z.infer<typeof DefaultFolderResponseSchema>;
