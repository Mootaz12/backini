import { createZodDto } from 'nestjs-zod';
import { BackupsQuerySchema } from '@backup-manager/shared/api';

export class BackupsQueryDto extends createZodDto(BackupsQuerySchema) {}
