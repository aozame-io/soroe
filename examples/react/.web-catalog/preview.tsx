import { sb, type Preview } from 'web-catalog';
import { withThemeByDataAttribute } from 'web-catalog/addons/themes';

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
    // Same shape as Storybook 9: options keyed by id, selected via `globals.backgrounds.value`.
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#16161d' },
        brand: { name: 'Brand', value: '#eef0ff' },
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="acme-root">
        <Story />
      </div>
    ),
    // Theme picker in the toolbar (themes addon). Sets <html data-theme="…">.
    withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
  ],
};

export default preview;
