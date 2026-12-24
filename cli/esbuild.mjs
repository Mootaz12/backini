import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/main.js',
  bundle: true,
  platform: 'node',
  target: 'node26',
  format: 'cjs',
  banner: { js: '#!/usr/bin/env node' },
  define: {
    'process.env.VERSION': JSON.stringify(process.env.VERSION ?? 'dev'),
  },
  logLevel: 'warning',
});
