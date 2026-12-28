import { createZodDto } from 'nestjs-zod';
import { UpdateDatabaseRequestSchema } from '@backini/shared/api';

export class UpdateDatabaseDto extends createZodDto(
  UpdateDatabaseRequestSchema,
) {}
