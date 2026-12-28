import { spawn } from 'node:child_process';
import { ERRORS, formatDuration } from '@backini/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { MAX_ERROR_LENGTH } from '@connections/constants/tools.constants';
import type { ToolCommand } from '@connections/types/tool.types';

/** What a backup tool writes; fails if it does, or says nothing. */
export async function* readTool({
  path,
  args,
  environment,
  input,
  signal,
  maxSilenceMs,
  toException,
}: ToolCommand): AsyncGenerator<Buffer> {
  const child = spawn(path, args, {
    env: environment,
    stdio: ['pipe', 'pipe', 'pipe'],
    signal,
    // On SIGTERM it would first try to reach a server that may be frozen.
    killSignal: 'SIGKILL',
  });
  let startError: NodeJS.ErrnoException | undefined;
  let messages = '';
  // It can end before it has read all: its own message says why.
  child.stdin.on('error', () => undefined).end(input);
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
      : toException(messages, startError);
  } finally {
    clearTimeout(silence);
    // Still running when the backup could not be written.
    child.kill('SIGKILL');
  }
}
