import type { Readable } from 'node:stream';
import type { BackupFileFormat } from '@backup-manager/shared';

/** A container like a server, to restore its backups in. */
export interface TestServer {
  /** The closest version first; the others if it does not exist. */
  images: string[];
  /** Larger ones, for the backups that need them. */
  fullImages: string[];
  /** Errors of the backups that do. */
  fullImageNeeded: RegExp;
  environment: Record<string, string>;
  /** Arguments of the server. */
  args: string[];
  /** Commands in the container. */
  isReady: string[];
  prepare: { command: string[]; input: string };
  /** They read the backup from their input. */
  restore: Record<BackupFileFormat, string[]>;
  /** Errors about what this server lacks, not about the backup. */
  notComparable: RegExp;
}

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
