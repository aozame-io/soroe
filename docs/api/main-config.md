# Main config

`soroe.config.ts` (or `.js`) at the project root. Wrap the object in `defineConfig` for types.
Every option is optional.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  storySort: { order: ['Introduction', 'Components', '*'] },
  addons: ['@soroe/soroe/addons/themes'],
  features: { measure: false },
  tags: { experimental: { defaultFilterSelection: 'exclude' } },
  port: 6006,
  outDir: 'catalog-static',
  visual: { threshold: 0.1 },
});
```

| Option                  | Type and default                                                                                                                                                                                                                                                                                      | See                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `title`                 | `string`. Shown at the top of the sidebar                                                                                                                                                                                                                                                             | [Theming](../configure/theming.md) for a logo                                     |
| `stories`               | Globs or `{ directory, files, titlePrefix }`. Default `['src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}', 'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}']`                                                                                                                                            | [Writing stories](../writing-stories/index.md)                                    |
| `docs`                  | Globs. Default `['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}']`. Or Storybook's `{ defaultName, docsMode }` (with the default globs)                                                                                                                                                      | [Writing docs](../writing-docs/index.md)                                          |
| `renderer`              | `'react' \| 'preact' \| 'vue' \| 'svelte' \| 'lit' \| 'angular' \| 'hono' \| 'vanilla'` or a module path. Default: detected from `package.json`                                                                                                                                                       | [Frameworks](../get-started/frameworks/index.md)                                  |
| `framework`             | `{ name: 'react', options: { strictMode: true } }`: a renderer with options, or a Storybook framework package such as `@storybook/react-vite`. Set by the framework presets                                                                                                                           | [React](../get-started/frameworks/react.md#strict-mode)                           |
| `viteConfigPath`        | Path of the Vite config, or `false` for none. Default: `vite.config.*` next to the config                                                                                                                                                                                                             | [Projects that use Vite](../configure/vite.md)                                    |
| `viteFinal`             | `(config, { configType }) => config`: changes the Vite config for the catalog                                                                                                                                                                                                                         | [Projects that use Vite](../configure/vite.md#for-the-catalog-only)               |
| `preview`               | Path of the preview file. Default `.soroe/preview.ts(x)` or `catalog.preview.ts(x)`                                                                                                                                                                                                                   | [Preview](./preview.md)                                                           |
| `manager`               | Path of the manager file. Default `.soroe/manager.ts(x)`                                                                                                                                                                                                                                              | [Features and behavior](../configure/features-and-behavior.md)                    |
| `storySort`             | `{ order, method, locales, includeNames }`, an order array, or a compare function                                                                                                                                                                                                                     | [Sidebar & URLs](../configure/sidebar-and-urls.md)                                |
| `storySorts`            | A list of what `storySort` takes, or `(existing) => list`: each sorter orders what those before it leave equal                                                                                                                                                                                        | [Sidebar & URLs](../configure/sidebar-and-urls.md)                                |
| `addons`                | Package names, paths, or `{ name, options }`                                                                                                                                                                                                                                                          | [Addons](../addons/index.md)                                                      |
| `experimental_indexers` | `(existing) => Indexer[]`: how files of other formats become stories                                                                                                                                                                                                                                  | [Story indexers](#story-indexers)                                                 |
| `typescript`            | `{ reactDocgen: false }` turns docgen off                                                                                                                                                                                                                                                             | [Docgen](../writing-docs/autodocs.md#docgen)                                      |
| `features`              | `{ actions, backgrounds, colorPicker, componentsManifest, controls, highlight, interactions, measure, outline, toolbars, viewport }`, all `true` by default                                                                                                                                           | [Essentials](../essentials/index.md), [Manifests](../ai/manifests.md)             |
| `tags`                  | `{ [tag]: { defaultFilterSelection, hideFromSidebar, hideFromAutodocs, hideFromFilterPanel } }`                                                                                                                                                                                                       | [Tags](../writing-stories/tags.md)                                                |
| `managerMode`           | `'light'` (default) or `'react'`                                                                                                                                                                                                                                                                      | [Storybook addons](../addons/storybook-addons.md)                                 |
| `refs`                  | `{ [id]: { title, url, expanded?, disable? } \| false }`. Dependencies with a `storybook.url` are added by themselves                                                                                                                                                                                 | [Composition](../sharing/composition.md)                                          |
| `compare`               | The same catalog from before a change: a url or `{ url, title?, ref? }`, or a list of them to choose from. `--compare` wins                                                                                                                                                                           | [Compare](../sharing/compare.md)                                                  |
| `share`                 | `{ url, image?, pictures? }`: a title and a picture for links that are pasted elsewhere                                                                                                                                                                                                               | [Links](../sharing/links.md)                                                      |
| `mocks`                 | Module paths or package names, or `{ path, spy }`                                                                                                                                                                                                                                                     | [Mocking modules](../writing-stories/mocking-data-and-modules/mocking-modules.md) |
| `staticDirs`            | Folders served and copied to the build: `'public'` or `{ from, to }`. Default `['public']` if it exists                                                                                                                                                                                               | [Assets](../configure/images-and-assets.md)                                       |
| `favicon`               | Icon of the browser tab: the address of a file in `staticDirs`, or a `data:` or `https:` address. Default: `favicon.svg` or `favicon.ico` of a static folder                                                                                                                                          | [Assets](../configure/images-and-assets.md#the-browser-tabs-icon)                 |
| `previewHead`           | HTML added to the canvas page's `<head>`, or a function `(head) => html`                                                                                                                                                                                                                              | [Assets](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)        |
| `previewBody`           | HTML added at the start of the canvas page's `<body>`, or a function                                                                                                                                                                                                                                  | [Assets](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)        |
| `managerHead`           | HTML added to the catalog UI's `<head>`, or a function                                                                                                                                                                                                                                                | [Assets](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)        |
| `env`                   | `{ NAME: value }` or `(env) => env`: read in stories as `process.env.NAME`. `STORYBOOK_*` variables are passed already                                                                                                                                                                                | [Environment variables](../configure/environment-variables.md)                    |
| `define`                | `{ [expression]: code }`, replaced at build time                                                                                                                                                                                                                                                      | [Environment variables](../configure/environment-variables.md)                    |
| `port`                  | Dev and preview server port. Default `6006`                                                                                                                                                                                                                                                           | [CLI](./cli.md)                                                                   |
| `outDir`                | Build output folder. Default `catalog-static`                                                                                                                                                                                                                                                         | [Publish](../sharing/publish.md)                                                  |
| `logLevel`              | `'trace' \| 'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'`. Default `'info'`; `--loglevel` / `--quiet` win                                                                                                                                                                                       | [CLI](./cli.md)                                                                   |
| `security`              | `{ insecureRemoteIframeEmbed: true }` lets any website embed the dev server ([below](#security))                                                                                                                                                                                                      | [Embed](../sharing/embed.md)                                                      |
| `core`                  | `{ allowedHosts: ['catalog.example.com'] }`: more names the dev server answers to ([below](#security)). `{ crossOriginIsolated: true }`: the dev server sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, so that stories can use `SharedArrayBuffer` | [CLI](./cli.md)                                                                   |
| `build`                 | `{ test: { disableMDXEntries, disableAutoDocs, disableDocgen, disabledAddons } }`: what `build --test` leaves out (the first three default to `true`)                                                                                                                                                 | [CLI](./cli.md)                                                                   |
| `visual`                | Default `parameters.visual`, plus `dir` and `reportDir`                                                                                                                                                                                                                                               | [Visual tests](../writing-tests/visual-testing.md)                                |

Framework presets (`nextjs()`, `nuxt()`, `sveltekit()`, `astro()`) return a partial config to spread
into yours.

Values that do not fit are left out, and the rest of the config counts. `soroe dev` and `soroe build` warn about each one, with
the file, the option and the reason: `soroe.config.ts: port was ignored: 70000 is more than 65535`. A title can have 500
characters. A longer one is cut, also with a warning: `soroe.config.ts: title has 612 characters and was cut to 500`.

An option Soroe does not have gets a warning too, with the name that was most likely meant:
``soroe.config.ts: titel is not an option: did you mean `title`?`` Storybook's own options in the table below get none.

## Security

As in Storybook, the dev server can only be shown in a frame by its own pages and by pages on
`localhost`, so that a website you visit cannot open your local catalog in a hidden frame. Set
`security: { insecureRemoteIframeEmbed: true }` if a page elsewhere has to embed it. Built catalogs
are never restricted.

The dev server reads your sources and runs tests, so it answers only its own page:

- A request must name the server as `localhost`, as an address such as `127.0.0.1`, or as the name
  given to `--host`. Any other name gets `403`. This stops a website from pointing a name of its own at
  your machine (DNS rebinding). To reach the server under another name, for example behind a reverse
  proxy, list it: `core: { allowedHosts: ['catalog.example.com'] }`. `.example.com` also covers every
  subdomain. `allowedHosts: true` turns the check off, which is insecure.
- Requests that change something (opening the editor, a review) and the dev socket
  are refused when another site's page sends them.
- `index.json`, the manifests and the search texts can be read by pages on this machine, so that a local
  catalog can [compose](../sharing/composition.md) this one, and by pages of the allowed hosts. Other
  websites cannot read them.

`soroe preview` follows the first and the last of these rules, because the catalog it serves may not be public yet.

None of this keeps out other machines. With `--host 0.0.0.0` (or any address of your network), whoever
can reach the server can do what the catalog's page can. Use it on a network you trust.

**Differs from Storybook:** `insecureIframeMessaging` is accepted but does nothing. The catalog UI and the
canvas are always on one origin and ignore messages from any other, and a
[composed catalog](../sharing/composition.md) is shown without exchanging messages.

## Story indexers

An indexer reads the files whose path matches `test` and returns the entries of the sidebar. Add one
to turn files that are not CSF into stories. The files must also match `stories`.
`experimental_indexers` gets the indexers so far (the built-in ones, then those of addon presets), and
the first one in the list it returns whose `test` matches a file reads it:

```ts file=soroe.config.ts project=indexers
import { defineConfig, type Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (fileName, { makeTitle }) => {
    const found: Record<string, string> = await Bun.file(fileName).json();
    return Object.keys(found).map((exportName) => ({
      type: 'story',
      exportName,
      // A title of your own goes through makeTitle() too, which adds the `titlePrefix`
      title: makeTitle(),
      tags: ['labels'],
    }));
  },
};

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'src/**/*.labels.json'],
  experimental_indexers: (existing) => [...existing, labels],
});
```

The index is only the list. When a story is shown, the canvas imports the file and renders the export
`exportName`, so the file must become a CSF module: write a [Bun plugin](https://bun.com/docs/bundler/plugins)
that loads it as one, and list it in `bunfig.toml`. An entry can also point somewhere else with
`importPath`: another file, or a `virtual:` module that your plugin resolves.

```ts file=src/components/labelsPlugin.ts project=indexers
import type { BunPlugin } from 'bun';

const labelsPlugin: BunPlugin = {
  name: 'labels',
  setup(build) {
    build.onLoad({ filter: /\.labels\.json$/ }, async ({ path }) => {
      const found: Record<string, string> = await Bun.file(path).json();
      const stories = Object.entries(found).map(
        ([name, text]) => `export const ${name} = { args: { label: ${JSON.stringify(text)} } };`,
      );
      return {
        loader: 'js',
        contents: `import { Button } from './Button';
export default { component: Button };
${stories.join('\n')}`,
      };
    });
  },
};

export default labelsPlugin;
```

An entry has `exportName`, and optionally `name`, `title`, `metaId`, `tags`, `metaTags` (the tags of
docs pages) and `importPath`, as in Storybook.

## Compared with Storybook's `main.ts`

| Storybook                                                         | Soroe                                                                                                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `stories` (including `{ directory, files, titlePrefix }` objects) | `stories`                                                                                                                                      |
| `framework`                                                       | The same for the React, Preact, Vue, Svelte, Angular, web components and HTML packages; a framework preset for Next.js, SvelteKit and TanStack |
| `security`                                                        | The same (`insecureIframeMessaging` has no effect: [Security](#security))                                                                      |
| `staticDirs`                                                      | `staticDirs`                                                                                                                                   |
| `previewHead`, `previewBody`, `managerHead`                       | The same                                                                                                                                       |
| `docs` (`defaultName`, `docsMode`), `build.test`, `logLevel`      | The same                                                                                                                                       |
| `env`                                                             | `env` (and `define` for other expressions)                                                                                                     |
| `typescript.reactDocgen: false`                                   | `typescript.reactDocgen: false` (other `typescript` options are ignored)                                                                       |
| `viteFinal`, and `viteConfigPath` of the builder options          | The same ([Projects that use Vite](../configure/vite.md))                                                                                      |
| `webpackFinal`, `swc`, `babel`, `core.builder`                    | Not needed: Bun compiles TypeScript; bundler plugins go in `bunfig.toml`                                                                       |
| `experimental_indexers`                                           | The same                                                                                                                                       |
| `core.disableTelemetry`                                           | Not needed: nothing is collected                                                                                                               |

**Not yet supported:** Addon presets do not add to
`previewHead`, `previewBody` or `managerHead` (the functions get the empty string).
