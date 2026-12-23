import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backup-manager/shared';
import { ServiceException } from '@backup-manager/nest-shared';

export class TagNotFoundException extends ServiceException {
  constructor(id: string) {
    super(ERRORS.Tag.NOT_FOUND, HttpStatus.NOT_FOUND, id);
  }
}

export class TagNameTakenException extends ServiceException {
  constructor(name: string) {
    super(ERRORS.Tag.NAME_TAKEN, HttpStatus.CONFLICT, name);
  }
}

export class TagInUseException extends ServiceException {
  constructor(databaseNames: string[]) {
    super(ERRORS.Tag.IN_USE, HttpStatus.CONFLICT, databaseNames.join(', '));
  }
}
