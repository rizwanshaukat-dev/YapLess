// Simulated browser tests: the real extension (test build) against the fictional mock portal.
// Results here are SIMULATED and say nothing about any real university portal.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  webServer: {
    command: 'node tests/support/static-server.js',
    url: 'http://127.0.0.1:8765/index.html',
    reuseExistingServer: true
  },
  projects: [{ name: 'simulated-mock-portal (Chromium)' }]
});
