import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';

export const ApiConnectionFailedResponse = () =>
  ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'Cannot log in to the database (E0103 to E0107).',
  });

export const ApiTagNotFoundResponse = () =>
  ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Tag not found (E0301).',
  });

export const ApiTagNameTakenResponse = () =>
  ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Name already taken (E0302).',
  });

export const ApiDatabaseNotFoundResponse = () =>
  ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  });
