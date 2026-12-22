import { Module } from '@nestjs/common';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import { ConnectionsService } from '@connections/services/connections.service';

@Module({
  providers: [ConnectionsService, PostgresConnector],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
