import { execFileSync } from 'node:child_process';
import { KEYRING_ENTRY, KEYRING_TIMEOUT_MS } from './keyring.constants';

/** Undefined when there is no keyring here, or it stays locked. */
function secretTool(args: string[], input = ''): string | undefined {
  try {
    return execFileSync('secret-tool', args, {
      input,
      encoding: 'utf8',
      timeout: KEYRING_TIMEOUT_MS,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
  } catch {
    return undefined;
  }
}

export const readKeyring = (): string | undefined =>
  secretTool(['lookup', ...KEYRING_ENTRY]) || undefined;

/** Whether it was kept, checked by reading it back. */
export function writeKeyring(secret: string): boolean {
  const label = '--label=Backup Manager CLI';
  secretTool(['store', label, ...KEYRING_ENTRY], secret);
  return readKeyring() === secret;
}
