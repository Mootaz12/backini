import type {
  BackupFormat,
  DatabaseEngine,
  SslMode,
} from '@backup-manager/shared';

/** How to reach a database, with its password in clear. */
export interface ConnectionTarget {
  engine: DatabaseEngine;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  password: string | null;
  sslMode: SslMode;
}

/** What each engine implements. */
export interface DatabaseConnector {
  /** The server's version; throws DatabaseConnectionException on failure. */
  test(target: ConnectionTarget): Promise<string>;

  /** The backup's content; fails if any is missing, or on `signal`. */
  dump(
    target: ConnectionTarget,
    format: BackupFormat,
    signal: AbortSignal,
  ): AsyncIterable<Buffer>;
}
