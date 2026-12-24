import type { Readable } from 'node:stream';

export interface StoredFile {
  /** Where it is, for people and for the other calls: a path or a URL. */
  location: string;
  sizeBytes: number;
}

/** Where the backups go; every kind of storage implements it. */
export abstract class BackupStorage {
  /** Its own, for the databases without a chosen one. */
  abstract readonly defaultFolder: string;

  /** Throws unless backups can be saved in a folder the user chose. */
  abstract checkFolder(folder: string): Promise<void>;

  /** Keeps nothing if `content` fails; a null folder is its own. */
  abstract save(
    name: string,
    content: AsyncIterable<Buffer>,
    folder: string | null,
  ): Promise<StoredFile>;

  abstract open(location: string): Readable;

  /** Does nothing without the file, but throws without its folder. */
  abstract remove(location: string): Promise<void>;

  /** Removes what a `save` cut off by a crash left behind. */
  abstract removeUnfinished(folder: string | null): Promise<void>;
}
