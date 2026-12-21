// Baselines: Vitest's default src/**/__screenshots__/ (vrt.ts deletes them for a cold run).
// Storybook 11's own test path (addon-vitest, Vitest browser mode) + Vitest's built-in toMatchScreenshot.
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [storybookTest({ configDir: '.storybook' })],
  test: {
    name: 'storybook',
    setupFiles: ['./vitest.setup.ts'],
    // addon-vitest serves on a host Vitest treats as exposed, which turns off writing screenshots.
    api: { allowWrite: true },
    browser: {
      enabled: true,
      headless: true,
      api: { allowWrite: true },
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      viewport: { width: 1024, height: 768 },
    },
  },
});
