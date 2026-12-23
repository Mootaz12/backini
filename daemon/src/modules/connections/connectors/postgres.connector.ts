import { Injectable } from '@nestjs/common';
import { Client } from 'pg';
import {
  type BackupFormat,
  DATABASE_TIMEOUT_MS,
  SslMode,
} from '@backup-manager/shared';
import { dumpPostgres } from '@connections/connectors/postgres.dump';
import { SafeConnection } from '@connections/connectors/safe.connection';
import { VERSION_QUERY } from '@connections/constants/postgres.constants';
import {
  isSslLoginRefused,
  isSslUnsupported,
  toConnectionException,
} from '@connections/helpers/postgres-error.helper';
import type {
  ConnectionTarget,
  DatabaseConnector,
} from '@connections/types/connection.types';

@Injectable()
export class PostgresConnector implements DatabaseConnector {
  async test(target: ConnectionTarget): Promise<string> {
    try {
      return await this.connect(target, target.sslMode !== SslMode.Disable);
    } catch (error) {
      const retry = isSslUnsupported(error) || isSslLoginRefused(error);
      if (target.sslMode === SslMode.Prefer && retry) {
        return this.test({ ...target, sslMode: SslMode.Disable });
      }
      throw toConnectionException(error, target);
    }
  }

  dump(
    target: ConnectionTarget,
    format: BackupFormat,
    signal: AbortSignal,
  ): AsyncIterable<Buffer> {
    return dumpPostgres(target, format, signal);
  }

  private async connect(
    target: ConnectionTarget,
    ssl: boolean,
  ): Promise<string> {
    // Like libpq's "require": encrypted, certificate not verified.
    const sslOptions = ssl && { rejectUnauthorized: false };
    const client = new Client({
      connection: new SafeConnection({ ssl: sslOptions }),
      host: target.host,
      port: target.port,
      database: target.databaseName,
      user: target.username,
      // Without it, pg takes PGPASSWORD or ~/.pgpass: another server's.
      password: () => target.password ?? '',
      ssl: sslOptions,
      connectionTimeoutMillis: DATABASE_TIMEOUT_MS,
      query_timeout: DATABASE_TIMEOUT_MS,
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
