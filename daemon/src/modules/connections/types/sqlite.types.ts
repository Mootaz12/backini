import type { ErrorCode, ErrorEntry } from '@backup-manager/shared';

export interface SqliteErrorKind {
  message: RegExp;
  error: ErrorEntry<ErrorCode>;
}

export interface SqliteFile {
  path: string;
  /** How long it can be locked by another program. */
  lockTimeoutMs: number;
}

export interface SqliteCopy extends SqliteFile {
  copy: string;
}

export interface SqliteDump {
  /** The database's file. */
  path: string;
  /** The .sql file. */
  dump: string;
}

export interface SqliteColumn {
  name: string;
  type: string;
  /** Its place in the primary key; 0 when it is not in it. */
  pk: number;
  /** 0 unless generated or internal. */
  hidden: number;
}

export interface SqliteTable {
  name: string;
  /** WITHOUT ROWID. */
  wr: number;
}

export interface SqliteObject {
  name: string;
  sql: string;
}
