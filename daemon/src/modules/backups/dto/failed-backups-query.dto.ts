import { createZodDto } from 'nestjs-zod';
import { FailedBackupsQuerySchema } from '@backup-manager/shared/api';

export class FailedBackupsQueryDto extends createZodDto(
  FailedBackupsQuerySchema,
) {}
