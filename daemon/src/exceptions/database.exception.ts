import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backup-manager/shared';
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
