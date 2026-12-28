import { homedir } from 'node:os';
import { join } from 'node:path';
import type { DaemonConnection } from '@backup-manager/shared';
import { DaemonError } from '@backup-manager/shared/client';
import {
  createPinnedFetch,
  type JoinedDaemon,
  parseIdentity,
  readConnection,
  saveConnection,
} from '@backup-manager/shared/node';
import { readKeyring, writeKeyring } from './keyring.helper';

export const connectionPath = (): string =>
  join(homedir(), '.config', 'backini', 'cli.json');

/** The daemon that this CLI joined, if any. */
export function readJoined(): JoinedDaemon | undefined {
  const saved = readConnection(connectionPath());
  if (!saved) return undefined;
  const identity = saved.identity ?? readKeyring();
  if (!identity) {
    throw new DaemonError(
      "The key of this CLI is in the system keyring, which can't be read here",
    );
  }
  try {
    return { ...saved, identity: parseIdentity(identity) };
  } catch {
    throw new DaemonError(
      'The key of this CLI is damaged. Run backini connect with a new token',
    );
  }
}

/** Whether the key is in the keyring, and not in the file. */
export function saveJoined({ identity, ...daemon }: JoinedDaemon): boolean {
  const text = JSON.stringify(identity);
  const isInKeyring = writeKeyring(text);
  saveConnection(connectionPath(), {
    ...daemon,
    identity: isInKeyring ? undefined : text,
  });
  return isInKeyring;
}

/** Read once, on the first request. */
export function lazyConnection(): () => DaemonConnection {
  let connection: DaemonConnection | undefined;
  return () => {
    if (connection) return connection;
    const joined = readJoined();
    if (!joined) {
      throw new DaemonError(
        'Not connected to a daemon yet. Run: backini connect',
      );
    }
    const { url, identity, fingerprint } = joined;
    connection = { url, fetch: createPinnedFetch(identity, fingerprint) };
    return connection;
  };
}
