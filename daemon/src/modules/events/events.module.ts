import { Module } from '@nestjs/common';
import { EventsController } from '@events/controllers/events.controller';
import { EventsService } from '@events/services/events.service';

@Module({
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
