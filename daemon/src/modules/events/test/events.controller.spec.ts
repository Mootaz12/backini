import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DaemonEvent } from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { EventsModule, EventsService } from '@events';

describe('GET /events', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [EventsModule],
    }).compile();
    app = module.createNestApplication({
      logger: false,
      forceCloseConnections: true,
    });
    await app.listen(0, '127.0.0.1');
  });

  afterEach(() => app.close());

  it('sends what changed, as it happens', async () => {
    const url = await app.getUrl();
    const { eventsUrl } = new DaemonClient(() => ({ url }));
    const response = await fetch(eventsUrl);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    app.get(EventsService).emit(DaemonEvent.HealthChecks);
    let received = '';
    for await (const chunk of response.body!) {
      received += Buffer.from(chunk).toString();
      if (received.includes('data:')) break;
    }
    expect(received).toContain('data: health-checks\n\n');
  });
});
