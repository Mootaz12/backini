export const UNFINISHED = '.partial';

/** Exactly ours: a chosen folder holds other files. */
export const UNFINISHED_NAME =
  /^\.[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.partial$/;

/** Backups hold all the data: only the daemon's user reads them. */
export const FOLDER_MODE = 0o700;
export const FILE_MODE = 0o600;
