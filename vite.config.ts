import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const hasThemeAudio = existsSync(resolve(import.meta.dirname, 'public/audio/theme.mp3'));

export default defineConfig({
  base: './',
  define: {
    __HAS_THEME_AUDIO__: JSON.stringify(hasThemeAudio),
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/portrait/') || id.includes('/src/stage/') || id.includes('/src/sequence/')) {
            return 'stage-engine';
          }
          if (id.includes('/src/content/translations.json')) return 'translations';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/**/*.spec.ts'],
  },
});
