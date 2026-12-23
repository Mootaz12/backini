import { DATE_FORMAT, DATE_TIME_FORMAT } from '@backup-manager/shared';

/** The dates that can be typed. */
export const DATE_INPUT_FORMATS = [
  DATE_FORMAT,
  `${DATE_FORMAT} HH:mm`,
  `${DATE_FORMAT}THH:mm`,
  DATE_TIME_FORMAT,
];

export const BACKUP_POLL_MS = 500;
