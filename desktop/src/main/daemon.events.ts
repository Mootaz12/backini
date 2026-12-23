import { EventSource } from 'eventsource';
import {
  DAEMON_MAX_SILENCE_MS,
  DAEMON_RECONNECT_MS,
  DaemonEvent,
} from '@backup-manager/shared';

/** Reports what changes; everything, when the daemon comes or goes. */
export function watchDaemon(
  url: string,
  onEvent: (event: DaemonEvent) => void,
): void {
  let isConnected = false;
  let reconnection: NodeJS.Timeout | undefined;

  const setConnected = (value: boolean) => {
    if (value === isConnected) return;
    isConnected = value;
    for (const event of Object.values(DaemonEvent)) onEvent(event);
  };

  const connect = () => {
    const source = new EventSource(url);
    const reconnectIn = (delay: number) => {
      clearTimeout(reconnection);
      reconnection = setTimeout(() => {
        source.close();
        setConnected(false);
        connect();
      }, delay);
    };
    reconnectIn(DAEMON_MAX_SILENCE_MS);
    source.onopen = () => {
      reconnectIn(DAEMON_MAX_SILENCE_MS);
      setConnected(true);
    };
    source.onmessage = ({ data }) => {
      reconnectIn(DAEMON_MAX_SILENCE_MS);
      onEvent(data as DaemonEvent);
    };
    source.onerror = () => {
      setConnected(false);
      // It retries a lost connection by itself, but not a refused one.
      if (source.readyState === source.CLOSED) reconnectIn(DAEMON_RECONNECT_MS);
    };
  };
  connect();
}
