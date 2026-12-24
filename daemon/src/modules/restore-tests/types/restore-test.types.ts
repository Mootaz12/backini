import type { Readable } from 'node:stream';
import type {
  BackupFileFormat,
  RestoreTestStatus,
} from '@backup-manager/shared';
import type { ConnectionTarget } from '@connections';

export interface RestoreTest {
  /** Names the container. */
  backupId: string;
  /** Where the backup comes from. */
  target: ConnectionTarget;
  format: BackupFileFormat;
  open: () => Readable;
  /** Of the last test that passed. */
  lastImage?: string;
}

export interface RestoreAttempt {
  /** Those tried, this one last. */
  images: string[];
  /** What it was restored in. */
  place: string;
  /** False when the server could not even start. */
  isReady: boolean;
  /** Null when everything was restored. */
  error: string | null;
}

export interface RestoreTestResult {
  restoreTest: RestoreTestStatus;
  /** The image it was restored in, or why it was not. */
  restoreTestNote: string;
  /** Those tried, the last one gave the result; null if none. */
  restoreTestImages: string[] | null;
}
