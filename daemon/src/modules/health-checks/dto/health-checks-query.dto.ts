import { createZodDto } from 'nestjs-zod';
import { HealthChecksQuerySchema } from '@backini/shared/api';

export class HealthChecksQueryDto extends createZodDto(
  HealthChecksQuerySchema,
) {}
