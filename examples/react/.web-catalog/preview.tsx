import { sb, type Preview } from 'web-catalog';

import '../src/theme.css';

// Every exported function of these modules becomes a spy in the catalog (read at build time).
sb.mock(import('../src/lib/session'));

const preview: Preview = {
  parameters: {
    layout: 'centered',
    // Accessibility violations fail `web-catalog test` (use 'todo' to only report them).
    a11y: { test: 'error' },
    // Adds the Locale menu to the toolbar; stories read it as `globals.locale`.
    i18n: {
      locales: { en: 'English', ja: '日本語', ar: 'العربية' },
      defaultLocale: 'en',
    },
    backgrounds: {
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#16161d' },
        { name: 'brand', value: '#eef0ff' },
      ],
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
