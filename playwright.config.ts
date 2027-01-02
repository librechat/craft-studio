import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PW_STATIC_PORT || 3100);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const SKIP_BUILD = process.env.PW_SKIP_BUILD === '1';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    locale: 'zh-TW',
  },
  webServer: {
    command: SKIP_BUILD
      ? 'node e2e/staticServer.mjs'
      : 'npm run build && node e2e/staticServer.mjs',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 860 },
      },
      testIgnore: /mobile-rwd\.spec\.ts/,
    },
    {
      name: 'mobile-webkit',
      use: {
        ...devices['iPhone 13'],
      },
      testMatch: /mobile-rwd\.spec\.ts|export-png-pdf\.spec\.ts|i18n\.spec\.ts|info-and-seo\.spec\.ts|path-brush\.spec\.ts|stamp-mode\.spec\.ts/,
    },
  ],
});
