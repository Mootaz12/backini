import type {
  BackupFileFormat,
  DatabaseEngine,
  SslMode,
} from '@backini/shared';
import type { TestServer } from '@containers';
import type { LocalRestore } from '@connections/types/local-restore.types';

/** With its password in clear; for a file, only its path as the name. */
export interface ConnectionTarget {
  engine: DatabaseEngine;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  password: string | null;
  sslMode: SslMode;
}

export interface ServerVersion {
  /** As the server says it. */
  name: string;
  major: number;
}

/** What each engine implements. */
export interface DatabaseConnector {
  /** Throws DatabaseConnectionException on failure. */
  test(target: ConnectionTarget): Promise<ServerVersion>;

  /** Gets what backs up this version; gives its name. */
  prepareTool(server: ServerVersion): Promise<string>;

  /** The backup's content; fails if any is missing, or on `signal`. */
  dump(
    target: ConnectionTarget,
    format: BackupFileFormat,
    signal: AbortSignal,
  ): AsyncIterable<Buffer>;

  /** Of the official images of its servers, if any. */
  readonly imageRepository: string | null;

  /** Else the tool is the daemon's, or a download of its own. */
  readonly isToolInImage: boolean;

  /** What can restore the backups of this database. */
  describeRestore(target: ConnectionTarget): Promise<TestServer | LocalRestore>;
}
