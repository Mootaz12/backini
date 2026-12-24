import { HttpStatus } from '@nestjs/common';
import {
  ERRORS,
  type ErrorCode,
  type ErrorEntry,
} from '@backup-manager/shared';
import { ServiceException } from '@backup-manager/nest-shared';

export class DatabaseNotFoundException extends ServiceException {
  constructor(id: string) {
    super(ERRORS.Database.NOT_FOUND, HttpStatus.NOT_FOUND, id);
  }
}

export class DatabaseNameTakenException extends ServiceException {
  constructor(name: string) {
    super(ERRORS.Database.NAME_TAKEN, HttpStatus.CONFLICT, name);
  }
}

/** The daemon could not log in to a database to back up. */
export class DatabaseConnectionException extends ServiceException {
  constructor(error: ErrorEntry<ErrorCode>, detail?: string) {
    super(error, HttpStatus.UNPROCESSABLE_ENTITY, detail);
  }
}
