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
// An accessibility violation fails the story in `soroe test` (and in Storybook's test runner)
export const parameters = { layout: 'centered', a11y: { test: 'error' } };

export const decorators = [
  (Story: () => ComponentChildren, { globals }: { globals: Record<string, unknown> }) => (
    <div className="app-root" data-theme={globals['theme'] === 'dark' ? 'dark' : 'light'}>
      <Story />
    </div>
  ),
];
