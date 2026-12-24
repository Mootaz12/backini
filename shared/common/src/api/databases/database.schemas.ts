import { z } from 'zod';
import {
  DATABASE_HOST_MAX_LENGTH,
  DATABASE_NAME_MAX_LENGTH,
  DATABASE_PATH_MAX_LENGTH,
  DATABASE_PASSWORD_MAX_LENGTH,
  DEFAULT_DATABASE_ENGINE,
  POSTGRES_IDENTIFIER_MAX_LENGTH,
} from '../../databases/database.constants';
import { BackupFormat } from '../../backups/backup-format.enum';
import { DatabaseEngine } from '../../databases/database-engine.enum';
import { SslMode } from '../../databases/ssl-mode.enum';
import { TagResponseSchema } from '../tags/tag.schemas';

const DatabaseFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(DATABASE_NAME_MAX_LENGTH)
    .meta({ description: 'Unique, trimmed.', example: 'Shop production' }),
  tagId: z.uuid(),
  engine: z.enum(DatabaseEngine),
  host: z
    .string()
    .trim()
    .min(1)
    .max(DATABASE_HOST_MAX_LENGTH)
    .meta({ example: 'localhost' }),
  port: z.int().min(1).max(65535).meta({ example: 5432 }),
  databaseName: z.string().min(1).max(DATABASE_PATH_MAX_LENGTH).meta({
    description: 'For SQLite, the full path of the file.',
    example: 'shop',
  }),
  username: z
    .string()
    .min(1)
    .max(POSTGRES_IDENTIFIER_MAX_LENGTH)
    .meta({ example: 'postgres' }),
  password: z
    .string()
    .max(DATABASE_PASSWORD_MAX_LENGTH)
    .meta({
      description:
        'Never returned. On update: omitted keeps it, empty or null clears it.',
    })
    .nullable()
    .optional(),
  sslMode: z.enum(SslMode),
  backupFormat: z.enum(BackupFormat),
  testRestore: z.boolean().meta({
    description: 'Restore each backup in a throwaway copy, to test it.',
  }),
  backupFolder: z.string().max(DATABASE_PATH_MAX_LENGTH).nullable().meta({
    description:
      "Full path of an existing folder; null or empty for the daemon's own.",
    example: '/mnt/disk/backups',
  }),
});

/** Fields that don't change how to connect. */
const NOT_CONNECTION = {
  name: true,
  tagId: true,
  backupFormat: true,
  testRestore: true,
  backupFolder: true,
} as const;

/** Body of POST /databases. */
export const CreateDatabaseRequestSchema = DatabaseFieldsSchema.extend({
  engine: DatabaseFieldsSchema.shape.engine.default(DEFAULT_DATABASE_ENGINE),
  host: DatabaseFieldsSchema.shape.host
    .meta({ description: 'Required, with the user, for a server.' })
    .optional(),
  username: DatabaseFieldsSchema.shape.username.optional(),
  port: DatabaseFieldsSchema.shape.port
    .meta({ description: "Defaults to the engine's usual port." })
    .optional(),
  sslMode: DatabaseFieldsSchema.shape.sslMode.default(SslMode.Prefer),
  backupFormat: DatabaseFieldsSchema.shape.backupFormat.default(
    BackupFormat.Both,
  ),
  testRestore: DatabaseFieldsSchema.shape.testRestore.default(true),
  backupFolder: DatabaseFieldsSchema.shape.backupFolder.default(null),
});
export type CreateDatabaseRequest = z.infer<typeof CreateDatabaseRequestSchema>;

/** What a client sends: fields with a default are optional. */
export type CreateDatabaseInput = z.input<typeof CreateDatabaseRequestSchema>;

/** Body of POST /databases/test-connection. */
export const TestConnectionRequestSchema =
  CreateDatabaseRequestSchema.omit(NOT_CONNECTION);
export type TestConnectionRequest = z.infer<typeof TestConnectionRequestSchema>;
export type TestConnectionInput = z.input<typeof TestConnectionRequestSchema>;

/** Body of PATCH /databases/:id: any subset, without defaults. */
export const UpdateDatabaseRequestSchema = DatabaseFieldsSchema.partial();
export type UpdateDatabaseRequest = z.infer<typeof UpdateDatabaseRequestSchema>;

/** Body of POST /databases/:id/test-connection: changes to try out. */
export const TestSavedConnectionRequestSchema =
  UpdateDatabaseRequestSchema.omit(NOT_CONNECTION);
export type TestSavedConnectionRequest = z.infer<
  typeof TestSavedConnectionRequestSchema
>;

/** Answer of both test-connection routes. */
export const ConnectionTestResponseSchema = z.object({
  engine: DatabaseFieldsSchema.shape.engine,
  serverVersion: z.string(),
  serverMajor: z.int(),
  durationMs: z.int(),
});
export type ConnectionTestResponse = z.infer<
  typeof ConnectionTestResponseSchema
>;

/** A database as the daemon returns it; never its password. */
export const DatabaseResponseSchema = DatabaseFieldsSchema.omit({
  password: true,
  tagId: true,
}).extend({
  id: z.uuid(),
  host: z.string().meta({ description: 'Empty for a file, like the user.' }),
  port: z.int().meta({ description: '0 for a file.' }),
  username: z.string(),
  tag: TagResponseSchema.pick({ id: true, name: true, color: true }),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  hasPassword: z.boolean().meta({ description: 'A password is stored.' }),
});
export type DatabaseResponse = z.infer<typeof DatabaseResponseSchema>;
