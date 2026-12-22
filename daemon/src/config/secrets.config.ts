import { registerAs } from '@nestjs/config';

export const secretsConfig = registerAs('secrets', () => ({
  /** Created on first use; without it stored passwords are lost. */
  keyPath: process.env.SECRET_KEY_PATH ?? 'secret.key',
}));

export type SecretsConfig = ReturnType<typeof secretsConfig>;
