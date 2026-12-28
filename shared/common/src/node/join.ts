import { toDaemonUrl } from '../daemon/daemon.url';
import { DaemonClient, DaemonError } from '../client';
import type { Identity } from './identity.types';
import { parseJoinToken } from './join-token';
import { createPinnedFetch } from './pinned-fetch';
import type { JoinedDaemon } from './saved-connection.types';

export const clientOf = (joined: JoinedDaemon): DaemonClient => {
  const fetch = createPinnedFetch(joined.identity, joined.fingerprint);
  return new DaemonClient(() => ({ url: joined.url, fetch }));
};

/** Resolves once the daemon knows this client; the token is then used up. */
export async function joinDaemon(
  address: string,
  token: string,
  identity: Identity,
): Promise<JoinedDaemon> {
  const url = parseAddress(address);
  const parsed = parseJoinToken(token);
  if (!parsed)
    throw new DaemonError('This is not a whole token: copy it again');
  const joined = { url, fingerprint: parsed.fingerprint, identity };
  await clientOf(joined).join({ secret: parsed.secret });
  return joined;
}

/** The same daemon, at another address. */
export async function moveDaemon(
  address: string,
  joined: JoinedDaemon,
): Promise<JoinedDaemon> {
  const moved = { ...joined, url: parseAddress(address) };
  await clientOf(moved).listTags();
  return moved;
}

function parseAddress(address: string): string {
  const url = toDaemonUrl(address);
  if (!url) throw new DaemonError('Enter an address like 192.168.1.20:4310');
  return url;
}
