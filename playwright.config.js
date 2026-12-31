'use strict';
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 120000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:3123',
    ...devices['Pixel 7'],
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  // every test runs in Chromium; CI also checks sound in Safari's engine and Firefox
  projects: [
    { name: 'chromium' },
    ...(process.env.CI ? [
      { name: 'iphone-webkit', testMatch: /sound\.spec/, use: { ...devices['iPhone 13'] } },
      { name: 'firefox', testMatch: /sound\.spec/, use: { ...devices['Desktop Firefox'], launchOptions: {} } },
    ] : []),
  ],
  webServer: { command: 'node scripts/dev-server.js 3123', url: 'http://localhost:3123', reuseExistingServer: !process.env.CI },
});
