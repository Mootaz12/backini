import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/renderer',
  // Relative URLs: the window loads the page from a file.
  base: './',
  plugins: [react()],
  define: { __VERSION__: JSON.stringify(process.env.VERSION ?? 'dev') },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src/renderer', import.meta.url)) },
  },
  build: { outDir: '../../dist/renderer', emptyOutDir: true },
});
