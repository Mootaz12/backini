import { Injectable } from '@nestjs/common';
import { type BackupFileFormat, DatabaseEngine } from '@backup-manager/shared';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { BackupToolDto } from '@connections/dto/backup-tool.dto';
import { ConnectionTestDto } from '@connections/dto/connection-test.dto';
import type {
  ConnectionTarget,
  DatabaseConnector,
} from '@connections/types/connection.types';

/** Connects to the databases to back up, whatever their engine. */
@Injectable()
export class ConnectionsService {
  private readonly connectors: Record<DatabaseEngine, DatabaseConnector>;

  constructor(postgres: PostgresConnector) {
    this.connectors = { [DatabaseEngine.Postgres]: postgres };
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
}
