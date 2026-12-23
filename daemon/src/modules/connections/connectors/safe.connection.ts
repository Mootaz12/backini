import type { Duplex } from 'node:stream';
import { Connection } from 'pg';

/** Used by pg, but missing from its types. */
declare module 'pg' {
  interface Connection {
    attachListeners(stream: Duplex): void;
  }
  interface ClientConfig {
    connection?: Connection;
  }
}

/**
 * Fails on a reply pg can't read, instead of stopping the daemon.
 * To delete once fixed in pg: brianc/node-postgres#3842.
 */
export class SafeConnection extends Connection {
  override attachListeners(stream: Duplex): void {
    const others = stream.listeners('data');
    super.attachListeners(stream);
    for (const read of stream.listeners('data')) {
      if (others.includes(read)) continue;
      stream.off('data', read as (data: Buffer) => void);
      stream.on('data', (data: Buffer) => {
        try {
          read(data);
        } catch (error) {
          stream.destroy(error as Error);
        }
      });
    }
  }
}
