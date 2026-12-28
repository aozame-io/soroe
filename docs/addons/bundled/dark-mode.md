# Dark mode

The dark-mode addon adds a toolbar button that switches the catalog UI between its light and dark
themes, remembers the choice, and tells your stories about it. It reads the same parameters as the
community addon `storybook-dark-mode` (and its fork `@vueless/storybook-dark-mode`).

![A page of projects in dark mode; the moon button of the toolbar has become a sun](../../images/dark-mode.webp)

Without it, the UI follows the OS setting or the choice
[on the settings page](../../configure/features-and-behavior.md#theme).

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

Which mode applies: the one the user picked with the button or on the settings page; else `current`; else the OS setting
(followed while it changes). The choice is saved in `localStorage`.

Docs pages follow the UI's mode, with the colors of the theme you gave for it, and so does the page behind a story that uses `stylePreview` or `useDarkMode()`, unless your styles
color it.

Your stories follow the UI's mode. To give them one of their own, pick it under **Light or dark
components** on the settings page (added after 0.1.0-alpha.3).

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
switches when a story sends `UPDATE_DARK_MODE` (with `'light'`, `'dark'`, or nothing to toggle). Both
names are exported as `DARK_MODE_EVENT_NAME` and `UPDATE_DARK_MODE_EVENT_NAME`.
