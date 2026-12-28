import { HttpStatus } from '@nestjs/common';
import { ERRORS } from '@backini/shared';
import { ServiceException } from '@backini/nest-shared';

export class ScheduleNotFoundException extends ServiceException {
  constructor(databaseId: string) {
    super(ERRORS.Schedule.NOT_FOUND, HttpStatus.NOT_FOUND, databaseId);
  }
}
