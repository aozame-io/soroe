import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../sb-docs/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // The story files import helpers from '@soroe/soroe'; point that at Storybook's equivalents
  // so the very same files run under both tools.
  viteFinal: (c) => {
    c.resolve ??= {};
    c.resolve.alias = {
      ...c.resolve.alias,
      soroe: fileURLToPath(new URL('wc-shim.ts', import.meta.url)),
    };
    return c;
  },
};
export default config;
