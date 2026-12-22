/** A failed daemon call; `code` is the daemon's domain error code. */
export class DaemonError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'DaemonError';
    this.code = code;
  }
}
