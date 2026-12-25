export const PODMAN = 'podman';

/** Ubuntu's Podman searches no registry: names must say theirs. */
export const IMAGE_REGISTRY = 'docker.io/library/';

/** Only what the image needs to give its files to its own user. */
export const SECURITY_OPTIONS = [
  '--security-opt',
  'no-new-privileges',
  '--cap-drop=all',
  '--cap-add=CHOWN,DAC_OVERRIDE,SETGID,SETUID',
];

/** A backup can hold commands: they get the rights of the server. */
export const SERVER_USER = 'postgres';

export const CONTAINER_PREFIX = 'backup-manager-restore-';

/** Podman's 64 MB is too little to build indexes in parallel. */
export const SHARED_MEMORY = '1g';

/** The download included. The next tests wait for it. */
export const TEST_TIMEOUT_MS = 6 * 3_600_000;

export const READY_TIMEOUT_MS = 60_000;

export const READY_CHECK_MS = 300;

/** Of a big database's files too. */
export const REMOVE_TIMEOUT_MS = 60_000;

/** The end is kept: it says what stopped it. */
export const MAX_MESSAGE_LENGTH = 100_000;

/** Of what is recorded: the start, then the end. */
export const MAX_NOTE_LENGTH = 1000;

/** Exit codes from here on are those of signals. */
export const KILLED = 128;

/** The container stopped, or is gone. */
export const CONTAINER_LOST =
  /was killed \(exit \d+\)|no such container|container state improper|container has already been removed/i;

/** Errors of the input of a command that ended before its end. */
export const STOPPED_READING = ['EPIPE', 'ERR_STREAM_PREMATURE_CLOSE'];
