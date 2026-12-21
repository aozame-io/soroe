import type { Preview } from 'web-catalog';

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
