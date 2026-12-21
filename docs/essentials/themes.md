# Themes

The themes addon adds a toolbar menu to switch the theme your components are rendered with. Enable it
in the config, then choose a decorator for the way your styles switch themes.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/themes'] });
```

## Class names or data attributes

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';
import { withThemeByDataAttribute } from 'web-catalog/addons/themes';

const preview: Preview = {
  decorators: [
    // Sets data-theme="light" or "dark" on <html>
    withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
  ],
};

export default preview;
```

`withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' })` puts class names
on the element instead (useful with Tailwind's `dark` class). Both accept `parentSelector` (default
`html`), and the data attribute decorator accepts `attributeName` (default `data-theme`).

## Theme providers

For CSS-in-JS libraries that take a theme object through a React provider, use
`withThemeFromJSXProvider` from `web-catalog/addons/themes/react`:

```tsx file=.web-catalog/preview.tsx project=provider
import { createContext, type ReactNode } from 'react';
import type { Preview } from 'web-catalog';
import { withThemeFromJSXProvider } from 'web-catalog/addons/themes/react';

const light = { background: '#fff', text: '#111' };
const dark = { background: '#111', text: '#eee' };
const ThemeContext = createContext(light);

function ThemeProvider({ theme, children }: { theme: typeof light; children?: ReactNode }) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

const preview: Preview = {
  decorators: [
    withThemeFromJSXProvider({
      themes: { light, dark },
      defaultTheme: 'light',
      Provider: ThemeProvider,
    }),
  ],
};

export default preview;
```

```ts file=web-catalog.config.ts project=provider
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/themes'] });
```

`GlobalStyles` can be passed too, a component rendered next to the story.

## Per story

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AlwaysDark: Story = { parameters: { themes: { themeOverride: 'dark' } } };
export const NoTheme: Story = { parameters: { themes: { disable: true } } };
```

The themes addon changes how your components look. To theme the catalog's own interface, see
[Theming](../configure/theming.md).
