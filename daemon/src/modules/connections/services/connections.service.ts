import { Injectable } from '@nestjs/common';
import { DatabaseEngine } from '@backup-manager/shared';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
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
      serverVersion,
      Math.round(performance.now() - start),
    );
  }
}
