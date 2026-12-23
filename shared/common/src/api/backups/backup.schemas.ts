import { z } from 'zod';
import { BackupStatus } from '../../backups/backup-status.enum';

/** A backup of a database, started at `createdAt`. */
export const BackupResponseSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  databaseId: z.uuid(),
  status: z.enum(BackupStatus),
  location: z.string().nullable(),
  sizeBytes: z.int().nullable(),
  durationMs: z.int().nullable(),
  error: z.string().nullable(),
});
export type BackupResponse = z.infer<typeof BackupResponseSchema>;
