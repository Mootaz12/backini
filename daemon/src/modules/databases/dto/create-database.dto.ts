import { createZodDto } from 'nestjs-zod';
import { CreateDatabaseRequestSchema } from '@backup-manager/shared/api';

export class CreateDatabaseDto extends createZodDto(
  CreateDatabaseRequestSchema,
) {}
