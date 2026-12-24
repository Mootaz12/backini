import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BackupsController } from '@backups/controllers/backups.controller';
import { FailedBackupsController } from '@backups/controllers/failed-backups.controller';
import { Backup } from '@backups/entities/backup.entity';
import { BackupsService } from '@backups/services/backups.service';
import { ConnectionsModule } from '@connections';
import { DatabasesModule } from '@databases';
import { EventsModule } from '@events';
import { RestoreTestsModule } from '@restore-tests';
import { StorageModule } from '@storage';

@Module({
  imports: [
    TypeOrmModule.forFeature([Backup]),
    ConnectionsModule,
    DatabasesModule,
    EventsModule,
    RestoreTestsModule,
    StorageModule,
  ],
  controllers: [BackupsController, FailedBackupsController],
  providers: [BackupsService],
  exports: [BackupsService],
})
export class BackupsModule {}
