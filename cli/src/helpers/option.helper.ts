import { Argument, InvalidArgumentError, Option } from 'commander';
import { BackupFormat, DatabaseEngine, SslMode } from '@backup-manager/shared';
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
  new Option('--engine <engine>', 'database engine').choices(
    Object.values(DatabaseEngine),
  );

export const sslModeOption = () =>
  new Option('--ssl-mode <mode>', 'SSL mode').choices(Object.values(SslMode));

export const backupFormatOption = () =>
  new Option(
    '--backup-format <format>',
    'sql (.sql, for psql), compressed (.bak, for pg_restore) or both (a backup of each)',
  ).choices(Object.values(BackupFormat));

export const testRestoreOption = () =>
  new Option(
    '--test-restore',
    'restore each backup in a throwaway Docker container (the default)',
  );

export const noTestRestoreOption = () =>
  new Option('--no-test-restore', 'do not test the backups').default(undefined);

export const hasConnection = <T extends DatabaseOptions>(
  options: T,
): options is T & RequiredConnection =>
  Boolean(options.host && options.database && options.user);

export const toConnection = <T extends DatabaseOptions>(options: T) => ({
  engine: options.engine,
  host: options.host as T['host'],
  port: options.port,
  databaseName: options.database as T['database'],
  username: options.user as T['user'],
  sslMode: options.sslMode,
});
