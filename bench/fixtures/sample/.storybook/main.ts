import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../sb-docs/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  // The same work as soroe.config.ts: docs, a11y, links and Mock Service Worker (public/mockServiceWorker.js)
  staticDirs: ['../public'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-links',
    'msw-storybook-addon',
  ],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // The story files import helpers from '@soroe/soroe'; point that at Storybook's equivalents
  // so the very same files run under both tools.
  viteFinal: (c) => {
    c.resolve ??= {};
    c.resolve.alias = [
      {
        find: /^@soroe\/soroe$/,
        replacement: fileURLToPath(new URL('wc-shim.ts', import.meta.url)),
      },
      { find: /^@soroe\/soroe\/test$/, replacement: 'storybook/test' },
      { find: /^@soroe\/soroe\/addons\/links$/, replacement: '@storybook/addon-links' },
    ];
    return c;
  },
};
export default config;
