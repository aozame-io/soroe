# Write a preset

A preset decides which files an addon loads, and can use the options the project passes with
`{ name, options }`. Export it as `<addon>/preset` (or point `addons` at the preset file directly).

```ts file=addons/notes/preset.ts
type Options = { compact?: boolean };

/** Files added to the catalog UI. */
export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

/** Files added to the canvas, composed before the project's preview file. */
export const previewAnnotations = (entries: string[] = [], options: Options = {}) => [
  ...entries,
  options.compact === true ? './preview-compact.ts' : './preview.ts',
];
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function Notes(): HTMLElement {
  return h('div', { style: 'padding: 12px' }, String(useParameter('notes', '')));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => Notes() });
});
```

```ts file=addons/notes/preview.ts
export const parameters = { notes: '' };
```

```ts file=addons/notes/preview-compact.ts
export const parameters = { notes: '', layout: 'centered' };
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: './addons/notes', options: { compact: true } }],
});
```

Paths returned by a preset are relative to the preset file. Other preset functions from Storybook
(`viteFinal`, `webpackFinal`, `babel`, `managerHead`...) are not called: Bun does the bundling, and
bundler plugins go in `bunfig.toml`.

## Indexing other story formats

`experimental_indexers(existing, options)` returns the list of indexers, as in Storybook. It runs
before the one of the project's config. See
[Story indexers](../api/main-config.md#story-indexers).

```ts file=addons/labels/preset.ts
import type { Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (_fileName, { makeTitle }) => [
    { type: 'story', exportName: 'Default', title: makeTitle() },
  ],
};

export const experimental_indexers = (existing: Indexer[]) => [...existing, labels];
```

## Compiling MDX

A preset can also export `mdxCompiler(options)`, which returns (a promise of) a function
`(source, { file, jsxImportSource }) => Promise<string>` that turns an `.mdx` page into a JS
module, with relative imports made absolute. Soroe calls it only when the project has `.mdx`
files. `@soroe/addon-mdx` is such a preset.
