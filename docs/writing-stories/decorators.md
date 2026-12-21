# Decorators

A decorator wraps a story in something extra: padding, a layout, a theme or data provider, a fake
router. It is a function that receives the story (as a component you can render) and the story
context, and returns what to render instead.

## Wrapping a story

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  decorators: [
    (Story) => (
      <div style={{ margin: '3em' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

With React, Preact and hono, render `<Story />`. In other renderers call `Story()` and return what the
renderer understands (an HTML string, a Vue component with `<story />`, a Svelte
`{ Component, props }`). See the [framework pages](../get-started/frameworks/index.md).

## Using the context

The second argument is the story context: `args`, `globals`, `parameters`, `title`, `name`,
`viewMode` and more. A common use is a theme switch driven by a toolbar global:

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: { title: 'Theme', items: ['light', 'dark'] },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <div data-theme={globals['theme'] === 'dark' ? 'dark' : 'light'}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

`Story` also accepts updated args, which is useful when a wrapper must change what the story receives:
`<Story args={{ ...context.args, disabled: true }} />` in React, or `Story({ args: { disabled: true } })`.

## Providers

Components that read React context (a theme provider, a query client, a store) need that provider
around them. Put it in a decorator: on the meta for the stories of one file, as here, or in the
preview file for every story:

```tsx file=src/theme.tsx project=provider
import { createContext, useContext, type ReactNode } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

export function ThemeProvider({
  theme,
  children,
}: {
  theme: 'light' | 'dark';
  children: ReactNode;
}) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export const useTheme = () => useContext(ThemeContext);
```

```tsx file=src/components/ThemedLabel.stories.tsx project=provider
import type { Meta, StoryObj } from 'web-catalog';

import { ThemeProvider, useTheme } from '../theme';

function ThemedLabel() {
  return <span>Current theme: {useTheme()}</span>;
}

const meta = {
  component: ThemedLabel,
  decorators: [
    (Story) => (
      <ThemeProvider theme="dark">
        <Story />
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ThemedLabel>;

export default meta;
export const Dark: StoryObj<typeof meta> = {};
```

For switching between several themes from the toolbar, the themes addon provides ready-made
decorators ([Themes](../essentials/themes.md)).

## Order

Decorators are applied from the inside out: the story's own decorators wrap it first, then the meta's,
then the preview's, then those added by addons. The preview's decorators are therefore the outermost
ones you write yourself.

## Hooks in decorators

Decorators may use the hooks of their framework (with React, a decorator is rendered as a component).
Framework-independent hooks such as `useArgs`, `useGlobals`, `useParameter`, `useEffect` and
`useChannel` are available from `web-catalog/preview-api` (see [Addons API](../addons/addons-api.md#preview)).
