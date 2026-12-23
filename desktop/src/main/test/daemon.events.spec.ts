import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { EventSource } from 'eventsource';
import { DaemonEvent } from '@backup-manager/shared';
import { watchDaemon } from '../daemon.events';

jest.mock('eventsource', () => ({ EventSource: jest.fn() }));

const CLOSED = 2;
const EVERYTHING = Object.values(DaemonEvent).map((event) => [event]);

describe('watchDaemon', () => {
  const onEvent = jest.fn();
  let source: jest.MockedObject<EventSource> & { readyState: number };

  beforeEach(() => {
    jest.useFakeTimers();
    onEvent.mockReset();
    jest.mocked(EventSource).mockReset();
    jest.mocked(EventSource).mockImplementation(() => {
      source = { CLOSED, readyState: 0 } as unknown as typeof source;
      return source;
    });
    watchDaemon('http://daemon/events', onEvent);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const open = () => source.onopen?.({} as Event);
  const fail = () => source.onerror?.({} as never);

  it('passes on what changed', () => {
    source.onmessage?.({ data: 'databases' } as MessageEvent);
    expect(onEvent.mock.calls).toEqual([[DaemonEvent.Databases]]);
  });

  it('reports everything once when the daemon comes, and when it goes', () => {
    fail();
    expect(onEvent).not.toHaveBeenCalled();
    open();
    expect(onEvent.mock.calls).toEqual(EVERYTHING);
    onEvent.mockReset();
    fail();
    fail();
    expect(onEvent.mock.calls).toEqual(EVERYTHING);
  });

  it('connects again when refused', () => {
    fail();
    jest.runAllTimers();
    expect(EventSource).toHaveBeenCalledTimes(1);
    source.readyState = CLOSED;
    fail();
    jest.runAllTimers();
    expect(EventSource).toHaveBeenCalledTimes(2);
  });
});
