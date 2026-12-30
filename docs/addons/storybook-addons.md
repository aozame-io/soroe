# Storybook addons

The default catalog UI contains no React, which keeps it small (about 140 KB of JavaScript gzipped). Addon packages written for
Storybook render React components in its UI, so they need the **React compatibility mode**. Turn it on
when you want to use such a package as it is:

```ts nocheck
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  managerMode: 'react',
  addons: ['@storybook/addon-themes'],
});
```

If the addon's preview part imports `storybook/preview-api` or other Storybook modules, add the
compatibility plugin to `bunfig.toml`:

```toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

The project needs `react` and `react-dom`; the UI and the addons share the project's React. The UI is
about 210 KB gzipped in this mode.

## What is provided

The Storybook modules an addon imports are replaced with Soroe's implementations:

| Storybook module                                                                    | Provides                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `storybook/manager-api` (`@storybook/manager-api`)                                  | `addons`, `types`, and the React hooks (`useStorybookApi`, `useStorybookState`, `useGlobals`, `useArgs`...)                                                                                                                                |
| `storybook/theming` (`@storybook/theming`)                                          | `create`, `themes`, `convert`, `ensure`, and an emotion-free `styled`, `css`, `keyframes`, `Global`, `ThemeProvider`, `useTheme`, `withTheme`, `jsx` (with the `css` prop)                                                                 |
| `storybook/internal/components` (`@storybook/components`)                           | `Button`, `IconButton`, `ToggleButton`, `Select`, `AddonPanel`, `Badge`, `Placeholder`, `Separator`, `Spaced`, `Bar`, `ActionBar`, `TabsView`, `ScrollArea`, `Link`, `TooltipLinkList`, `WithTooltip`, `TabButton`, `H1`–`H3`, `P`, `Code` |
| `storybook/internal/core-events`, `storybook/internal/csf`, `storybook/preview-api` | `@soroe/soroe/core-events`, the CSF helpers, `@soroe/soroe/preview-api`                                                                                                                                                                    |
| `storybook/test` (`@storybook/test`)                                                | `@soroe/soroe/test`, so stories that still import it keep working                                                                                                                                                                          |
| `storybook/actions` (`@storybook/addon-actions`)                                    | `@soroe/soroe/actions`                                                                                                                                                                                                                     |
| `storybook/internal/types`                                                          | Types only                                                                                                                                                                                                                                 |

`@storybook/icons` is used from the project, or from an installed addon that brings it.

Verified with `@storybook/addon-themes` 11.0.7, `@storybook/addon-designs` 13.0.0 and
`storybook-dark-mode` 5.0.0. Importing Storybook
modules without `managerMode: 'react'` stops the build with a message suggesting it.

## Limitations

- emotion itself is not included: `styled` applies classes written with native CSS nesting.
- Components not listed above, such as `TooltipProvider` or `PopoverProvider`, and the sidebar's
  `renderLabel` in this mode, are missing; addons that use them do not work.
- React 19 is assumed: refs are passed as props, not with `forwardRef`.
