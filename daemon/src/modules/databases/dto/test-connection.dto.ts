import { createZodDto } from 'nestjs-zod';
import {
  TestConnectionRequestSchema,
  TestSavedConnectionRequestSchema,
} from '@backup-manager/shared/api';

export class TestConnectionDto extends createZodDto(
  TestConnectionRequestSchema,
) {}

export class TestSavedConnectionDto extends createZodDto(
  TestSavedConnectionRequestSchema,
) {}
