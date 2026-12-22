import type { ErrorCode, ErrorEntry } from '@backup-manager/shared';

/**
 * Base of every domain exception a service throws. HttpExceptionFilter turns
 * it into the HTTP answer: `httpStatusCode`, and `code` as `ErrorCode`.
 * The message is the catalogue's English text, then `detail` if given.
 */
export class ServiceException extends Error {
  public readonly code: ErrorCode;

  constructor(
    error: ErrorEntry<ErrorCode>,
    public readonly httpStatusCode: number,
    detail?: string,
  ) {
    super(
      detail === undefined ? error.langs.en : `${error.langs.en}: ${detail}`,
    );
    this.code = error.code;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
