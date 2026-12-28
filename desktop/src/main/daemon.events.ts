import { EventSource } from 'eventsource';
import {
  DAEMON_MAX_SILENCE_MS,
  DAEMON_RECONNECT_MS,
  type DaemonConnection,
  DaemonEvent,
} from '@backup-manager/shared';

/** Reports changes, all when it comes or goes; returns a reconnect. */
export function watchDaemon(
  /** None until a daemon is joined. */
  getStream: () => DaemonConnection | undefined,
  onEvent: (event: DaemonEvent) => void,
): () => void {
  let isConnected = false;
  let source: EventSource | undefined;
  let reconnection: NodeJS.Timeout | undefined;

  const setConnected = (value: boolean) => {
    if (value === isConnected) return;
    isConnected = value;
    for (const event of Object.values(DaemonEvent)) onEvent(event);
  };

  const connect = () => {
    const stream = getStream();
    source = undefined;
    if (!stream) return;
    const opened = new EventSource(stream.url, { fetch: stream.fetch });
    source = opened;
    const reconnectIn = (delay: number) => {
      clearTimeout(reconnection);
      reconnection = setTimeout(() => {
        opened.close();
        setConnected(false);
        connect();
      }, delay);
    };
    reconnectIn(DAEMON_MAX_SILENCE_MS);
    opened.onopen = () => {
      reconnectIn(DAEMON_MAX_SILENCE_MS);
      setConnected(true);
    };
    opened.onmessage = ({ data }) => {
      reconnectIn(DAEMON_MAX_SILENCE_MS);
      onEvent(data as DaemonEvent);
    };
    opened.onerror = () => {
      setConnected(false);
      // It retries a lost connection by itself, but not a refused one.
      if (opened.readyState === opened.CLOSED) reconnectIn(DAEMON_RECONNECT_MS);
    };
  };
  connect();

  return () => {
    clearTimeout(reconnection);
    source?.close();
    isConnected = false;
    connect();
  };
}
