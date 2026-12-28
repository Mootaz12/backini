import { ERRORS } from '@backup-manager/shared';

/** A failure of the main process; `code` is the daemon's, if any. */
export class BridgeError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'BridgeError';
    this.code = code;
  }
}

const hasCode = (error: Error | null, code: string): boolean =>
  error instanceof BridgeError && error.code === code;

export const isClientUnknown = (error: Error | null): boolean =>
  hasCode(error, ERRORS.General.CLIENT_UNKNOWN.code);

export const isAdminOnly = (error: Error | null): boolean =>
  hasCode(error, ERRORS.General.ADMIN_ONLY.code);
