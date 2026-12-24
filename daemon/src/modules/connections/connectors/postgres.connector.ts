import { Injectable } from '@nestjs/common';
import { Client, type QueryResultRow } from 'pg';
import {
  type BackupFileFormat,
  DATABASE_TIMEOUT_MS,
  SslMode,
} from '@backup-manager/shared';
import { dumpPostgres } from '@connections/connectors/postgres.dump';
import { toTestServer } from '@connections/connectors/postgres.test-server';
import { SafeConnection } from '@connections/connectors/safe.connection';
import {
  PG_DUMP,
  VERSION_QUERY,
} from '@connections/constants/postgres.constants';
import {
  SERVER_DETAILS_QUERY,
  TEST_IMAGE_REPOSITORY,
} from '@connections/constants/postgres-test-server.constants';
import {
  isSslLoginRefused,
  isSslUnsupported,
  toConnectionException,
} from '@connections/helpers/postgres-error.helper';
import { PostgresToolsService } from '@connections/services/postgres-tools.service';
import type {
  ConnectionTarget,
  DatabaseConnector,
  ServerVersion,
} from '@connections/types/connection.types';
import type { ServerDetails } from '@connections/types/postgres-test-server.types';
import type { TestServer } from '@connections/types/test-server.types';

@Injectable()
export class PostgresConnector implements DatabaseConnector {
  constructor(private readonly tools: PostgresToolsService) {}

  test(target: ConnectionTarget): Promise<ServerVersion> {
    return this.query<ServerVersion>(target, VERSION_QUERY);
  }

  readonly testImageRepository = TEST_IMAGE_REPOSITORY;

  async describeTestServer(target: ConnectionTarget): Promise<TestServer> {
    return toTestServer(
      await this.query<ServerDetails>(target, SERVER_DETAILS_QUERY),
    );
  }

  /** Its only row. */
  private async query<T extends QueryResultRow>(
    target: ConnectionTarget,
    sql: string,
  ): Promise<T> {
    try {
      const ssl = target.sslMode !== SslMode.Disable;
      return await this.connect<T>(target, ssl, sql);
    } catch (error) {
      const retry = isSslUnsupported(error) || isSslLoginRefused(error);
      if (target.sslMode === SslMode.Prefer && retry) {
        return this.query({ ...target, sslMode: SslMode.Disable }, sql);
      }
      throw toConnectionException(error, target);
    }
  }

  async prepareTool(serverMajor: number): Promise<string> {
    const { major } = await this.tools.provide(serverMajor);
    return `${PG_DUMP} ${major}`;
  }

  /** Asks the version each time: servers get upgraded. */
  async *dump(
    target: ConnectionTarget,
    format: BackupFileFormat,
    signal: AbortSignal,
  ): AsyncGenerator<Buffer> {
    const { major } = await this.test(target);
    const tool = await this.tools.provide(major, signal);
    yield* dumpPostgres(target, format, tool, signal);
  }

  private async connect<T extends QueryResultRow>(
    target: ConnectionTarget,
    ssl: boolean,
    sql: string,
  ): Promise<T> {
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
      const { rows } = await client.query<T>(sql);
      return rows[0];
    } finally {
      void client.end().catch(() => undefined);
    }
  }
}
