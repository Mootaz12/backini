import {
  DEFAULT_DAEMON_URL,
  type DaemonConnection,
} from '@backup-manager/shared';
import { DaemonError } from '@backup-manager/shared/client';
import {
  createIdentity,
  createPinnedFetch,
  identityFingerprint,
  joinDaemon,
  type JoinedDaemon,
  moveDaemon,
  readConnection,
  saveConnection,
} from '@backup-manager/shared/node';
import type { ConnectionInfo, ConnectionInput } from '../bridge/bridge.types';
import { refuseToSend } from './connection.helpers';
import { protectIdentity, readIdentity } from './identity.protection';

/** The daemon the app uses, once it has joined one. */
export class Connection {
  private joined?: JoinedDaemon;
  private current: DaemonConnection;
  private isKeyUnreadable = false;

  constructor(
    private readonly file: string,
    private readonly onChange: () => void,
  ) {
    const saved = readConnection(file);
    const identity = readIdentity(saved?.identity);
    this.current = {
      url: saved?.url ?? DEFAULT_DAEMON_URL,
      fetch: refuseToSend,
    };
    if (saved && identity) this.use({ ...saved, identity });
    else this.isKeyUnreadable = Boolean(saved);
  }

  get isJoined(): boolean {
    return Boolean(this.joined);
  }

  /** Says which daemon it is, whatever its address. */
  get daemonFingerprint(): string | undefined {
    return this.joined?.fingerprint;
  }

  get(): DaemonConnection {
    return this.current;
  }

  /** For the pages, which never get the key. */
  describe(): ConnectionInfo {
    return {
      url: this.current.url,
      isJoined: this.isJoined,
      ...(this.isKeyUnreadable && { isKeyUnreadable: true }),
      daemonFingerprint: this.daemonFingerprint,
      clientFingerprint:
        this.joined && identityFingerprint(this.joined.identity),
    };
  }

  /** Throws, and keeps the former one, when the new one does not work. */
  async change({ address, token }: ConnectionInput): Promise<ConnectionInfo> {
    const former = this.joined;
    const next = await this.reach(address, token.trim());
    saveConnection(this.file, {
      url: next.url,
      fingerprint: next.fingerprint,
      identity: protectIdentity(next.identity),
    });
    if (!token.trim() && next.url === former?.url) return this.describe();
    this.use(next);
    this.onChange();
    return this.describe();
  }

  private async reach(address: string, token: string): Promise<JoinedDaemon> {
    if (token) {
      const identity = this.joined?.identity ?? (await createIdentity());
      return joinDaemon(address, token, identity);
    }
    if (this.joined) return moveDaemon(address, this.joined);
    throw new DaemonError('Enter the token that the daemon gave you');
  }

  private use(joined: JoinedDaemon): void {
    this.joined = joined;
    this.isKeyUnreadable = false;
    this.current = {
      url: joined.url,
      fetch: createPinnedFetch(joined.identity, joined.fingerprint),
    };
  }
}
