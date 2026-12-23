import { ApiConflictResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';

export const ApiRunningResponse = () =>
  ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'A backup of this database is running (E0201).',
  });
