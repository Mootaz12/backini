import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backini/shared';
import { ServiceException } from '@backini/nest-shared';

export class ClientNotFoundException extends ServiceException {
  constructor(id: string) {
    super(ERRORS.Client.NOT_FOUND, HttpStatus.NOT_FOUND, id);
  }
}

export class ClientNameTakenException extends ServiceException {
  constructor(name: string) {
    super(ERRORS.Client.NAME_TAKEN, HttpStatus.CONFLICT, name);
  }
}

export class ClientInUseException extends ServiceException {
  constructor() {
    super(ERRORS.Client.IN_USE, HttpStatus.CONFLICT);
  }
}

export class TokenInvalidException extends ServiceException {
  constructor() {
    super(ERRORS.Client.TOKEN_INVALID, HttpStatus.UNAUTHORIZED);
  }
}

export class TokenExpiredException extends ServiceException {
  constructor() {
    super(ERRORS.Client.TOKEN_EXPIRED, HttpStatus.UNAUTHORIZED);
  }
}
