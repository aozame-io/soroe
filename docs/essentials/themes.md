# Themes

The themes addon adds a tool to the toolbar that switches the theme your components are rendered with: a
button for a light and a dark theme, a menu for more. Enable it in the config, then choose a decorator for the way your styles switch themes. While a
theme called `dark` is picked, the page behind the story is dark too, unless your styles color it.

![The theme menu in the toolbar with Indigo, Forest and Sunset, above a page of projects](../images/themes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

## Class names or data attributes

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';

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
`withThemeFromJSXProvider` from `@soroe/soroe/addons/themes/react`:

```tsx file=.soroe/preview.tsx project=provider
import type { Preview } from '@soroe/soroe';
import { withThemeFromJSXProvider } from '@soroe/soroe/addons/themes/react';
import { createContext, type ReactNode } from 'react';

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

```ts file=soroe.config.ts project=provider
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

`GlobalStyles` can be passed too, a component rendered next to the story.

## Per story

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AlwaysDark: Story = { parameters: { themes: { themeOverride: 'dark' } } };
export const NoTheme: Story = { parameters: { themes: { disable: true } } };
```

The theme can also be picked [on the settings page](../configure/features-and-behavior.md#theme), which
keeps it for the next visit.

The themes addon changes how your components look. To theme the catalog's own interface, see
[Theming](../configure/theming.md).
