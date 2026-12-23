import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backup-manager/shared';
import { ServiceException } from '@backup-manager/nest-shared';

export class ScheduleNotFoundException extends ServiceException {
  constructor(databaseId: string) {
    super(ERRORS.Schedule.NOT_FOUND, HttpStatus.NOT_FOUND, databaseId);
  }
}
