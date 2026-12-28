import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { isBackupRunning } from '../backups/backups.outcome';
import { type DaemonClient, DaemonError } from '../client';
import { isLocalUrl } from '../daemon/daemon.url';
import {
  DEV_VERSION,
  INSTALL_SCRIPT,
  LATEST_RELEASE_URL,
  RELEASE_TIMEOUT_MS,
  UPDATE_DOWNLOAD_TIMEOUT_MS,
} from './updates.constants';
import { ReleaseSchema } from './updates.schemas';
import type { RunAsRoot, Update } from './updates.types';

const isNewer = (version: string, than: string): boolean =>
  version.localeCompare(than, 'en', { numeric: true }) > 0;

async function get(url: string, timeoutMs: number): Promise<Response> {
  const signal = AbortSignal.timeout(timeoutMs);
  const response = await fetch(url, { signal }).catch(() => undefined);
  if (response?.ok) return response;
  const reason = response ? `it answered ${response.status}` : 'no answer';
  throw new DaemonError(`Can't get the update from GitHub: ${reason}`);
}

/** The last release, when it is newer than `current`. */
export async function findUpdate(current: string): Promise<Update | undefined> {
  if (current === DEV_VERSION) return undefined;
  const response = await get(LATEST_RELEASE_URL, RELEASE_TIMEOUT_MS);
  const { data } = ReleaseSchema.safeParse(
    await response.json().catch(() => undefined),
  );
  if (!data) throw new DaemonError('Unexpected answer from GitHub');
  const version = data.tag_name.slice(1);
  const file = data.assets.find(({ name }) => name.endsWith('_amd64.deb'));
  if (!file || !isNewer(version, current)) return undefined;
  return {
    version,
    url: file.browser_download_url,
    sha256: file.digest.replace('sha256:', ''),
  };
}

/** Whether a backup that installing would interrupt can be seen. */
export async function seesLocalBackups(daemon: DaemonClient): Promise<boolean> {
  try {
    await daemon.listAllBackups();
    return isLocalUrl(daemon.baseUrl);
  } catch {
    return false;
  }
}

/** Installing restarts the daemon of this computer. */
async function checkNoBackupRuns(daemon: DaemonClient): Promise<void> {
  // The user was told when they can't be seen.
  const backups = await daemon.listAllBackups().catch(() => []);
  if (backups.some(isBackupRunning)) {
    throw new DaemonError('A backup is running. Update once it is done.');
  }
}

async function download({ url, sha256 }: Update, path: string): Promise<void> {
  const { body } = await get(url, UPDATE_DOWNLOAD_TIMEOUT_MS);
  const hash = createHash('sha256');
  const saved = pipeline(
    Readable.fromWeb(body as ReadableStream<Uint8Array>),
    async function* (chunks: AsyncIterable<Uint8Array>) {
      for await (const chunk of chunks) {
        hash.update(chunk);
        yield chunk;
      }
    },
    createWriteStream(path),
  );
  await saved.catch((error: Error) => {
    throw new DaemonError(`The download stopped: ${error.message}`);
  });
  if (hash.digest('hex') !== sha256) {
    throw new DaemonError('The downloaded update is damaged. Try again.');
  }
}

/** Resolves once installed, with the daemon restarted. */
export async function installUpdate(
  update: Update,
  daemon: DaemonClient,
  runAsRoot: RunAsRoot,
): Promise<void> {
  await checkNoBackupRuns(daemon);
  const folder = await mkdtemp(join(tmpdir(), 'backini-update-'));
  try {
    const path = join(folder, `backini_${update.version}_amd64.deb`);
    await download(update, path);
    // One can have started during the download.
    await checkNoBackupRuns(daemon);
    await runAsRoot(['sh', '-c', INSTALL_SCRIPT, 'sh', path, update.sha256]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
