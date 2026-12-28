export const CONTAINER_PREFIX = 'backini-restore-';

/** The download included. The next tests wait for it. */
export const TEST_TIMEOUT_MS = 6 * 3_600_000;

/** Of what is recorded: the start, then the end. */
export const MAX_NOTE_LENGTH = 1000;

/** The container stopped, or is gone. */
export const CONTAINER_LOST =
  /was killed \(exit \d+\)|no such container|container state improper|container has already been removed/i;
