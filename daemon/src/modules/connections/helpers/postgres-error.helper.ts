import { DatabaseError } from 'pg';
import { ERRORS } from '@backup-manager/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { DatabaseConnectionException } from '@daemon-exceptions/database.exception';
import {
  LOGIN_ERROR_CLASS,
  NO_HBA_ENTRY,
  PG_DUMP,
  SSL_UNSUPPORTED_MESSAGE,
  UNKNOWN_DATABASE,
} from '@connections/constants/postgres.constants';
import type { ConnectionTarget } from '@connections/types/connection.types';

export const isSslUnsupported = (error: unknown): boolean =>
  error instanceof Error && error.message === SSL_UNSUPPORTED_MESSAGE;

/** Like psql: pg_hba.conf may only let this login in without SSL. */
export const isSslLoginRefused = (error: unknown): boolean =>
  error instanceof DatabaseError && error.code === NO_HBA_ENTRY;

/** pg fails this way when the server wants a password and has none. */
const isPasswordMissing = (error: unknown): boolean =>
  error instanceof Error && /password must be a/i.test(error.message);

export function toConnectionException(
  error: unknown,
  { host, port, databaseName, username }: ConnectionTarget,
): DatabaseConnectionException {
  const { Database } = ERRORS;
  if (isSslUnsupported(error)) {
    return new DatabaseConnectionException(Database.SSL_UNSUPPORTED, host);
  }
  if (isPasswordMissing(error)) {
    return new DatabaseConnectionException(Database.LOGIN_REFUSED, username);
  }
  if (!(error instanceof DatabaseError)) {
    return new DatabaseConnectionException(
      Database.SERVER_UNREACHABLE,
      `${host}:${port}`,
    );
  }
  if (error.code === UNKNOWN_DATABASE) {
    return new DatabaseConnectionException(
      Database.MISSING_ON_SERVER,
      databaseName,
    );
  }
  if (error.code?.startsWith(LOGIN_ERROR_CLASS)) {
    return new DatabaseConnectionException(Database.LOGIN_REFUSED, username);
  }
  return new DatabaseConnectionException(
    Database.CONNECTION_REFUSED,
    error.message,
  );
}

/** From what pg_dump wrote, or why it could not start. */
export function toDumpException(
  messages: string,
  startError?: NodeJS.ErrnoException,
): BackupFailedException {
  const { Backup } = ERRORS;
  if (startError?.code === 'ENOENT') {
    return new BackupFailedException(Backup.TOOL_MISSING, PG_DUMP);
  }
  const detail =
    messages.replace(/^pg_dump: (error: |detail: )?/gm, '').trim() ||
    startError?.message;
  return new BackupFailedException(
    messages.includes('server version mismatch')
      ? Backup.TOOL_TOO_OLD
      : Backup.TOOL_FAILED,
    detail,
  );
}
