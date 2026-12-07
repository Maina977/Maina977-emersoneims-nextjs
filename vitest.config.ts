import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.tsx'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // Release gates run the full suite on one laptop while preview browser checks run beside it. The 5 s
    // default then measured machine load, not correctness: a whole-tree scan that takes 1.9 s alone timed out
    // in gate rc-227e0aa3-pass1 (2026-12-07). Assertions are unchanged; a hung test still fails at 20 s.
    testTimeout: 20_000,
    coverage: {
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
      // Next provides 'server-only' internally; tests import server modules directly.
      'server-only': path.resolve(__dirname, './tests/stubs/server-only.ts'),
    },
  },
});
