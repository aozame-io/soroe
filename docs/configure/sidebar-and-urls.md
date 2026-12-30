# Sidebar & URLs

## Width

Drag the right edge of the sidebar to resize it. Dragged all the way to the left, the sidebar hides.
The sidebar button at the start of the toolbar then brings it back, as does dragging from the left
edge of the window. While the toolbar is hidden too, a button appears on that edge instead. The
sidebar's edge also takes the keyboard: focus it with Tab, then use ← and → (with Shift for bigger steps), Home
to hide the sidebar and End for the widest size. The width is kept in the browser. Before anyone
drags it, it is `navSize` from [Features and behavior](./features-and-behavior.md).

## Roots

The first segment of each title is a root. By default roots are shown as section headings, with their
components below. Show them as ordinary folders, or collapse some by default, in
`.soroe/manager.ts`:

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: {
    showRoots: false,
    collapsedRoots: ['guides'],
  },
});
```

## Order

Entries are listed in the order their files are found: pattern by pattern of `stories`, each
pattern's files by path, and each file's stories in the order they are written (its docs page first).
Pages that only `docs` finds come after all of these, so a welcome page is at the end until you list it first.
Set `storySort` in `soroe.config.ts` to order them; it takes the same values as Storybook's
`options.storySort` and sorts the same way:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySort: {
    // Introduction first, then Components (Button first inside it), then the rest
    order: ['Introduction', 'Components', ['Button', '*'], '*'],
    method: 'alphabetical',
  },
});
```

- `order` lists titles, with nested arrays for their children, and `'*'` for everything not listed.
  An array right after `'*'` orders the children of every unlisted title. The array can also be
  given on its own (`storySort: ['Introduction', '*']`).
- `method` is `'configure'` (file order, the default) or `'alphabetical'`. Alphabetical compares
  numbers as numbers (`Item 2` before `Item 10`) and ignores case.
- `locales` sets the language used to compare names alphabetically (for example `'ru-RU'`).
- `includeNames: true` also sorts the stories of a title by name; otherwise they keep file order.
- A title comes before the titles nested under it (`Forms` before `Forms/Input`).
- In the sidebar, top-level titles without a group (`Introduction`) come before the groups shown as
  section headings, as in Storybook.
- A function `(a, b) => number` comparing two index entries can be given instead.

`storySorts` takes several of these, as in Storybook 11.1. Each sorter only decides the order of the
entries that the sorters before it consider equal, so the following shows `Introduction` first and
everything else alphabetically:

```ts file=soroe.config.ts project=sorts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySorts: [{ order: ['Introduction'] }, { method: 'alphabetical' }],
});
```

With both options set, `storySort` comes first. `storySorts` can also be a function that is given the
sorters so far and returns the whole list: `(existing) => [{ order: ['Introduction'] }, ...existing]`.

## Custom labels

`sidebar.renderLabel({ id, name, type })` returns the text to show for an entry, for example to strip a
numeric prefix used for ordering:

```ts file=.soroe/manager.ts project=labels
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => name.replace(/^\d+-/u, '') },
});
```

The labels are drawn again when a global changes, so they can
follow the language of the toolbar:

```ts nocheck
import { addons } from '@soroe/soroe/manager';

const JAPANESE = { Components: 'コンポーネント', Disabled: '使用不可' };
let locale = () => undefined;

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => (locale() === 'ja' ? JAPANESE[name] : undefined) },
});
addons.register('acme/labels', (api) => {
  locale = () => api.getGlobals().locale;
});
```

## URLs

| URL                                                                                     | Opens                                                                                                              |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `?path=/story/<story id>`                                                               | A story                                                                                                            |
| `?path=/docs/<docs id>`                                                                 | A docs page                                                                                                        |
| `?path=/grid/`, `?path=/grid/<group>`                                                   | [All components side by side](../get-started/browse-stories.md#see-components-side-by-side), or those of one group |
| `?path=/settings/about`, `/settings/shortcuts`, `/settings/language`, `/settings/theme` | The pages of the settings menu                                                                                     |
| `&args=key:value;…`                                                                     | Changed args ([format](../writing-stories/args.md#args-in-the-url))                                                |
| `&globals=key:value;…`                                                                  | Changed globals                                                                                                    |
| `&tags=a;!b`                                                                            | The sidebar's tag filter                                                                                           |
| `&statuses=new;!related`                                                                | The sidebar's status filter                                                                                        |
| `&compare=slider`                                                                       | The story [before and after a change](../sharing/compare.md): `slider`, `side` or `diff`                           |

Ids follow Storybook's rules (see [Naming components](../writing-stories/naming-components-and-hierarchy.md#ids-and-urls)),
so links can be moved between the two tools. Parameters that change the layout for one visit are listed
in [Embed](../sharing/embed.md#embedding-the-catalog-with-a-reduced-ui).

## Hiding entries

Stories without the `dev` tag are not listed, and tags configured with `hideFromSidebar` are hidden for
good (see [Tags](../writing-stories/tags.md)).
