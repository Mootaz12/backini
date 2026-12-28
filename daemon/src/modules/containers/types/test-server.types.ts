import type { BackupFileFormat } from '@backini/shared';

/** A container like a server, to restore its backups in. */
export interface TestServer {
  /** The closest version first; the others if it does not exist. */
  images: string[];
  /** Larger ones, for the backups that need them. */
  fullImages: string[];
  /** Errors of the backups that do. */
  fullImageNeeded: RegExp;
  environment: Record<string, string>;
  /** Who the commands run as, not root: a backup can hold commands. */
  user: string;
  /** Instead of the one of the image. */
  entrypoint?: string;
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
