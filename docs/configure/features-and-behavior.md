# Features and behavior

The catalog UI is configured with `addons.setConfig()` in `.soroe/manager.ts`. The option names
are Storybook's.

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  navSize: 260,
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
| `toolbar.<id>.hidden`                 | Hides a toolbar tool                                                                   |
| `sidebar`                             | `showRoots`, `collapsedRoots`, `renderLabel` ([Sidebar & URLs](./sidebar-and-urls.md)) |
| `theme`                               | The UI theme ([Theming](./theming.md))                                                 |
| `locale`                              | Language of the UI: `'en'`, `'ja'` or `'zh-CN'` (below)                                |
| `layoutCustomisations`                | Functions that decide the layout per story (below)                                     |

Toolbar ids: `sidebar`, `remount`, `zoom`, `storybook/background`, `storybook/outline`,
`storybook/viewport`, `storybook/measure-addon/tool`, `fullscreen`, `eject`, `copy`, `addons`,
`renderTime`, and those of addons.

## Language

_Added after 0.0.2_

The catalog UI is available in English, Japanese and Simplified Chinese. The first of these that applies
is used:

1. The language the user picked in the settings menu, under **Language**
2. `locale` in `addons.setConfig()`
3. The browser's language, or English when the UI is not translated into it

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

The headings and tables that docs pages add by themselves follow the same language. Names of stories,
your own text, the results of accessibility checks and the messages of the CLI are not translated. To
change the locale of your components, use the [i18n addon](../addons/bundled/i18n.md).

**Differs from Storybook:** Storybook's UI is in English only.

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

## Not yet supported

Change detection (marking stories whose files changed in git), saving args from Controls as a new
story, creating story files from the sidebar, and the sidebar's right-click menu.
