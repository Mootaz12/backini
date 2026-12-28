import { createZodDto } from 'nestjs-zod';
import {
  TestConnectionRequestSchema,
  TestSavedConnectionRequestSchema,
} from '@backini/shared/api';

export class TestConnectionDto extends createZodDto(
  TestConnectionRequestSchema,
) {}

export class TestSavedConnectionDto extends createZodDto(
  TestSavedConnectionRequestSchema,
) {}
