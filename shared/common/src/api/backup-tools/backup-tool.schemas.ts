import { z } from 'zod';
import { DatabaseEngine } from '../../databases/database-engine.enum';

/** Body of POST /backup-tools. */
export const PrepareBackupToolRequestSchema = z.object({
  engine: z.enum(DatabaseEngine),
  serverMajor: z.int().min(1).max(999).meta({ example: 18 }),
  serverVersion: z.string().max(200).optional().meta({
    description: 'As the connection test gives it. PostgreSQL needs none.',
    example: 'MySQL 8.4.7',
  }),
});
export type PrepareBackupToolRequest = z.infer<
  typeof PrepareBackupToolRequestSchema
>;

export const BackupToolResponseSchema = z.object({
  name: z.string().meta({ example: 'pg_dump 18' }),
});
export type BackupToolResponse = z.infer<typeof BackupToolResponseSchema>;
