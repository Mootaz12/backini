import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

interface SwaggerOptions {
  title: string;
  description: string;
  globalPrefix: string;
  swaggerPath: string;
}

/** Mounts Swagger UI at `/<globalPrefix>/<swaggerPath>` (JSON at `-json`). */
export function setupSwagger(
  app: INestApplication,
  { title, description, globalPrefix, swaggerPath }: SwaggerOptions,
): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle(title)
      .setDescription(description)
      .setVersion('0.0.1')
      .build(),
  );
  SwaggerModule.setup(
    `${globalPrefix}/${swaggerPath}`,
    app,
    cleanupOpenApiDoc(document),
  );
}
