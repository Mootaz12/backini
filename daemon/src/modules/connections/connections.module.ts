import { Module } from '@nestjs/common';
import { MariadbConnector } from '@connections/connectors/mariadb.connector';
import { MysqlConnector } from '@connections/connectors/mysql.connector';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { SqliteConnector } from '@connections/connectors/sqlite.connector';
import { BackupToolsController } from '@connections/controllers/backup-tools.controller';
import { ConnectionsService } from '@connections/services/connections.service';
import { ImageToolsService } from '@connections/services/image-tools.service';
import { PostgresRepository } from '@connections/services/postgres-repository.service';
import { PostgresToolsService } from '@connections/services/postgres-tools.service';
import { ContainersModule } from '@containers';

@Module({
  imports: [ContainersModule],
  controllers: [BackupToolsController],
  providers: [
    ConnectionsService,
    ImageToolsService,
    MariadbConnector,
    MysqlConnector,
    PostgresConnector,
    PostgresRepository,
    PostgresToolsService,
    SqliteConnector,
  ],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
