import type { ComponentChildren } from 'preact';

// Preview settings shared by both tools: theme CSS, a theme toolbar and the wrapper that applies it.
import '../../shared/theme.css';

export const globalTypes = {
  theme: {
    description: 'Color theme',
    toolbar: {
      title: 'Theme',
      items: [
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
      ],
    },
  },
};
export const initialGlobals = { theme: 'light' };
export const parameters = { layout: 'centered' };

export const decorators = [
  (Story: () => ComponentChildren, { globals }: { globals: Record<string, unknown> }) => (
    <div className="app-root" data-theme={globals['theme'] === 'dark' ? 'dark' : 'light'}>
      <Story />
    </div>
  ),
];
