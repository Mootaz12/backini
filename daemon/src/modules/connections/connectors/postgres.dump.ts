import { spawn } from 'node:child_process';
import {
  type BackupFileFormat,
  DUMP_MAX_SILENCE_MS,
  ERRORS,
  formatDuration,
} from '@backup-manager/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import {
  MAX_ERROR_LENGTH,
  PG_DUMP_ARGS,
  PG_DUMP_FORMATS,
} from '@connections/constants/postgres.constants';
import { toEnvironment } from '@connections/helpers/postgres-environment.helper';
import { toDumpException } from '@connections/helpers/postgres-error.helper';
import type { ConnectionTarget } from '@connections/types/connection.types';
import type { PostgresTool } from '@connections/types/postgres-tool.types';

/** What creates the database's content again. */
export async function* dumpPostgres(
  target: ConnectionTarget,
  format: BackupFileFormat,
  tool: PostgresTool,
  signal?: AbortSignal,
  maxSilenceMs = DUMP_MAX_SILENCE_MS,
): AsyncGenerator<Buffer> {
  const args = [...PG_DUMP_ARGS, `--format=${PG_DUMP_FORMATS[format]}`];
  const child = spawn(tool.path, args, {
    env: toEnvironment(target, tool),
    stdio: ['ignore', 'pipe', 'pipe'],
    signal,
    // On SIGTERM it would first try to reach a server that may be frozen.
    killSignal: 'SIGKILL',
  });
  let startError: NodeJS.ErrnoException | undefined;
  let messages = '';
  child.stderr.setEncoding('utf8').on('data', (text: string) => {
    messages = (messages + text).slice(-MAX_ERROR_LENGTH);
  });
  const exitCode = new Promise<number | null>((resolve) => {
    child.once('close', resolve);
    child.once('error', (error) => {
      startError = error;
      resolve(null);
    });
  });
  let isStalled = false;
  const waitForData = () =>
    setTimeout(() => {
      isStalled = true;
      child.kill('SIGKILL');
    }, maxSilenceMs);
  let silence = waitForData();
  try {
    for await (const chunk of child.stdout) {
      // Writing it can take long: only the server's silence counts.
      clearTimeout(silence);
      yield chunk as Buffer;
      silence = waitForData();
    }
    if ((await exitCode) === 0) return;
    throw isStalled
      ? new BackupFailedException(
          ERRORS.Backup.STALLED,
          formatDuration(maxSilenceMs),
        )
      : toDumpException(messages, startError);
  } finally {
    clearTimeout(silence);
    // Still running when the backup could not be written.
    child.kill('SIGKILL');
  }
}
