import { ApiNotFoundResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '@backini/nest-shared';

export const ApiScheduleNotFoundResponse = () =>
  ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'The database has no schedule (E0401).',
  });
