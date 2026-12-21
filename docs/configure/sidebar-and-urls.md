# Sidebar & URLs

## Roots

The first segment of each title is a root. By default roots are shown as section headings, with their
components below. Show them as ordinary folders, or collapse some by default, in
`.web-catalog/manager.ts`:

```ts file=.web-catalog/manager.ts
import { addons } from 'web-catalog/manager';

addons.setConfig({
  sidebar: {
    showRoots: false,
    collapsedRoots: ['guides'],
  },
});
```

## Order

Entries are listed in the order their files are found. Set `storySort` in `web-catalog.config.ts` to
order them; it takes the same values as Storybook's `options.storySort`:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  storySort: {
    // Introduction first, then Components (Button first inside it), then the rest
    order: ['Introduction', 'Components', ['Button', '*'], '*'],
    method: 'alphabetical',
  },
});
```

- `order` lists titles, with nested arrays for their children, and `'*'` for everything not listed.
- `method` is `'configure'` (file order, the default) or `'alphabetical'`.
- A function `(a, b) => number` comparing two index entries can be given instead.

**Not yet supported:** the `'alphabetical-by-kind'` method and the `includeNames` and `locales`
options.

## Custom labels

`sidebar.renderLabel({ id, name, type })` returns the text to show for an entry, for example to strip a
numeric prefix used for ordering:

```ts file=.web-catalog/manager.ts project=labels
import { addons } from 'web-catalog/manager';

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => name.replace(/^\d+-/u, '') },
});
```

## URLs

| URL                                            | Opens                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| `?path=/story/<story id>`                      | A story                                                             |
| `?path=/docs/<docs id>`                        | A docs page                                                         |
| `?path=/settings/about`, `/settings/shortcuts` | The About and Keyboard shortcuts pages                              |
| `&args=key:value;…`                            | Changed args ([format](../writing-stories/args.md#args-in-the-url)) |
| `&globals=key:value;…`                         | Changed globals                                                     |
| `&tags=a;!b`                                   | The sidebar's tag filter                                            |

Ids follow Storybook's rules (see [Naming components](../writing-stories/naming-components-and-hierarchy.md#ids-and-urls)),
so links can be moved between the two tools. Parameters that change the layout for one visit are listed
in [Embed](../sharing/embed.md#embedding-the-catalog-with-a-reduced-ui).

## Hiding entries

Stories without the `dev` tag are not listed, and tags configured with `hideFromSidebar` are hidden for
good (see [Tags](../writing-stories/tags.md)).
