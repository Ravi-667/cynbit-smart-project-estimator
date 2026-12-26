import { defineConfig } from '@playwright/test';

const externalUrl = process.env.TEST_BASE_URL;
const baseURL = externalUrl ?? 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './tests/browser',
  use: { baseURL, trace: 'retain-on-failure' },
  fullyParallel: true,
  workers: 2,
  webServer: externalUrl ? undefined : {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3000',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
});
