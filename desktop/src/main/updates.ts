import { execFile } from 'node:child_process';
import { app } from 'electron';
import { type DaemonClient, DaemonError } from '@backup-manager/shared/client';
import {
  DEV_VERSION,
  findUpdate,
  installUpdate,
} from '@backup-manager/shared/node';
import { PASSWORD_NOT_GIVEN } from './updates.constants';

/** Shows the system's own password window. */
export const runWithPkexec = (command: string[]): Promise<void> =>
  new Promise((resolve, reject) => {
    execFile('pkexec', command, (error, _stdout, stderr) => {
      if (!error) return resolve();
      const reason =
        error.code === PASSWORD_NOT_GIVEN
          ? 'the password was not given'
          : stderr.trim().split('\n').at(-1) || error.message;
      reject(new DaemonError(`The update was not installed: ${reason}`));
    });
  });

const currentVersion = (): string =>
  app.isPackaged ? app.getVersion() : DEV_VERSION;

/** The version that can be installed, if any. */
export const findNewVersion = async (): Promise<string | null> =>
  (await findUpdate(currentVersion()))?.version ?? null;

/** Then the app starts again, as the new version. */
export async function updateApp(daemon: DaemonClient): Promise<void> {
  const update = await findUpdate(currentVersion());
  if (!update) throw new DaemonError('This update is no longer available');
  await installUpdate(update, daemon, runWithPkexec);
  app.relaunch();
  app.quit();
}
