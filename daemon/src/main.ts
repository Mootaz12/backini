import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { LOOPBACK_ADDRESSES } from '@backup-manager/shared';
import { loadOrCreateIdentity } from '@backup-manager/shared/node';
import { type AppConfig, secretsConfig } from '@daemon-config';
import { BackupsService } from '@backups';
import { localOnly } from '@daemon-config/local-only.middleware';
import {
  HttpExceptionFilter,
  setupSwagger,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { AppModule } from './app.module';
import { printToken } from './token.command';

async function bootstrap() {
  const { key, cert } = await loadOrCreateIdentity(
    secretsConfig().identityPath,
  );
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // Open event streams would keep the daemon from stopping.
    forceCloseConnections: true,
    // Each client shows the certificate of its key; ClientGuard checks it.
    httpsOptions: { key, cert, requestCert: true, rejectUnauthorized: false },
  });
  const { version, port, host, globalPrefix, swaggerPath } = app
    .get(ConfigService)
    .getOrThrow<AppConfig>('app');

  // First, so that nothing answers a web page.
  const isLocal = LOOPBACK_ADDRESSES.includes(host);
  if (isLocal) app.use(localOnly);
  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  // They need no client, so they are not for the network.
  if (isLocal) {
    setupSwagger(app, {
      title: 'backini daemon',
      description: 'Registry of the databases to back up',
      version,
      globalPrefix,
      swaggerPath,
    });
  }

  await app.listen(port, host);
  // Only now is it sure that no other daemon is running them.
  await app.get(BackupsService).recover();
}
const [command, ...args] = process.argv.slice(2);
if (command === 'token') {
  printToken(args).catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
} else {
  void bootstrap();
}
