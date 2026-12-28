import type { TLSSocket } from 'node:tls';
import { Agent, buildConnector, fetch as undiciFetch } from 'undici';
import { DaemonError } from '../client';
import { fingerprintOf } from './identity';
import type { Identity } from './identity.types';

/** Shows who the client is, and sends nothing to another daemon. */
export function createPinnedFetch(
  identity: Identity,
  daemonFingerprint: string,
): typeof fetch {
  const connect = buildConnector({
    ...identity,
    // No authority signed it: its fingerprint is checked below.
    rejectUnauthorized: false,
    // A resumed session has no certificate to check.
    maxCachedSessions: 0,
  });
  const dispatcher = new Agent({
    connect: (options, callback) =>
      connect(options, (error, socket) => {
        if (error) return callback(error, null);
        const certificate = (socket as TLSSocket).getPeerX509Certificate?.();
        if (certificate && fingerprintOf(certificate) === daemonFingerprint) {
          return callback(null, socket);
        }
        socket?.destroy();
        callback(
          new DaemonError(
            'This is not the daemon this client joined: its key is another one. If you replaced the daemon, connect with a new token.',
          ),
          null,
        );
      }),
  });
  return ((url: string, init?: object) =>
    undiciFetch(url, { ...init, dispatcher })) as unknown as typeof fetch;
}
