import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e', timeout: 90_000, retries: 1, reporter: [['list']],
  // The suite also runs against `next dev`, where the first visit to an admin
  // route compiles it on demand. Allow for that without hiding real failures.
  expect: { timeout: 15_000 },
  // Two browsers animating heavy hero pages in parallel can starve the Next/Nest processes on a
  // small machine (login once took 15s while argon2 was competing for CPU). The flows below do not
  // depend on animation, and the app supports reduced motion, so emulate it for a stable run.
  use: { baseURL: process.env.BASE_URL || 'http://localhost:3000', trace: 'retain-on-failure', screenshot: 'only-on-failure', reducedMotion: 'reduce' },
  projects: [{ name: 'desktop', use: { viewport: { width: 1360, height: 900 } } }, { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true } }],
});
