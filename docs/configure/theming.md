# Theming

The catalog UI follows the operating system's light or dark setting, unless the user picks one
[on the settings page](./features-and-behavior.md#theme). To brand it, or to start with one scheme, give
it a theme in `.soroe/manager.ts`:

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Acme UI',
    brandUrl: 'https://example.com',
    brandImage: '/logo.svg',
    brandTarget: '_self',
    colorSecondary: '#3d4fd6',
    appBorderRadius: 8,
    fontBase: '"Inter", system-ui, sans-serif',
  }),
});
```

`create()` starts from the `base` theme (`'light'` or `'dark'`, required) and applies the variables you
pass. The variable names are Storybook's:

| Variables                                                                                  | Used for                                    |
| ------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `colorPrimary`, `colorSecondary`                                                           | Accents: selection, active tools, focus     |
| `appBg`, `appContentBg`, `appPreviewBg`, `appHoverBg`, `appBorderColor`, `appBorderRadius` | The app's surfaces                          |
| `fontBase`, `fontCode`                                                                     | Typography                                  |
| `textColor`, `textInverseColor`, `textMutedColor`                                          | Text                                        |
| `barBg`, `barTextColor`, `barHoverColor`, `barSelectedColor`                               | Toolbar and tabs                            |
| `buttonBg`, `buttonBorder`, `booleanBg`, `booleanSelectedBg`                               | Buttons and toggles                         |
| `inputBg`, `inputBorder`, `inputTextColor`, `inputBorderRadius`                            | Form fields                                 |
| `brandTitle`, `brandUrl`, `brandImage`, `brandTarget`                                      | The title or logo at the top of the sidebar |

`themes.light` and `themes.dark` from `@soroe/soroe/theming` are the two complete base themes, and
`themes.normal` follows the operating system (the default).

## Docs pages

Docs pages are light by default. Give them a theme with `parameters.docs.theme`:

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

To switch the theme of your components rather than of the catalog, see
[Themes](../essentials/themes.md).
