import {
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  MINUTE_FORMAT,
} from '@backup-manager/shared';

/** The dates that can be typed. */
export const DATE_INPUT_FORMATS = [
  DATE_FORMAT,
  MINUTE_FORMAT,
  `${DATE_FORMAT}THH:mm`,
  DATE_TIME_FORMAT,
];

export const TIME_INPUT_FORMATS = ['YYYY-MM-DD HH:mm', 'YYYY-MM-DD H:mm'];

export const BACKUP_POLL_MS = 500;

export const DATABASE_HELP =
  'database to back up; for sqlite, the full path of its file';

export const BACKUP_FOLDER_HELP =
  "existing folder for its backups, as a full path; '' for the daemon's own";
