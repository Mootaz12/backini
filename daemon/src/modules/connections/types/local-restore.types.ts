import type { Readable } from 'node:stream';
import type { BackupFileFormat } from '@backini/shared';

/** For the databases that need no server. */
export interface LocalRestore {
  /** Restores in a throwaway copy; gives what read it. */
  restore: (
    format: BackupFileFormat,
    content: Readable,
    signal: AbortSignal,
  ) => Promise<string>;
  /** Errors about what is missing here, not about the backup. */
  notComparable: RegExp;
}
