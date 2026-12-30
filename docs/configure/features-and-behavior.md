# Features and behavior

The catalog UI is configured with `addons.setConfig()` in `.soroe/manager.ts`. The option names
are Storybook's.

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  navSize: 320,
  bottomPanelHeight: 300,
  rightPanelWidth: 400,
  panelPosition: 'right',
  showNav: true,
  showPanel: true,
  showToolbar: true,
  enableShortcuts: true,
  selectedPanel: 'controls',
  toolbar: {
    zoom: { hidden: true },
  },
});
```

| Option                                | Meaning                                                                                |
| ------------------------------------- | -------------------------------------------------------------------------------------- |
| `navSize`                             | Sidebar width in pixels, until the user drags it                                       |
| `bottomPanelHeight`                   | Height of the panel at the bottom                                                      |
| `rightPanelWidth`                     | Width of the panel on the right                                                        |
| `panelPosition`                       | `'bottom'` or `'right'`                                                                |
| `showNav`, `showPanel`, `showToolbar` | Initial visibility. A choice the user made in the UI wins                              |
| `enableShortcuts`                     | `false` turns keyboard shortcuts off                                                   |
| `selectedPanel`                       | Panel selected at start, by id                                                         |
| `toolbar.<id>.hidden`                 | Hides a toolbar tool. `renderTime` is hidden until you set `false` (below)             |
| `sidebar`                             | `showRoots`, `collapsedRoots`, `renderLabel` ([Sidebar & URLs](./sidebar-and-urls.md)) |
| `theme`                               | The UI theme ([Theming](./theming.md))                                                 |
| `locale`                              | Language of the UI: `'en'`, `'ja'` or `'zh-CN'` (below)                                |
| `componentLocale`                     | `'browser'` starts your components in the browser's language (below)                   |
| `layoutCustomisations`                | Functions that decide the layout per story (below)                                     |

The ids of the toolbar's tools, from left to right:

| Id                             | Tool                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| `sidebar`                      | The button that shows and hides the sidebar                                                       |
| `zoom`                         | Zoom in, out and back                                                                             |
| `storybook/background`         | [Background](../essentials/backgrounds.md) and grid                                               |
| `storybook/outline`            | [Outline](../essentials/measure-and-outline.md)                                                   |
| `storybook/viewport`           | [Viewport](../essentials/viewport.md)                                                             |
| `storybook/a11y/vision`        | The vision simulator, with [`@soroe/addon-a11y`](../writing-tests/accessibility-testing.md)       |
| `storybook/measure-addon/tool` | [Rulers and measure](../essentials/measure-and-outline.md)                                        |
| `soroe/color-picker/tool`      | [Color picker](../essentials/color-picker.md)                                                     |
| `global:<name>`                | A menu of your own [globals](../essentials/toolbars-and-globals.md)                               |
| `renderTime`                   | [Render time](#render-time)                                                                       |
| `compare`                      | [Compare before and after](../sharing/compare.md)                                                 |
| `play`                         | Run the interactions, while they do not [run on opening](../writing-tests/interaction-testing.md) |
| `remount`                      | Reload the story                                                                                  |
| `fullscreen`                   | Full screen                                                                                       |
| `eject`                        | Open the canvas in a new tab                                                                      |
| `copy`, `copy-markdown`        | Copy the link, alone or as Markdown (with [`share`](../sharing/links.md))                         |
| `open-in-editor`               | Open the file in your editor (dev server)                                                         |
| `addons`                       | The button that shows and hides the addon panel                                                   |

Tools of addons have the id they were [added with](../addons/addon-types.md).

## Render time

The toolbar can show how long the story took to render, in milliseconds. It is off until you turn it on:

```ts file=.soroe/manager.ts project=render-time
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ toolbar: { renderTime: { hidden: false } } });
```

On a docs page the number is the time of the whole page with its stories. The time to load the code is not included.

## Language

![The gear menu of the sidebar: About, Keyboard shortcuts, Language, Theme and the layout toggles](../images/settings-menu.webp)

The catalog UI is available in English, Japanese and Simplified Chinese. The first of these that applies
is used:

1. The language the user picked in the settings menu, under **Language**, as the language of the catalog UI
2. `locale` in `addons.setConfig()`
3. The browser's language, or English when the UI is not translated into it

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

The headings and tables that docs pages add by themselves follow the same language. Names of stories,
your own text, the results of accessibility checks and the messages of the CLI are not translated.

The same page has the language of your components, apart from that of the UI.
It offers what the project has declared: the items of a `locale` toolbar menu in
[`globalTypes`](../essentials/toolbars-and-globals.md), or the locales of the
[i18n addon](../addons/bundled/i18n.md). It sets the `locale` global, like the toolbar menu, and your
browser keeps it for the next visit. A link with a locale in `globals=` wins over it, and so does a
story that sets its own.

Until the user picks one, components are shown in the project's own language. To start in the browser's
language instead, set `componentLocale`:

```ts file=.soroe/manager.ts project=component-locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ componentLocale: 'browser' });
```

The first visit then uses the declared language that is closest to the browser's: a visitor who reads
`en-GB` gets `en-US` if there is no `en-GB`, but one who reads Traditional Chinese does not get Simplified
Chinese. When none is close, the project's own language stays. The settings page gets the choice
**Automatic**, and links always name the language, so that everyone who opens one sees the same. Tests and
screenshots open stories without the catalog around them, so their language does not change. A story whose play function
looks for text in one language should set it with `globals: { locale: 'en' }`, because in the catalog it also
runs in the visitor's language.

**Differs from Storybook:** Storybook's UI is in English only, and it has no settings for components.

## Theme

The settings menu also has a **Theme** page, with separate choices for the UI and for your components:

- **Theme of the catalog UI**: light, dark, or automatic. Automatic is the `theme` in
  `addons.setConfig()` ([Theming](./theming.md)), or the operating system's setting without one. When a
  user picks the mode your theme was not made for, the UI keeps its brand and fonts and takes the
  built-in colors.
- **Light background**: off-white, a cool gray that is easy on the eyes and the default, or white. It
  colors the catalog in light and the canvas behind your components, in the dark theme too. A
  background of your own still wins: that of the page, of the
  [backgrounds tool](../essentials/backgrounds.md), or of your theme.
- **Theme of the components**: the items of a `theme` toolbar menu in `globalTypes`, or the themes of the
  [themes addon](../essentials/themes.md). It works like the language of the components above.
- **Light or dark components**: with the [dark-mode addon](../addons/bundled/dark-mode.md), a mode for
  the stories and docs pages alone. The addon's toolbar button sets it too.

**Differs from Storybook:** Storybook has no such page.

## Per-story layout

`layoutCustomisations` decides whether the sidebar, toolbar and panel are shown, based on the current
state. Return `undefined` to keep what the user chose:

```ts file=.soroe/manager.ts project=custom
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  layoutCustomisations: {
    // No toolbar on docs pages
    showToolbar: (state, defaultValue) => (state.viewMode === 'docs' ? false : defaultValue),
  },
});
```

## Turning features off

Built-in tools and panels are turned off in `soroe.config.ts`, with `features`
([Essentials](../essentials/index.md)).
