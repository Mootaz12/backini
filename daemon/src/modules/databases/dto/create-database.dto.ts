import { createZodDto } from 'nestjs-zod';
import { CreateDatabaseRequestSchema } from '@backini/shared/api';

export class CreateDatabaseDto extends createZodDto(
  CreateDatabaseRequestSchema,
) {}
