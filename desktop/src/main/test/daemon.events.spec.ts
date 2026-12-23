import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { EventSource } from 'eventsource';
import { DaemonEvent, HEALTH_CHECK_INTERVAL_MS } from '@backup-manager/shared';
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
      source = {
        CLOSED,
        readyState: 0,
        close: jest.fn(),
      } as unknown as typeof source;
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
    jest.advanceTimersByTime(3000);
    expect(EventSource).toHaveBeenCalledTimes(1);
    source.readyState = CLOSED;
    fail();
    jest.advanceTimersByTime(3000);
    expect(EventSource).toHaveBeenCalledTimes(2);
  });

  it('counts a long silence as the daemon being gone', () => {
    open();
    for (let round = 0; round < 5; round++) {
      jest.advanceTimersByTime(HEALTH_CHECK_INTERVAL_MS);
      source.onmessage?.({ data: 'health-checks' } as MessageEvent);
    }
    expect(EventSource).toHaveBeenCalledTimes(1);
    onEvent.mockReset();
    const silent = source;
    jest.advanceTimersByTime(3 * HEALTH_CHECK_INTERVAL_MS);
    expect(silent.close).toHaveBeenCalled();
    expect(onEvent.mock.calls).toEqual(EVERYTHING);
    expect(EventSource).toHaveBeenCalledTimes(2);
    onEvent.mockReset();
    open();
    expect(onEvent.mock.calls).toEqual(EVERYTHING);
  });
});
