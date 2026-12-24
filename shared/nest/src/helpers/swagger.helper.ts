import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import type { SwaggerOptions } from '../types/swagger.types';

/** Mounts Swagger UI at `/<globalPrefix>/<swaggerPath>` (JSON at `-json`). */
export function setupSwagger(
  app: INestApplication,
  { title, description, version, globalPrefix, swaggerPath }: SwaggerOptions,
): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle(title)
      .setDescription(description)
      .setVersion(version)
      .build(),
  );
  SwaggerModule.setup(
    `${globalPrefix}/${swaggerPath}`,
    app,
    cleanupOpenApiDoc(document),
  );
}
