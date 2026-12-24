import {
  BackupStatus,
  ERRORS,
  RestoreTestStatus,
} from '@backup-manager/shared';

/** Leaves room for the rest in the 255 bytes of a file name. */
export const MAX_HOST_LENGTH = 100;

/** The same, for the name of a database file. */
export const MAX_FILE_LENGTH = 45;

/** In the names of the backups of a file. */
export const FILE_HOST = 'localhost';

/** A file name can't hold a slash or a control character. */
// eslint-disable-next-line no-control-regex
export const UNSAFE_CHARACTERS = /[/\\\x00-\x1f]/g;

export const NAME_DATE_FORMAT = 'YYYY-MM-DD_HH:mm';

export const INTERRUPTED = {
  status: BackupStatus.Failed,
  error: ERRORS.Backup.INTERRUPTED.langs.en,
} as const;

export const TEST_INTERRUPTED = {
  restoreTest: RestoreTestStatus.Skipped,
  restoreTestNote: ERRORS.Backup.TEST_INTERRUPTED.langs.en,
} as const;

/** The backups of each run that has one updated since `:since`. */
export const CHANGED_RUNS = `
  SELECT own.id FROM backups own
  JOIN backups changed
    ON changed.database_id = own.database_id
    AND changed.created_at = own.created_at
  WHERE changed.updated_at >= datetime(:since)`;
