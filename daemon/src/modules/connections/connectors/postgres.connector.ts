import { Injectable } from '@nestjs/common';
import { Client, DatabaseError } from 'pg';
import { ERRORS, SslMode } from '@backup-manager/shared';
import { DatabaseConnectionException } from '@daemon-exceptions/database.exception';
import { CONNECTION_TIMEOUT_MS } from '@connections/constants/connections.constants';
import type {
  ConnectionTarget,
  DatabaseConnector,
} from '@connections/types/connection.types';

const SSL_UNSUPPORTED_MESSAGE = 'The server does not support SSL connections';

/** Without the platform and compiler that follow " on ". */
const VERSION_QUERY = "SELECT split_part(version(), ' on ', 1) AS version";

/** PostgreSQL error codes (SQLSTATE). */
const UNKNOWN_DATABASE = '3D000';
const LOGIN_ERROR_CLASS = '28';

@Injectable()
export class PostgresConnector implements DatabaseConnector {
  async test(target: ConnectionTarget): Promise<string> {
    try {
      return await this.connect(target, target.sslMode !== SslMode.Disable);
    } catch (error) {
      if (target.sslMode === SslMode.Prefer && isSslUnsupported(error)) {
        return this.test({ ...target, sslMode: SslMode.Disable });
      }
      throw toConnectionException(error, target);
    }
  }

  private async connect(
    target: ConnectionTarget,
    ssl: boolean,
  ): Promise<string> {
    const client = new Client({
      host: target.host,
      port: target.port,
      database: target.databaseName,
      user: target.username,
      password: target.password ?? undefined,
      // Like libpq's "require": encrypted, certificate not verified.
      ssl: ssl && { rejectUnauthorized: false },
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      query_timeout: CONNECTION_TIMEOUT_MS,
    });
    // Unhandled, a dropped connection would stop the daemon.
    client.on('error', () => undefined);
    try {
      await client.connect();
      const { rows } = await client.query<{ version: string }>(VERSION_QUERY);
      return rows[0].version;
    } finally {
      void client.end().catch(() => undefined);
    }
  }
}

const isSslUnsupported = (error: unknown): boolean =>
  error instanceof Error && error.message === SSL_UNSUPPORTED_MESSAGE;

/** pg fails this way when the server wants a password and has none. */
const isPasswordMissing = (error: unknown): boolean =>
  error instanceof Error && /password must be a/i.test(error.message);

function toConnectionException(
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
