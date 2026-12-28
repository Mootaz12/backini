import { createZodDto } from 'nestjs-zod';
import { BackupsQuerySchema } from '@backini/shared/api';

export class BackupsQueryDto extends createZodDto(BackupsQuerySchema) {}
