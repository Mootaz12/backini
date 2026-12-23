import { createZodDto } from 'nestjs-zod';
import { HealthChecksQuerySchema } from '@backup-manager/shared/api';

export class HealthChecksQueryDto extends createZodDto(
  HealthChecksQuerySchema,
) {}
