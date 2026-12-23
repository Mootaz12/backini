import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { AppConfig } from '@daemon-config';
import { localOnly } from '@daemon-config/local-only.middleware';
import {
  HttpExceptionFilter,
  setupSwagger,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // Open event streams would keep the daemon from stopping.
    forceCloseConnections: true,
  });
  const { port, host, globalPrefix, swaggerPath } = app
    .get(ConfigService)
    .getOrThrow<AppConfig>('app');

  // First, so that nothing answers a web page.
  app.use(localOnly);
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
