import type { Preview } from 'web-catalog';
import { withThemeByDataAttribute } from 'web-catalog/addons/themes';

import '../src/theme.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    // Accessibility violations fail `web-catalog test` (use 'todo' to only report them).
    a11y: { test: 'error' },
    backgrounds: {
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#16161d' },
        { name: 'brand', value: '#eef0ff' },
      ],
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
