import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backini/shared';
import { ServiceException } from '@backini/nest-shared';

export class RequestNotLocalException extends ServiceException {
  constructor(detail: string) {
    super(ERRORS.General.REQUEST_NOT_LOCAL, HttpStatus.FORBIDDEN, detail);
  }
}

export class ClientUnknownException extends ServiceException {
  constructor() {
    super(ERRORS.General.CLIENT_UNKNOWN, HttpStatus.UNAUTHORIZED);
  }
}

export class AdminOnlyException extends ServiceException {
  constructor() {
    super(ERRORS.General.ADMIN_ONLY, HttpStatus.FORBIDDEN);
  }
}
