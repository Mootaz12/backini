import { Injectable } from '@nestjs/common';
import { type Observable, Subject } from 'rxjs';
import type { DaemonEvent } from '@backup-manager/shared';

/** Tells the clients of GET /events what changed. */
@Injectable()
export class EventsService {
  private readonly events = new Subject<DaemonEvent>();

  emit(event: DaemonEvent): void {
    this.events.next(event);
  }

  stream(): Observable<DaemonEvent> {
    return this.events.asObservable();
  }
}
