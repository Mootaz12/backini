import { registerAs } from '@nestjs/config';
import { DEFAULT_DAEMON_PORT } from '@backup-manager/shared';

export const appConfig = registerAs('app', () => ({
  version: process.env.VERSION ?? 'dev',
  port: Number(process.env.PORT ?? DEFAULT_DAEMON_PORT),
  host: process.env.LISTEN_ADDRESS ?? '127.0.0.1',
  globalPrefix: 'api',
  swaggerPath: 'docs',
}));

export type AppConfig = ReturnType<typeof appConfig>;
