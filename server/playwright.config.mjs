import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.mjs',
  workers: 1,
  timeout: 90000,
  use: { baseURL: 'http://127.0.0.1:4813', browserName: 'chromium' },
})
