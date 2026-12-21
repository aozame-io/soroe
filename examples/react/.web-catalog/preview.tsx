import { mswLoader } from 'msw-storybook-addon/csf3';
import { sb, type Preview } from 'web-catalog';

import '../src/theme.css';

// Every exported function of these modules becomes a spy in the catalog (read at build time).
sb.mock(import('../src/lib/session'));

const preview: Preview = {
  // `parameters.msw` handlers, answered by a real Mock Service Worker (public/mockServiceWorker.js).
  loaders: [mswLoader()],
  parameters: {
    layout: 'centered',
    // Accessibility violations fail `web-catalog test` (use 'todo' to only report them).
    a11y: { test: 'error' },
    // Adds the Locale menu to the toolbar; stories read it as `globals.locale`.
    i18n: {
      locales: { en: 'English', ja: '日本語', ar: 'العربية' },
      defaultLocale: 'en',
    },
    // Same shape as Storybook 9: options keyed by id, selected via `globals.backgrounds.value`.
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#16161d' },
        brand: { name: 'Brand', value: '#eef0ff' },
      },
    },
  },
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      const { theme }: { theme?: unknown } = globals;
      return (
        <div data-theme={theme === 'dark' ? 'dark' : 'light'} className="acme-root">
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
