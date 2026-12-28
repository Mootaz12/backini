/** The end is kept: it says what stopped it. */
export const MAX_ERROR_LENGTH = 2000;

export const DUMP_CONTAINER_PREFIX = 'backini-dump-';

/** A user that owns nothing. */
export const NOBODY = '65534';

/** Only memory: the rest of the container can't be written to. */
export const LOGIN_FILE = '/dev/shm/login';

/** Written last: without it, some of the backup was lost. */
export const END_MARK = '\nbackini: complete\n';

/** Without a caller that can stop it. */
export const IMAGE_DOWNLOAD_TIMEOUT_MS = 30 * 60_000;
