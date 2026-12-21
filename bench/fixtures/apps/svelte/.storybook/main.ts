import type { StorybookConfig } from '@storybook/svelte-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  staticDirs: ['../public'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', 'msw-storybook-addon'],
  framework: { name: '@storybook/svelte-vite', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // The stories import soroe's storybook/test and msw equivalents; point them at the real ones.
  viteFinal: (c) => {
    c.resolve ??= {};
    c.resolve.alias = [
      { find: /^@soroe\/soroe\/test$/, replacement: 'storybook/test' },
      { find: /^@soroe\/soroe\/msw$/, replacement: 'msw' },
    ];
    return c;
  },
};
export default config;
