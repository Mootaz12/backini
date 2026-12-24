import { ERRORS } from '@backup-manager/shared';
import type { SqliteErrorKind } from '@connections/types/sqlite.types';

export const SQLITE_TOOL = 'Built in';

/** Private folder of a copy, while it is backed up or restored. */
export const TEMPORARY_FOLDER = 'backup-manager-';

/** For another program to let go of the file. */
export const LOCK_TIMEOUT_MS = 30_000;

/** Shorter, as a health check waits for it. */
export const TEST_LOCK_TIMEOUT_MS = 4000;

/** By what SQLite says; the first that matches. */
export const SQLITE_ERRORS: SqliteErrorKind[] = [
  { message: /not a database/, error: ERRORS.Database.NOT_SQLITE },
  { message: /./s, error: ERRORS.Database.FILE_UNAVAILABLE },
];

/** What another program adds to SQLite, or a full disk or memory. */
export const SQLITE_NOT_COMPARABLE =
  /no such (module|function|collation sequence)|no space left on device|quota exceeded|disk is full|out of memory/i;
