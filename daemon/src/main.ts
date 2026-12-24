import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { AppConfig } from '@daemon-config';
import { BackupsService } from '@backups';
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
  const { version, port, host, globalPrefix, swaggerPath } = app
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
    description: 'Registry of the databases to back up',
    version,
    globalPrefix,
    swaggerPath,
  });

  await app.listen(port, host);
  // Only now is it sure that no other daemon is running them.
  await app.get(BackupsService).recover();
}
void bootstrap();
