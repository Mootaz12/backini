import { resolve } from 'node:path';
import { registerAs } from '@nestjs/config';

export const storageConfig = registerAs('storage', () => ({
  folder: resolve(process.env.BACKUPS_DIR ?? 'backups'),
}));

export type StorageConfig = ReturnType<typeof storageConfig>;
