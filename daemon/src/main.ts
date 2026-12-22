import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { AppConfig } from '@daemon-config';
import {
  HttpExceptionFilter,
  setupSwagger,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const { port, host, globalPrefix, swaggerPath } = app
    .get(ConfigService)
    .getOrThrow<AppConfig>('app');

  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  setupSwagger(app, {
    title: 'backup-manager daemon',
    description: 'Registry of the PostgreSQL databases to back up',
    globalPrefix,
    swaggerPath,
  });

  await app.listen(port, host);
}
void bootstrap();
