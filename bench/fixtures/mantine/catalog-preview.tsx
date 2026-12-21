import { MantineProvider } from '@mantine/core';
// Shared by soroe (.soroe/preview.tsx) and Storybook (.storybook/preview.tsx).
import type { ReactNode } from 'react';

import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/charts/styles.css';

const preview = {
  parameters: { layout: 'fullscreen' },
  globalTypes: {
    theme: {
      description: 'Mantine color scheme',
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
    (Story: () => ReactNode, context: { globals: Record<string, unknown> }) => (
      <MantineProvider forceColorScheme={context.globals.theme === 'dark' ? 'dark' : 'light'}>
        <Story />
      </MantineProvider>
    ),
  ],
};
export default preview;
