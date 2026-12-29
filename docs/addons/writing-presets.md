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

## The project folder

_Added after 0.1.0-alpha.9 ([what's new](../whats-new.md))._

The options of every preset function also hold `root`, the absolute path of the project. Read the project's files from
there: with `soroe build --cwd <dir>`, `process.cwd()` is another folder. An option that the project calls `root` itself
does not reach the addon.

```ts file=addons/changelog/preset.ts
type Options = { root: string };

export const previewAnnotations = async (entries: string[], { root }: Options) => {
  const text = await Bun.file(`${root}/CHANGELOG.md`).text();
  const file = `${root}/node_modules/.cache/acme-changelog.js`;
  await Bun.write(file, `export const parameters = { changelog: ${JSON.stringify(text)} };`);
  return [...entries, file];
};
```

## Running in the dev server

`experimental_serverChannel(channel, options)` runs once when `soroe dev` starts, as in Storybook.
`channel` has `on`, `once`, `off` and `emit`: events that the addon emits in the catalog UI arrive here,
and events emitted here arrive in the UI and the canvas. Return the channel. Built catalogs have no
server, so it does not run there.

```ts file=addons/lint/preset.ts
import { experimental_getStatusStore, type ServerChannel } from '@soroe/soroe/core-server';

export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

export const experimental_serverChannel = (channel: ServerChannel) => {
  const statuses = experimental_getStatusStore('acme/lint');
  channel.on('acme/lint/run', (storyId: string) => {
    statuses.set([
      {
        storyId,
        typeId: 'acme/lint',
        value: 'status-value:success',
        title: 'Lint',
        description: '',
      },
    ]);
    channel.emit('acme/lint/done', storyId);
  });
  return channel;
};
```

```ts file=addons/lint/manager.ts
import { addons, h, types } from '@soroe/soroe/manager';

addons.register('acme/lint', (api) => {
  addons.add('acme/lint/tool', {
    type: types.TOOL,
    title: 'Lint',
    render: () =>
      h(
        'button',
        { onClick: () => api.emit('acme/lint/run', api.getCurrentStoryData()?.id) },
        'Lint this story',
      ),
  });
});
```

Only pages that the dev server itself served can send events to it.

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

`stories(entries, options)`, also as in Storybook, adds the files to the project's own `stories`, so that nobody has to
list them. Globs start at the project's root.

```ts nocheck
export const stories = (entries: string[]) => [...entries, 'src/**/*.labels.json'];
```

## Adding manifests

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

`experimental_manifests(existing, options)` adds data to the build, as in Storybook. It gets the
[manifests](../ai/manifests.md) so far by name and returns all of them. Each one is written to
`manifests/<name>.json`, and the dev server makes it anew when it is asked for. `options` has the
`manifestEntries` (stories and pages with the `manifest` tag), the story `index` and the project's `root`:

```ts file=addons/owners/preset.ts
type Options = { root: string };

export const experimental_manifests = async (
  existing: Record<string, unknown>,
  { root }: Options,
) => ({ ...existing, owners: { v: 1, files: await Bun.file(`${root}/owners.json`).json() } });
```

An addon's panel or preview file can then `fetch` it. When the function throws, the error is logged and the
build goes on.

## Adding files for the search

_Added after 0.1.0-beta.2 ([what's new](../whats-new.md))._

`experimental_searchFiles(existing, options)` makes the files that an addon's own way to search reads. Storybook has
no such function. It gets the files so far by name and returns all of them, as strings, `Uint8Array`s or `Blob`s. Each one is
written to `soroe-search/<name>`, and the dev server makes them when one is asked for. `options` has the `parts`
(names, descriptions and docs text that the search reads), the story `index` and the project's `root`:

```ts file=addons/synonyms/preset.ts
type Options = {
  parts: { kind: string; id: string; name: string; text: string }[];
};

export const experimental_searchFiles = (
  existing: Record<string, unknown>,
  { parts }: Options,
) => ({
  ...existing,
  'synonyms.json': JSON.stringify(parts.filter(({ kind }) => kind === 'component')),
});
```

The addon's manager file loads them and [adds the results to the search](./addons-api.md#search). When the function
throws, the error is logged and the build goes on. `soroe test` and `--preview-only` builds do not call it.

## Compiling MDX

A preset can also export `mdxCompiler(options)`, which returns (a promise of) a function
`(source, { file, jsxImportSource }) => Promise<string>` that turns an `.mdx` page into a JS
module, with relative imports made absolute. Soroe calls it only when the project has `.mdx`
files. `@soroe/addon-mdx` is such a preset.
