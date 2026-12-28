import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DaemonError } from '@backup-manager/shared/client';

/** The daemon of this computer: installed beside the CLI, or its code. */
function findDaemon(): { file: string; args: string[]; cwd?: string } {
  const installed = join(__dirname, '..', 'backup-manager-daemon');
  if (existsSync(installed)) return { file: installed, args: [] };
  const cwd = join(__dirname, '..', '..', 'daemon');
  const main = join(cwd, 'dist', 'main.js');
  if (existsSync(main)) return { file: process.execPath, args: [main], cwd };
  throw new DaemonError('There is no daemon on this computer');
}

/** It says itself what went wrong. */
export async function runDaemon(command: string[]): Promise<void> {
  const { file, args, cwd } = findDaemon();
  const child = spawn(file, [...args, ...command], { cwd, stdio: 'inherit' });
  const [code] = (await once(child, 'close')) as [number | null];
  process.exitCode = code ?? 1;
}
