import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConnectionsModule } from '@connections';
import { DatabasesController } from '@databases/controllers/databases.controller';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { DatabasesService } from '@databases/services/databases.service';
import { EventsModule } from '@events';
import { SecretsModule } from '@secrets';

@Module({
  imports: [
    TypeOrmModule.forFeature([DatabaseEntry]),
    ConnectionsModule,
    EventsModule,
    SecretsModule,
  ],
  controllers: [DatabasesController],
  providers: [DatabasesService],
  exports: [DatabasesService],
})
export class DatabasesModule {}
