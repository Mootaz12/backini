import { createZodDto } from 'nestjs-zod';
import { UpdateDatabaseRequestSchema } from '@backup-manager/shared/api';

export class UpdateDatabaseDto extends createZodDto(
  UpdateDatabaseRequestSchema,
) {}
