import { Controller, type MessageEvent, Sse } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { map, type Observable } from 'rxjs';
import { EventsService } from '@events/services/events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Sse()
  @ApiOperation({
    summary: 'Follow what changes, as server-sent events',
    description: 'Each message is what to read again.',
  })
  stream(): Observable<MessageEvent> {
    return this.events.stream().pipe(map((data) => ({ data })));
  }
}
