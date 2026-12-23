import { resolve } from 'node:path';
import { registerAs } from '@nestjs/config';

export const toolsConfig = registerAs('tools', () => ({
  /** Of the backup tools the daemon downloads. */
  folder: resolve(process.env.TOOLS_DIR ?? 'tools'),
}));

export type ToolsConfig = ReturnType<typeof toolsConfig>;
