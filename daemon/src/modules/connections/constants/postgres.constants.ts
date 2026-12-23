import { type BackupFileFormat, BackupFormat } from '@backup-manager/shared';

export const SSL_UNSUPPORTED_MESSAGE =
  'The server does not support SSL connections';

/** Without the platform and compiler that follow " on ". */
export const VERSION_QUERY = `SELECT split_part(version(), ' on ', 1) AS name,
  current_setting('server_version_num')::int / 10000 AS major`;

/** PostgreSQL error codes (SQLSTATE). */
export const UNKNOWN_DATABASE = '3D000';
export const NO_HBA_ENTRY = '28000';
export const LOGIN_ERROR_CLASS = '28';

export const PG_DUMP = 'pg_dump';

/** Fails rather than waiting forever for a locked table. */
export const PG_DUMP_ARGS = ['--no-password', '--lock-wait-timeout=60s'];

/** `custom` is compressed, for pg_restore; `plain` is SQL, for psql. */
export const PG_DUMP_FORMATS: Record<BackupFileFormat, string> = {
  [BackupFormat.Sql]: 'plain',
  [BackupFormat.Compressed]: 'custom',
};

/** The end is kept: it says what stopped it. */
export const MAX_ERROR_LENGTH = 2000;
