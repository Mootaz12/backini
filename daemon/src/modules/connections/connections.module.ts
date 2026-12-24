import { Module } from '@nestjs/common';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { SqliteConnector } from '@connections/connectors/sqlite.connector';
import { BackupToolsController } from '@connections/controllers/backup-tools.controller';
import { ConnectionsService } from '@connections/services/connections.service';
import { PostgresRepository } from '@connections/services/postgres-repository.service';
import { PostgresToolsService } from '@connections/services/postgres-tools.service';

@Module({
  controllers: [BackupToolsController],
  providers: [
    ConnectionsService,
    PostgresConnector,
    PostgresRepository,
    PostgresToolsService,
    SqliteConnector,
  ],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
