import { dirname, join } from 'node:path';
import { registerAs } from '@nestjs/config';
import { AppDataSource } from '@daemon-config/data-source';

const folder = dirname(String(AppDataSource.options.database));

/** Both are made on first use, beside the SQLite file. */
export const secretsConfig = registerAs('secrets', () => ({
  /** Without it stored passwords are lost. */
  keyPath: join(folder, 'secret.key'),
  /** Without it each client must join again. */
  identityPath: join(folder, 'identity.json'),
}));

export type SecretsConfig = ReturnType<typeof secretsConfig>;
