import { Command } from 'commander';
import {
  DEFAULT_DAEMON_URL,
  formatFingerprint,
  toAddress,
} from '@backup-manager/shared';
import { DaemonError } from '@backup-manager/shared/client';
import {
  createIdentity,
  identityFingerprint,
  type JoinedDaemon,
  joinDaemon,
  moveDaemon,
} from '@backup-manager/shared/node';
import {
  connectionPath,
  readJoined,
  saveJoined,
} from '../helpers/connection.helper';
import { readPassword } from '../helpers/password.helper';

/** With a token, a key that can't be read is replaced. */
function readUsable(): JoinedDaemon | undefined {
  try {
    return readJoined();
  } catch {
    return undefined;
  }
}

export function connectCommand(): Command {
  return new Command('connect')
    .argument('[address]', 'of the daemon', toAddress(DEFAULT_DAEMON_URL))
    .description(
      'Connect to a daemon with a token; without one, change the address of the same daemon',
    )
    .action(async (address: string) => {
      const token = (await readPassword('Token:')).trim();
      const former = token ? readUsable() : readJoined();
      if (!token && !former) {
        throw new DaemonError(
          'A token is needed. On the computer of the daemon, run: backini token "My laptop"',
        );
      }
      const joined =
        former && !token
          ? await moveDaemon(address, former)
          : await joinDaemon(
              address,
              token,
              former?.identity ?? (await createIdentity()),
            );
      const isInKeyring = saveJoined(joined);
      const own = identityFingerprint(joined.identity);
      console.log(`Connected to ${toAddress(joined.url)}`);
      console.log(`Daemon:   ${formatFingerprint(joined.fingerprint)}`);
      console.log(`This CLI: ${formatFingerprint(own)}`);
      if (!isInKeyring) {
        console.log(
          `No system keyring here: the key is in ${connectionPath()}, readable only by you.`,
        );
      }
    });
}
