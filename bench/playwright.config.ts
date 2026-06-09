import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  use: {
    headless: true,
    // Use the system-installed Chrome instead of Playwright's bundled Chromium
    channel: 'chrome',
  },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  reporter: [['list']],
  workers: 1,
});
