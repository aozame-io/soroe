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
import { addons, h, types, useParameter } from 'web-catalog/manager';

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

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  addons: [{ name: './addons/notes', options: { compact: true } }],
});
```

Paths returned by a preset are relative to the preset file. Other preset functions from Storybook
(`viteFinal`, `webpackFinal`, `babel`, `managerHead`...) are not called: Bun does the bundling, and
bundler plugins go in `bunfig.toml`.

## Compiling MDX

A preset can also export `mdxCompiler(options)`, which returns (a promise of) a function
`(source, { file, jsxImportSource }) => Promise<string>` that turns an `.mdx` page into a JS
module, with relative imports made absolute. web-catalog calls it only when the project has `.mdx`
files. `web-catalog-addon-mdx` is such a preset.
