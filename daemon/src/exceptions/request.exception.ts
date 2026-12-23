import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backup-manager/shared';
import { ServiceException } from '@backup-manager/nest-shared';

export class RequestNotLocalException extends ServiceException {
  constructor(detail: string) {
    super(ERRORS.General.REQUEST_NOT_LOCAL, HttpStatus.FORBIDDEN, detail);
  }
}
