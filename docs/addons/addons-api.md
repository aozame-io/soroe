# Addons API

## Manager

Import from `@soroe/soroe/manager` (Storybook: `storybook/manager-api`).

### Registering

- `addons.register(id, (api) => { … })` runs once when the UI starts; add elements inside it.
- `addons.add(id, element)` adds a panel, tool or page ([Addon types](./addon-types.md)).
- `addons.setConfig(options)` configures the UI ([Features and behavior](../configure/features-and-behavior.md)).
- `addons.getChannel()` returns the event channel.

### Hooks

Call hooks from capitalized functions, in the same order on every call, as in React.

| Hook                                                        | Returns                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| `useStorybookApi()`                                         | The API below                                                             |
| `useStorybookState()`                                       | `storyId`, `viewMode`, `path` and more                                    |
| `useParameter(key, defaultValue)`                           | `parameters[key]` of the selected story                                   |
| `useGlobals()`                                              | `[globals, updateGlobals, storyGlobals, userGlobals]`                     |
| `useGlobalTypes()`, `useArgTypes()`                         | The global types, the story's arg types                                   |
| `useArgs()`                                                 | `[args, updateArgs, resetArgs, initialArgs]`                              |
| `useAddonState(id, initial)`, `useSharedState(id, initial)` | `[state, setState]`, shared between the manager and the preview           |
| `useChannel({ event: handler })`                            | `emit`. One subscription per call site, always calling the latest handler |

### API

The `api` passed to `register` and returned by `useStorybookApi()`:

- **Stories**: `getCurrentStoryData`, `getCurrentParameter`, `getData`, `selectStory(idOrTitle, name?)`,
  `navigate(path)`
- **URL**: `getUrlState`, `getQueryParam`
- **Args and globals**: `getGlobals`, `getStoryGlobals`, `getUserGlobals`, `getGlobalTypes`,
  `updateGlobals`, `updateStoryArgs`, `resetStoryArgs`
- **Events**: `emit`, `on` (returns an unsubscribe function), `off`, `once`, `getChannel`
- **State and shortcuts**: `getAddonState`, `setAddonState`, `setAddonShortcut` (`showInMenu: true` also
  lists it in the sidebar menu; users can rebind it on the shortcuts page), `getShortcutKeys`
- **Settings pages and editor**: `changeSettingsTab('about' | 'shortcuts')`, `closeSettings`,
  `openInEditor({ file, line?, column? })` (dev server only)
- **Layout**: `togglePanel`, `togglePanelPosition`, `toggleNav`, `toggleToolbar`, `toggleFullscreen`,
  `getSelectedPanel`, `setSelectedPanel`
- **Notifications**: `addNotification`, `clearNotification`

```ts file=addons/shortcut/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.register('acme/shortcut', (api) => {
  void api.setAddonShortcut('acme/shortcut', {
    label: 'Log the current story',
    defaultShortcut: ['L'],
    actionName: 'log',
    showInMenu: true,
    action: () => {
      console.log(api.getCurrentStoryData()?.id);
    },
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/shortcut'] });
```

### Statuses

As in Storybook, an addon can give stories a status. The sidebar shows an icon on each story with a
status, and its component and group rows show the most critical status below them. Errors and warnings
also colour the row. `experimental_getStatusStore(typeId)` returns a store for one type id (use your
addon's id): `set`, `unset(storyIds?)`, `getAll`, `onAllStatusChange` and `onSelect`. Setting a status
with another type id throws. `experimental_useStatusStore(selector?)` reads them in a `render`
function, and `internal_fullStatusStore` holds every type. The preview has the same store:
`experimental_getStatusStore` from `@soroe/soroe/preview-api`. So has the dev server, from
`@soroe/soroe/core-server`, for the [server part of an addon](./writing-presets.md#running-in-the-dev-server).
Changes in any of them reach the others.

The values are `status-value:` + `pending`, `success`, `new`, `modified`, `affected`, `reviewing`,
`warning`, `error` or `unknown`. The filter panel lists `new`, `modified` and `related` (`affected`)
while statuses of the `storybook/change-detection` type exist, and `reviewing` while a story has one.
`api.addStatusFilters(values, excluded)`, `removeStatusFilters`, `setAllStatusFilters` and
`resetStatusFilters` change the filters. The URL keeps them as `statuses=new;!related`.

While a story has an error or a warning, the dev server's sidebar has a bar at the bottom with a button
for each: it counts them and shows only their stories. Its last button removes the statuses, as
`api.clearStatuses()` does; those of change detection and reviews stay.

```ts file=addons/lint-status/manager.ts
import { addons, experimental_getStatusStore } from '@soroe/soroe/manager';

addons.register('acme/lint', () => {
  experimental_getStatusStore('acme/lint').set([
    {
      storyId: 'button--primary',
      typeId: 'acme/lint',
      value: 'status-value:warning',
      title: 'Lint',
      description: 'Two lint warnings',
    },
  ]);
});
```

### Search

_Added after 0.1.0-beta.2 ([what's new](../whats-new.md))._

`experimental_setSearchSource(source)` adds a section with an addon's own results to the
[search window](../get-started/browse-stories.md#search-in-docs-and-descriptions). Storybook has no such function. There is one source; a
later call replaces it. Files for it come from [`experimental_searchFiles`](./writing-presets.md#adding-files-for-the-search) of the
addon's preset:

```ts file=addons/synonyms/manager.ts
import { experimental_setSearchSource, type SearchFinding } from '@soroe/soroe/manager';

const SYNONYMS = new Map([
  ['modal', 'dialog'],
  ['dropdown', 'select'],
]);

let components: Promise<SearchFinding[]> | undefined;
async function load(): Promise<SearchFinding[]> {
  const response = await fetch('./soroe-search/synonyms.json');
  return response.json();
}

experimental_setSearchSource({
  title: () => 'Synonyms',
  loading: () => 'Getting ready…',
  find: async (query) => {
    const meant = SYNONYMS.get(query.toLowerCase());
    if (meant === undefined) return [];
    components ??= load();
    return (await components).filter(({ name }) => name.toLowerCase().includes(meant));
  },
  isFirst: () => true,
});
```

- `title()` is the heading of the section, and `loading()` stands next to it until the first results are there.
- `find(query)` returns the results, best first, in the shape of the preset's `parts`. It is called when the typing pauses. When it
  rejects, the section goes away and the search by words stays.
- `isFirst(query, titles)` tells whether the section stands above the results by words. `titles` are the first of those. A section
  below them is shown only when there are fewer than five.
- `refresh()`, if there is one, is called when the sources change in the dev server.

At most five results are shown.

### Building UI

`render` functions return DOM. `h(tag, attributes, ...children)` creates elements; `toolButton`,
`toolSelect` (a button that opens a list of values), `toolMenu` (a list of checkboxes), `toolSeparator` and `icon` match the built-in toolbar.

- `toolButton({ icon, label, onClick, pressed, disabled })`: `label` is the name and the tooltip. Give `pressed` only to a tool that
  is on or off.
- `toolMenu({ icon, label, items, onToggle, disabled }, ...children)`: the children go below the checkboxes.

`@soroe/soroe/ui` has the parts for the inside of a panel or a page, the same ones that Soroe's own screens use. They follow
the catalog's theme and work in the preview too (_added after 0.1.0-beta.2_):

- Buttons and links: `button`, `buttonLink`, `iconButton`, `tool`, `toolLink`
- Fields: `textField`, `textArea`, `selectField`, `fileField`, `switchField`, `choice` and `choices` (checkboxes and radio buttons),
  `setInvalid`
- Tabs: `tabList`, `tab`, `selectTab`
- Text and data: `table`, `tableSection`, `disclosure`, `badge`, `kbd`, `muted`, `empty`, `errorBox`, `panelHeader`, `icon` with `drawing`

The links, `iconButton`, `fileField`, the tabs, `table`, `tableSection`, `disclosure` and `kbd` were added after 0.1.0-beta.3, and so were the
attributes of `button`: `emphasis` (`strong` or `quiet`), `tone: 'danger'` and `size` (`s` or `l`). In 0.1.0-beta.3 they were `tone: 'primary'`
and `quiet`. Each part returns an element, so it goes into `h` like any other child:

```ts nocheck
import { button, textField } from '@soroe/soroe/ui';

const name = textField({ 'aria-label': 'Name' });
h('div', {}, name, button({ onClick: () => save(name.value) }, 'Save'));
```

To use a framework, create an element and mount into it yourself.

## Preview

Import from `@soroe/soroe/preview-api` (Storybook: `storybook/preview-api`). A preview module exports
the same annotations as a preview file: `decorators`, `parameters`, `globalTypes`, `initialGlobals`,
`loaders`, `beforeEach`, `afterEach`, `beforeAll`, `argTypes`, `tags`.

- **Hooks**, for decorators and render functions: `useArgs`, `useGlobals`, `useParameter`,
  `useStoryContext`, `useChannel`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useState`,
  `useReducer`.
- **`makeDecorator({ name, parameterName, wrapper, skipIfNoParametersOrOptions })`**, as in Storybook:
  `withX` works as a decorator (reading `parameters[parameterName]`, skipped by `disable: true`) and
  `withX(options)` returns one.
- **Channel**: `addons.getChannel()` with `emit`, `on`, `off` and `once`. Events reach both the manager
  and the preview. Payloads must be structured-cloneable (no functions or DOM nodes).
- To apply an addon's preview in portable stories, pass it to `setProjectAnnotations([addonPreview, preview])`.

`onStoryRendered`, `onStoryFinished`, `onStoryCleanup`, `onDocsRendered` and
`definePreviewAddon({ setup })` also exist; they are specific to Soroe. Listening to the
`STORY_RENDERED` and similar events on the channel does the same and also works in Storybook. `onDocsRendered`
gets the page's index entry and its parameters. `storyFrame(id)`, also specific to Soroe, returns an iframe that
shows a story with the globals on screen; `storyFrame(id, { until: 2 })` stops its play function after two
interactions, and `storyFrame(id, { args })` [gives the story other args](#args-of-a-story-frame). `walkPlay(iframe, id, visit)` plays a story in an iframe of your page and calls `visit` before the first
interaction and after each, with the labels of what has run (`done`) and the story's `document`. It resolves to how that
ended (_after 0.1.0-alpha.9_; nothing before):

| `status`    | Meaning                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `'passed'`  | The play function ran to its end                                                                                                         |
| `'failed'`  | The story could not be drawn, or its play function threw. `error` is the message. `visit` also gets the page where an interaction failed |
| `'stopped'` | The walk ended before the play function did, and `error` says why: the iframe left the page, the story took too long, or `visit` threw   |

```ts nocheck
const end = await walkPlay(iframe, id, visit);
if (end.status !== 'passed') console.warn(end.error);
```

`loadStory(id)`, specific to Soroe as well, loads a story so that another story can draw it as a part of itself. It
resolves to the story's `component`, `args`, `argTypes` and `parameters`, with `prepare(context)`, which runs its
loaders and `beforeEach`, and `render(changes, context, loaded)`, which draws it with its decorators and `changes`
over its args. `createElement(type, props)` makes an element with the catalog's own JSX renderer (React, Preact or
hono/jsx; it throws with any other).

### Args of a story frame

_Added after 0.1.0-alpha.9 ([what's new](../whats-new.md))._

`storyFrame(id, { args })` shows a story with some of its args replaced. `updateFrameArgs(iframe, changes)` changes them
later, and `resetFrameArgs(iframe, names?)` goes back to the story's own args, all of them or only the named ones:

```ts nocheck
import { resetFrameArgs, storyFrame, updateFrameArgs } from '@soroe/soroe/preview-api';

const frame = storyFrame('button--primary', { args: { label: 'Send' } });
document.body.append(frame);

updateFrameArgs(frame, { label: 'Sent', disabled: true });
resetFrameArgs(frame, ['disabled']);
```

- They can be called at any time, also before the iframe has loaded, and the args stay when it loads again.
- An arg replaces the story's own as a whole: objects and lists are not merged. `undefined` removes the arg.
- Args must be structured-cloneable, so functions and elements throw.
- A change draws the story again without running its play function.

## Events

`@soroe/soroe/core-events` exports Storybook's event names, with the same values: `STORY_CHANGED`,
`STORY_PREPARED`, `STORY_RENDERED`, `STORY_FINISHED`, `STORY_ERRORED`, `DOCS_RENDERED`,
`STORY_ARGS_UPDATED`, `GLOBALS_UPDATED`, `SET_GLOBALS` (once, when the preview is ready, with
`{ globals, globalTypes }`), `UPDATE_STORY_ARGS`, `RESET_STORY_ARGS`, `UPDATE_GLOBALS`,
`FORCE_RE_RENDER`, `FORCE_REMOUNT`, `SELECT_STORY`, `SHARED_STATE_CHANGED`, `SHARED_STATE_SET`.

Prefix your own events with your addon's id (`acme/notes/highlight`).

## Differences from Storybook

- In the default UI, `render` returns DOM rather than React elements, and the hooks are
  Soroe's own implementation. React addons can run in the
  [compatibility mode](./storybook-addons.md).
- Manager hooks cannot hold component state with `useState`; keep state in `useAddonState` or in your
  own variables.
- Internal API methods (`getElements`, `expandAll`...) and `storybook/internal/components` are not
  available in the default UI.
