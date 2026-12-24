import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { g92NotFoundPage, g92Pwa, g92Renew } from './src/kit/pwa.ts';

export default defineConfig({
  base: '/spojovacka/',
  server: { port: 5177, strictPort: true },
  preview: { port: 5177, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
  plugins: [
    VitePWA(
      g92Pwa('spojovacka', {
        themeColor: '#e9d9bd',
        backgroundColor: '#e9d9bd',
        maxFileSizeMB: 3,
        renew: true,
      }),
    ),
    g92Renew(),
    g92NotFoundPage('spojovacka'),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // the build server is much slower than a computer on a desk
    testTimeout: 60_000,
  },
});
