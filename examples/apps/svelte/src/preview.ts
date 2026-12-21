// Preview settings shared by both tools: theme CSS, a theme toolbar and the wrapper that applies it.
import '../../shared/theme.css';
import ThemeDecorator from './ThemeDecorator.svelte';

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

// The usual Svelte decorator: a wrapper component that renders the story as its children.
export const decorators = [
  (_story: unknown, { globals }: { globals: Record<string, unknown> }) => ({
    Component: ThemeDecorator,
    props: { theme: globals['theme'] === 'dark' ? 'dark' : 'light' },
  }),
];
