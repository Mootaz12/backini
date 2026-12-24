import { Argument, InvalidArgumentError, Option } from 'commander';
import {
  BackupFormat,
  DATABASE_ENGINES,
  DatabaseEngine,
  DEFAULT_DATABASE_ENGINE,
  SslMode,
} from '@backup-manager/shared';
import { DatabaseResponseSchema } from '@backup-manager/shared/api';
import type { DatabaseOptions, RequiredConnection } from '../types';

function toId(value: string): string {
  const id = DatabaseResponseSchema.shape.id.safeParse(value);
  if (!id.success) {
    throw new InvalidArgumentError('Use an id as "db list" shows it.');
  }
  return id.data.toLowerCase();
}

export const idArgument = (name: '<id>' | '[id]') =>
  new Argument(name).argParser(toId);

export const engineOption = () =>
  new Option(
    '--engine <engine>',
    `database engine (default: ${DEFAULT_DATABASE_ENGINE})`,
  ).choices(Object.values(DatabaseEngine));

export const sslModeOption = () =>
  new Option('--ssl-mode <mode>', 'SSL mode').choices(Object.values(SslMode));

export const backupFormatOption = () =>
  new Option(
    '--backup-format <format>',
    'sql (.sql, readable text), compressed (.bak, smaller) or both (a backup of each, the default)',
  ).choices(Object.values(BackupFormat));

export const testRestoreOption = () =>
  new Option(
    '--test-restore',
    'restore each backup in a throwaway copy (the default)',
  );

export const noTestRestoreOption = () =>
  new Option('--no-test-restore', 'do not test the backups').default(undefined);

const isFile = (engine = DEFAULT_DATABASE_ENGINE) =>
  DATABASE_ENGINES[engine].isFile;

export const hasConnection = <T extends DatabaseOptions>(
  options: T,
): options is T & RequiredConnection =>
  Boolean(
    options.database &&
    (isFile(options.engine) || (options.host && options.user)),
  );

export const toConnection = <T extends DatabaseOptions>(options: T) => ({
  engine: options.engine,
  host: options.host,
  port: options.port,
  databaseName: options.database as T['database'],
  username: options.user,
  sslMode: options.sslMode,
});
