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

/** A backup tool only reads the network, and writes its output. */
export const TOOL_SECURITY_OPTIONS = [
  '--read-only',
  '--cap-drop=all',
  '--security-opt',
  'no-new-privileges',
];

/** Podman's 64 MB is too little to build indexes in parallel. */
export const SHARED_MEMORY = '1g';

/** A slow disk can take a minute and a half. */
export const READY_TIMEOUT_MS = 5 * 60_000;

export const READY_CHECK_MS = 300;

/** Of a big database's files too. */
export const REMOVE_TIMEOUT_MS = 60_000;

/** The end is kept: it says what stopped it. */
export const MAX_MESSAGE_LENGTH = 100_000;

/** Exit codes from here on are those of signals. */
export const KILLED = 128;

/** Errors of the input of a command that ended before its end. */
export const STOPPED_READING = ['EPIPE', 'ERR_STREAM_PREMATURE_CLOSE'];
