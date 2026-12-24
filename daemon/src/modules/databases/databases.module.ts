import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConnectionsModule } from '@connections';
import { DatabasesController } from '@databases/controllers/databases.controller';
import { TagsController } from '@databases/controllers/tags.controller';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { Tag } from '@databases/entities/tag.entity';
import { DatabasesService } from '@databases/services/databases.service';
import { TagsService } from '@databases/services/tags.service';
import { EventsModule } from '@events';
import { SecretsModule } from '@secrets';
import { StorageModule } from '@storage';

@Module({
  imports: [
    TypeOrmModule.forFeature([DatabaseEntry, Tag]),
    ConnectionsModule,
    EventsModule,
    SecretsModule,
    StorageModule,
  ],
  controllers: [DatabasesController, TagsController],
  providers: [DatabasesService, TagsService],
  exports: [DatabasesService],
})
export class DatabasesModule {}
