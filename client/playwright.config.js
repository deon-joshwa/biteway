import { defineConfig } from '@playwright/test';
import { resolveE2eUri, rootDir } from './e2e/env.js';

// F09 end-to-end: real backend (server/ on localhost:5000) + Vite client
// (localhost:5173), against biteway_e2e only (see e2e/env.js).
const e2eUri = resolveE2eUri();

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.js',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? 'dot' : 'list',
  globalSetup: './e2e/global-setup.js',
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node server/src/server.js',
      cwd: rootDir,
      url: 'http://localhost:5000/api/restaurants',
      timeout: 60_000,
      reuseExistingServer: false,
      env: { ...process.env, MONGODB_URI: e2eUri, PORT: '5000' },
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      timeout: 60_000,
      reuseExistingServer: false,
      env: { ...process.env, VITE_API_PROXY_TARGET: 'http://localhost:5000' },
    },
  ],
});
