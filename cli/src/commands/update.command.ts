import { Command } from 'commander';
import type { DaemonClient } from '@backup-manager/shared/client';
import {
  DEV_VERSION,
  findUpdate,
  installUpdate,
  seesLocalBackups,
} from '@backup-manager/shared/node';
import { runWithSudo } from '../helpers/root.helper';

export function updateCommand(version: string, daemon: DaemonClient): Command {
  return new Command('update')
    .description('Install the last version of the app, the CLI and the daemon')
    .action(async () => {
      if (version === DEV_VERSION) {
        console.log('This runs from the code: update it with git.');
        return;
      }
      const update = await findUpdate(version);
      if (!update) {
        console.log(`${version} is the last version.`);
        return;
      }
      if (!(await seesLocalBackups(daemon))) {
        console.error(
          'Warning: a backup made by the daemon of this computer would be interrupted. Press Ctrl+C to stop.',
        );
      }
      console.log(`Downloading ${update.version}…`);
      await installUpdate(update, daemon, runWithSudo);
      console.log(`Updated to ${update.version}. Open the app again.`);
    });
}
