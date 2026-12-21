# Features and behavior

The catalog UI is configured with `addons.setConfig()` in `.web-catalog/manager.ts`. The option names
are Storybook's.

```ts file=.web-catalog/manager.ts
import { addons } from 'web-catalog/manager';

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
| `navSize`                             | Sidebar width in pixels                                                                |
| `bottomPanelHeight`                   | Height of the panel at the bottom                                                      |
| `rightPanelWidth`                     | Width of the panel on the right                                                        |
| `panelPosition`                       | `'bottom'` or `'right'`                                                                |
| `showNav`, `showPanel`, `showToolbar` | Initial visibility. A choice the user made in the UI wins                              |
| `enableShortcuts`                     | `false` turns keyboard shortcuts off                                                   |
| `selectedPanel`                       | Panel selected at start, by id                                                         |
| `toolbar.<id>.hidden`                 | Hides a toolbar tool                                                                   |
| `sidebar`                             | `showRoots`, `collapsedRoots`, `renderLabel` ([Sidebar & URLs](./sidebar-and-urls.md)) |
| `theme`                               | The UI theme ([Theming](./theming.md))                                                 |
| `layoutCustomisations`                | Functions that decide the layout per story (below)                                     |

Toolbar ids: `sidebar`, `remount`, `zoom`, `storybook/background`, `storybook/outline`,
`storybook/viewport`, `storybook/measure-addon/tool`, `fullscreen`, `eject`, `copy`, `addons`,
`renderTime`, and those of addons.

## Per-story layout

`layoutCustomisations` decides whether the sidebar, toolbar and panel are shown, based on the current
state. Return `undefined` to keep what the user chose:

```ts file=.web-catalog/manager.ts project=custom
import { addons } from 'web-catalog/manager';

addons.setConfig({
  layoutCustomisations: {
    // No toolbar on docs pages
    showToolbar: (state, defaultValue) => (state.viewMode === 'docs' ? false : defaultValue),
  },
});
```

## Turning features off

Built-in tools and panels are turned off in `web-catalog.config.ts`, with `features`
([Essentials](../essentials/index.md)).

## Not yet supported

Change detection (marking stories whose files changed in git), saving args from Controls as a new
story, creating story files from the sidebar, and the sidebar's right-click menu.
