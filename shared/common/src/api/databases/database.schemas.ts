import { z } from 'zod';
import {
  DATABASE_HOST_MAX_LENGTH,
  DATABASE_NAME_MAX_LENGTH,
  DATABASE_PASSWORD_MAX_LENGTH,
  POSTGRES_IDENTIFIER_MAX_LENGTH,
} from '../../databases/database.constants';
import { DatabaseEngine } from '../../databases/database-engine.enum';
import { DEFAULT_DATABASE_ENGINE } from '../../databases/database-engines.constants';
import { SslMode } from '../../databases/ssl-mode.enum';

const DatabaseFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(DATABASE_NAME_MAX_LENGTH)
    .meta({ description: 'Unique, trimmed.', example: 'Shop production' }),
  engine: z.enum(DatabaseEngine),
  host: z
    .string()
    .trim()
    .min(1)
    .max(DATABASE_HOST_MAX_LENGTH)
    .meta({ example: 'localhost' }),
  port: z.int().min(1).max(65535).meta({ example: 5432 }),
  databaseName: z
    .string()
    .min(1)
    .max(POSTGRES_IDENTIFIER_MAX_LENGTH)
    .meta({ example: 'shop' }),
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
});

/** Body of POST /databases. */
export const CreateDatabaseRequestSchema = DatabaseFieldsSchema.extend({
  engine: DatabaseFieldsSchema.shape.engine.default(DEFAULT_DATABASE_ENGINE),
  port: DatabaseFieldsSchema.shape.port
    .meta({ description: "Defaults to the engine's usual port." })
    .optional(),
  sslMode: DatabaseFieldsSchema.shape.sslMode.default(SslMode.Prefer),
});
export type CreateDatabaseRequest = z.infer<typeof CreateDatabaseRequestSchema>;

/** What a client sends: fields with a default are optional. */
export type CreateDatabaseInput = z.input<typeof CreateDatabaseRequestSchema>;

/** Body of POST /databases/test-connection. */
export const TestConnectionRequestSchema = CreateDatabaseRequestSchema.omit({
  name: true,
});
export type TestConnectionRequest = z.infer<typeof TestConnectionRequestSchema>;
export type TestConnectionInput = z.input<typeof TestConnectionRequestSchema>;

/** Body of PATCH /databases/:id: any subset, without defaults. */
export const UpdateDatabaseRequestSchema = DatabaseFieldsSchema.partial();
export type UpdateDatabaseRequest = z.infer<typeof UpdateDatabaseRequestSchema>;

/** Body of POST /databases/:id/test-connection: changes to try out. */
export const TestSavedConnectionRequestSchema =
  UpdateDatabaseRequestSchema.omit({ name: true });
export type TestSavedConnectionRequest = z.infer<
  typeof TestSavedConnectionRequestSchema
>;

/** Answer of both test-connection routes. */
export const ConnectionTestResponseSchema = z.object({
  serverVersion: z.string(),
  durationMs: z.int(),
});
export type ConnectionTestResponse = z.infer<
  typeof ConnectionTestResponseSchema
>;

/** A database as the daemon returns it; never its password. */
export const DatabaseResponseSchema = DatabaseFieldsSchema.omit({
  password: true,
}).extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  hasPassword: z.boolean().meta({ description: 'A password is stored.' }),
});
export type DatabaseResponse = z.infer<typeof DatabaseResponseSchema>;
