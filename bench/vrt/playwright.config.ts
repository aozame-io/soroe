// Plain Playwright Test over a built Storybook: one toHaveScreenshot per story (the common DIY setup).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'pw-stories.spec.ts',
  snapshotPathTemplate: `${process.env.SNAP_DIR}/{arg}{ext}`,
  reporter: 'dot',
  use: {
    baseURL: process.env.SB_URL,
    viewport: { width: 1024, height: 768 },
    browserName: 'chromium',
  },
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide' } },
});
