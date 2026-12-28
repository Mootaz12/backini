import { Injectable } from '@nestjs/common';
import { type BackupFileFormat, DatabaseEngine } from '@backini/shared';
import { MariadbConnector } from '@connections/connectors/mariadb.connector';
import { MysqlConnector } from '@connections/connectors/mysql.connector';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { SqliteConnector } from '@connections/connectors/sqlite.connector';
import { BackupToolDto } from '@connections/dto/backup-tool.dto';
import { ConnectionTestDto } from '@connections/dto/connection-test.dto';
import type {
  ConnectionTarget,
  DatabaseConnector,
  ServerVersion,
} from '@connections/types/connection.types';
import type { TestServer } from '@containers';
import type { LocalRestore } from '@connections/types/local-restore.types';

/** Connects to the databases to back up, whatever their engine. */
@Injectable()
export class ConnectionsService {
  private readonly connectors: Record<DatabaseEngine, DatabaseConnector>;

  constructor(
    postgres: PostgresConnector,
    mysql: MysqlConnector,
    mariadb: MariadbConnector,
    sqlite: SqliteConnector,
  ) {
    this.connectors = {
      [DatabaseEngine.Postgres]: postgres,
      [DatabaseEngine.Mysql]: mysql,
      [DatabaseEngine.Mariadb]: mariadb,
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
    server: ServerVersion,
  ): Promise<BackupToolDto> {
    return new BackupToolDto(await this.connectors[engine].prepareTool(server));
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

  imageRepositories(): string[] {
    return Object.values(this.connectors).flatMap(
      ({ imageRepository }) => imageRepository ?? [],
    );
  }

  /** Of the images that hold its backup tool, if they do. */
  toolRepository(engine: DatabaseEngine): string | null {
    const { imageRepository, isToolInImage } = this.connectors[engine];
    return isToolInImage ? imageRepository : null;
  }
}
