import { Injectable } from '@nestjs/common';
import { type BackupFileFormat, DatabaseEngine } from '@backup-manager/shared';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { SqliteConnector } from '@connections/connectors/sqlite.connector';
import { BackupToolDto } from '@connections/dto/backup-tool.dto';
import { ConnectionTestDto } from '@connections/dto/connection-test.dto';
import type {
  ConnectionTarget,
  DatabaseConnector,
} from '@connections/types/connection.types';
import type {
  LocalRestore,
  TestServer,
} from '@connections/types/test-server.types';

/** Connects to the databases to back up, whatever their engine. */
@Injectable()
export class ConnectionsService {
  private readonly connectors: Record<DatabaseEngine, DatabaseConnector>;

  constructor(postgres: PostgresConnector, sqlite: SqliteConnector) {
    this.connectors = {
      [DatabaseEngine.Postgres]: postgres,
      [DatabaseEngine.Sqlite]: sqlite,
    };
  }

  /** Throws DatabaseConnectionException when it cannot log in. */
  async test(target: ConnectionTarget): Promise<ConnectionTestDto> {
    const start = performance.now();
    const serverVersion = await this.connectors[target.engine].test(target);
    return new ConnectionTestDto(
      target.engine,
      serverVersion,
      Math.round(performance.now() - start),
    );
  }

  /** Throws BackupFailedException when it can't be downloaded. */
  async prepareTool(
    engine: DatabaseEngine,
    serverMajor: number,
  ): Promise<BackupToolDto> {
    return new BackupToolDto(
      await this.connectors[engine].prepareTool(serverMajor),
    );
  }

  /** Throws BackupFailedException while read; `signal` stops it. */
  dump(
    target: ConnectionTarget,
    format: BackupFileFormat,
    signal: AbortSignal,
  ): AsyncIterable<Buffer> {
    return this.connectors[target.engine].dump(target, format, signal);
  }

  /** Throws DatabaseConnectionException when it cannot log in. */
  describeRestore(
    target: ConnectionTarget,
  ): Promise<TestServer | LocalRestore> {
    return this.connectors[target.engine].describeRestore(target);
  }

  testImageRepositories(): string[] {
    return Object.values(this.connectors).flatMap(
      ({ testImageRepository }) => testImageRepository ?? [],
    );
  }
}
