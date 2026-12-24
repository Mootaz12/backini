import type { Readable } from 'node:stream';

export interface StoredFile {
  /** Where it is, for people and for the other calls: a path or a URL. */
  location: string;
  sizeBytes: number;
}

/** Where the backups go; every kind of storage implements it. */
export abstract class BackupStorage {
  /** Keeps nothing if `content` fails; never replaces another file. */
  abstract save(
    name: string,
    content: AsyncIterable<Buffer>,
  ): Promise<StoredFile>;

  abstract open(location: string): Readable;

  /** Does nothing when the file is already gone. */
  abstract delete(location: string): Promise<void>;

  /** Removes what a `save` cut off by a crash left behind. */
  abstract deleteUnfinished(): Promise<void>;
}
