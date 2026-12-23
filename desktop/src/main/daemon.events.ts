import { EventSource } from 'eventsource';
import { DaemonEvent } from '@backup-manager/shared';

const RECONNECT_MS = 3000;

/** Reports what changes; everything, when the daemon comes or goes. */
export function watchDaemon(
  url: string,
  onEvent: (event: DaemonEvent) => void,
): void {
  let isConnected = false;

  const setConnected = (value: boolean) => {
    if (value === isConnected) return;
    isConnected = value;
    for (const event of Object.values(DaemonEvent)) onEvent(event);
  };

  const connect = () => {
    const source = new EventSource(url);
    source.onopen = () => setConnected(true);
    source.onmessage = ({ data }) => onEvent(data as DaemonEvent);
    source.onerror = () => {
      setConnected(false);
      // It retries a lost connection by itself, but not a refused one.
      if (source.readyState === source.CLOSED) {
        setTimeout(connect, RECONNECT_MS);
      }
    };
  };
  connect();
}
