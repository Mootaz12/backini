/** How often the daemon checks the databases and tells its clients. */
export const HEALTH_CHECK_INTERVAL_MS = 30_000;

/** Longer without a message, and the daemon counts as frozen. */
export const DAEMON_MAX_SILENCE_MS = 3 * HEALTH_CHECK_INTERVAL_MS;

export const DAEMON_RECONNECT_MS = 3000;

export const DAEMON_READ_TIMEOUT_MS = 5000;

/** For the daemon to reach a database, then for its answer. */
export const DATABASE_TIMEOUT_MS = 5000;

/** Saving can wait 4 times DATABASE_TIMEOUT_MS: with SSL, then without. */
export const DAEMON_WRITE_TIMEOUT_MS = 6 * DATABASE_TIMEOUT_MS;

/** A server silent for longer during a backup counts as frozen. */
export const DUMP_MAX_SILENCE_MS = 10 * 60_000;

/** For the daemon to download the tool that backs up a server. */
export const TOOL_DOWNLOAD_TIMEOUT_MS = 2 * 60_000;

/** How late a scheduled backup can start. */
export const SCHEDULE_CHECK_INTERVAL_MS = 10_000;

/** For Podman to list what it has. */
export const PODMAN_TIMEOUT_MS = 10_000;
