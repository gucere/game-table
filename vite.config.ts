/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' makes the build work on any GitHub Pages path (user.github.io/<repo>/)
export default defineConfig({
  base: './',
  plugins: [react()],
  // The game rules ship together (about 430 kB gzipped on first load); big extras such as the
  // cube, the word lists, City Run's street art and the side pages load when first opened
  build: { chunkSizeWarningLimit: 800 },
  // The database-rules check needs the Firebase emulator: run it with `npm run test:rules`
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
