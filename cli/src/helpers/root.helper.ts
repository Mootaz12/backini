import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DaemonError } from '@backup-manager/shared/client';

/** Asks for the password in the terminal when needed. */
export async function runWithSudo(command: string[]): Promise<void> {
  const child = spawn('sudo', command, { stdio: 'inherit' });
  const [code] = (await once(child, 'close')) as [number | null];
  if (code !== 0) throw new DaemonError('The update was not installed');
}
