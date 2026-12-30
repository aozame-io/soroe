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
    brandTitle: 'Sample UI',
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

`brandImage` also becomes the icon of the browser tab when it is about as wide as it is high and the project has no
icon of its own. For a wide logo, [set the tab's icon](./images-and-assets.md#the-browser-tabs-icon) too.

`themes.light` and `themes.dark` from `@soroe/soroe/theming` are the two complete base themes, and
`themes.normal` follows the operating system (the default).

`appBg` is behind the sidebar, `appContentBg` behind the addon panel, the settings pages, cards and menus, and `appPreviewBg` behind stories. A light
theme that sets neither `appBg` nor `appContentBg` has the gray of the sidebar behind the panel and the
settings pages too, and a paler gray behind stories. A theme that sets one of the two and no `appPreviewBg`
has white behind stories. Users can turn the grays of the built-in colors to white
([Theme](./features-and-behavior.md#theme)); the colors your theme sets stay.

## Sizes

A theme can also set the sizes of the catalog UI, in pixels. Leave one out to keep its default:

```ts file=.soroe/manager.ts project=sizes
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    fontSize: 18,
    spacing: 5,
    controlHeight: 40,
    smallBorderRadius: 8,
    pillBorderRadius: 8,
  }),
});
```

| Variable            | Default | Used for                                                                              |
| ------------------- | ------- | ------------------------------------------------------------------------------------- |
| `fontSize`          | 16      | Normal text. Smaller and larger text keep their ratio to it                           |
| `spacing`           | 4       | The step that every gap and padding is a multiple of                                  |
| `controlHeight`     | 32      | Buttons and fields. Unset, they grow with `fontSize`: 2 pixels for each pixel of text |
| `smallBorderRadius` | 4       | Corners of small things: rows of menus, tags, code                                    |
| `pillBorderRadius`  | 999     | Corners of pills, switches and badges. `0` makes them square                          |

On phones and tablets, buttons and fields stay 4 pixels taller, as without a theme. The sizes are for the catalog
UI: docs pages keep their own, and so do your stories.

**Differs from Storybook:** its theme has no variables for sizes. These five are Soroe's own.

## Icons

A theme can choose the style of the icons of the catalog UI: the sidebar, the toolbar, the panels and the tools of addons.

```ts file=.soroe/manager.ts project=icons
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    iconStyle: 'solid',
    iconCorners: 'sharp',
  }),
});
```

| Variable      | Default   | Used for                                                                        |
| ------------- | --------- | ------------------------------------------------------------------------------- |
| `iconStyle`   | `'line'`  | `'solid'` fills the icons. `'duotone'` fills them lightly behind their lines    |
| `iconCorners` | `'round'` | `'sharp'` gives the lines square ends and pointed corners                       |
| `iconStroke`  | 1.3       | The width of the lines, on the 16×16 grid of an icon. Solid icons are 0.3 wider |

The three work together. They are the same as the styles of [`@najimu/icons`](https://aozame-io.github.io/najimu/icons#styles), which has
the icons of the catalog UI for your own app. As with the sizes, docs pages and your stories are not affected.

**Differs from Storybook:** its theme has no variables for icons. These three are Soroe's own.

## Fonts

The catalog UI comes with Geist and Geist Mono for Latin text, named `"Soroe Sans"` and `"Soroe Mono"`.
Japanese, Chinese and other scripts use the system's fonts. `fontBase` and `fontCode` replace them, and a
font your theme does not name is not downloaded. Your stories are not affected: they use your own styles.

To show the same Japanese font on every computer, add it as a web font. The packages of
[Fontsource](https://fontsource.org) are split into small files, and a browser downloads only those with the
characters on the page:

```sh
bun add -d @fontsource-variable/noto-sans-jp
```

Copy the package into the catalog, and link its stylesheet from the UI and from the canvas:

```ts file=soroe.config.ts project=fonts
import { defineConfig } from '@soroe/soroe';

const font = '<link rel="stylesheet" href="./fonts/noto-sans-jp/index.css" />';

export default defineConfig({
  staticDirs: [
    { from: './node_modules/@fontsource-variable/noto-sans-jp', to: '/fonts/noto-sans-jp' },
  ],
  managerHead: font,
  previewHead: font,
});
```

Then name the font after Soroe's own, which stays in use for Latin text:

```ts file=.soroe/manager.ts project=fonts
import { addons } from '@soroe/soroe/manager';
import { create, themes } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    ...themes.normal,
    fontBase: '"Soroe Sans", "Noto Sans JP Variable", sans-serif',
    fontCode: '"Soroe Mono", "Noto Sans JP Variable", monospace',
  }),
});
```

Your components can use the same font, because `previewHead` loads it in the canvas too. Name it in their
own CSS, as in your app. If your app already loads its fonts from CSS that `.soroe/preview.ts` imports, stories
show them without `previewHead`:

```css
body {
  font-family: 'Noto Sans JP Variable', sans-serif;
}
```

The files are copied as they are, so this adds almost nothing to the build time. The catalog grows by
the size of the package (about 7 MB for Noto Sans JP). Chinese works the same way, for example with
`@fontsource-variable/noto-sans-sc`. For docs pages, set the same `fontBase` and `fontCode` in
`parameters.docs.theme`, below.

## Docs pages

Docs pages are light or dark as the catalog is, until the user picks a mode for them with the
[dark-mode addon](../addons/bundled/dark-mode.md). A single `theme` of the catalog does not color them, as in Storybook;
[a light and a dark theme](#a-light-and-a-dark-theme) do. The box behind each story stays light, unless the
[theme](../essentials/themes.md) picked for the components is called `dark`: components without a dark mode would have
black text on it. To give the pages a theme of their own, whatever the catalog uses, set `parameters.docs.theme`. That
is also how they get the colors of a single catalog theme: pass the same one.

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

**Differs from Storybook:** there, docs pages are light until you set a theme.

To switch the theme of your components rather than of the catalog, see
[Themes](../essentials/themes.md).

## A light and a dark theme

A theme has one `base`, so the catalog starts in that scheme. When a user picks the other one on the settings page, the
theme's brand, fonts, corner radii and sizes stay, and its colors give way to the base theme of that scheme. To give
colors for both, pass one theme for each:

```ts file=.soroe/manager.ts project=pair
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: {
    light: create({ base: 'light', brandTitle: 'Sample UI', colorSecondary: '#3d4fd6' }),
    dark: create({ base: 'dark', brandTitle: 'Sample UI', colorSecondary: '#9aa5ff' }),
  },
});
```

The catalog shows the one for the scheme the user picked, else for the operating system's setting, and docs pages
follow with its colors, corner radii and fonts. With the [dark-mode addon](../addons/bundled/dark-mode.md), its toolbar
button switches docs pages between the two, and the settings page the UI. The addon also takes the two themes as
`parameters.darkMode.light` and `parameters.darkMode.dark`. These come with the canvas, so the built-in theme shows for a
moment the first time someone opens the catalog. If you give both, the pair in `.soroe/manager.ts` is used.

**Differs from Storybook:** there, `theme` is one theme.

## Examples

[Ten catalogs](../examples.md#themes-for-the-catalog-ui) show the same stories with a theme each: all the variables, a
logo, a favicon, web fonts, sizes, the docs pages, and a light and dark pair. Their source is in
[`examples/themes`](../../examples/themes).
