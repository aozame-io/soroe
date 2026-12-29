# Dark mode

The dark-mode addon adds a toolbar button that switches your components and docs pages between light and
dark, and remembers the choice. The sidebar, toolbar and panels stay as they are. It reads the same parameters as the
community addon `storybook-dark-mode` (and its fork `@vueless/storybook-dark-mode`).

![A page of projects in dark mode in a light catalog; the moon button of the toolbar has become a sun](../../images/dark-mode.webp)

Pick light or dark for the catalog UI itself
[on the settings page](../../configure/features-and-behavior.md#theme). Without a choice it follows the OS setting.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/dark-mode'] });
```

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    darkMode: {
      // Mode on the first visit (default: the OS setting)
      current: 'light',
      // Changes to the UI's dark theme
      dark: { appBg: '#101114' },
      // Also put the `dark` / `light` class on the canvas's <html>
      stylePreview: true,
      classTarget: 'html',
    },
  },
};

export default preview;
```

Which mode the UI has: the one the user picked on the settings page; else `current`; else the OS setting
(followed while it changes). Stories and docs pages have the same one until the user presses the button.
**Light or dark components** on the settings page shows that choice, and **Same as the catalog UI** there
takes it back. The choices are saved in `localStorage`.

The themes in `parameters.darkMode` come with the canvas, so the built-in one shows for a moment the first time someone
opens the catalog. To avoid that, give the two themes
[in `.soroe/manager.ts`](../../configure/theming.md#a-light-and-a-dark-theme) instead. They win over `dark` and `light` here.

Docs pages have the colors of the theme you gave for their mode. The page behind a story that uses
`stylePreview` or `useDarkMode()` is light or dark with it, unless your styles color it.

The button needs components that can change: set `stylePreview`, or use `useDarkMode()`. In a catalog
with neither, it switches the catalog UI, and docs pages with it, from the first story you open. Until then it
switches only docs pages.

**Differs from `storybook-dark-mode`:** there, the button always switches the UI and the stories together.

| `parameters.darkMode`     | What it does                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `current`                 | `'light'` or `'dark'` on the first visit                                                        |
| `dark`, `light`           | Theme variables merged over the UI's dark / light theme ([Theming](../../configure/theming.md)) |
| `darkClass`, `lightClass` | Class names (a string or a list) for each mode; default `dark` / `light`                        |
| `classTarget`             | Selector of the element that gets the classes, in the UI and the canvas; default `body`         |
| `stylePreview`            | Also put the classes on `classTarget` in the canvas                                             |

## Use the mode in stories

`useDarkMode()` returns whether your stories are to be dark, and renders the story again when it changes.
In decorators and render functions, import it from `@soroe/soroe/addons/dark-mode`:

```ts file=src/withMode.ts
import type { Decorator } from '@soroe/soroe';
import { useDarkMode } from '@soroe/soroe/addons/dark-mode';

export const withMode: Decorator = (Story) => {
  document.documentElement.dataset['mode'] = useDarkMode() ? 'dark' : 'light';
  return Story();
};
```

Inside React components, use the React hook from `@soroe/soroe/addons/dark-mode/react`:

```tsx file=src/ThemeWrapper.tsx
import { useDarkMode } from '@soroe/soroe/addons/dark-mode/react';
import type { ReactNode } from 'react';

export function ThemeWrapper({ children }: { children: ReactNode }) {
  return <div className={useDarkMode() ? 'theme-dark' : 'theme-light'}>{children}</div>;
}
```

The addon sends `DARK_MODE` (with `true` for dark) on the channel whenever the stories' mode is applied, and
switches the UI and the stories when a story sends `UPDATE_DARK_MODE` (with `'light'`, `'dark'`, or nothing to toggle). Both
names are exported as `DARK_MODE_EVENT_NAME` and `UPDATE_DARK_MODE_EVENT_NAME`.
