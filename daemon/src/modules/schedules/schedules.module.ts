import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BackupsModule } from '@backups';
import { DatabasesModule } from '@databases';
import { EventsModule } from '@events';
import { SchedulesController } from '@schedules/controllers/schedules.controller';
import { Schedule } from '@schedules/entities/schedule.entity';
import { SchedulesService } from '@schedules/services/schedules.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Schedule]),
    BackupsModule,
    DatabasesModule,
    EventsModule,
  ],
  controllers: [SchedulesController],
  providers: [SchedulesService],
})
export class SchedulesModule {}
