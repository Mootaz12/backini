import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { createZodValidationPipe } from 'nestjs-zod';
import { ZodError } from 'zod';

/** Validates nestjs-zod DTOs; a bad value answers 400 like ValidationPipe. */
export const ZodValidationPipe: new () => PipeTransform =
  createZodValidationPipe({
    createValidationException: (error) =>
      new BadRequestException(
        error instanceof ZodError
          ? error.issues.map(
              ({ path, message }) =>
                `${path.length ? `${path.join('.')}: ` : ''}${message}`,
            )
          : undefined,
      ),
  });
