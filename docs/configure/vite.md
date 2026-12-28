# Projects that use Vite

_Added after 0.1.0-alpha.5 ([what's new](../whats-new.md))._

An app that is built with Vite or tested with Vitest needs no second setup. When there is a `vite.config.*`
next to `soroe.config.ts`, `soroe dev`, `soroe build` and `soroe test` read it, and stories see what the app sees:

| In the Vite config or code                                                            | In the catalog                                                                                            |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `resolve.alias`, `resolve.tsconfigPaths`                                              | The same aliases, in scripts and stylesheets                                                              |
| `define`, `.env` files, `envDir`, `envPrefix`, `import.meta.env`                      | The same values. The mode is `development` in `soroe dev`, `production` in `soroe build` and `soroe test` |
| `plugins`                                                                             | Their `resolveId`, `load` and `transform` hooks run, in Vite's order                                      |
| `css.preprocessorOptions`, `css.postcss`, `css.modules.localsConvention`              | The same                                                                                                  |
| `publicDir`                                                                           | Served and copied, unless `staticDirs` is set                                                             |
| `server.proxy`                                                                        | `soroe dev` passes the same requests on, WebSockets included                                              |
| `server.headers`                                                                      | Sent with the pages and static files of `soroe dev`                                                       |
| `build.sourcemap`, `build.minify: false`                                              | Apply to `soroe build`                                                                                    |
| The JSX import source (`oxc.jsx.importSource`, `esbuild.jsxImportSource`)             | The same                                                                                                  |
| `import.meta.glob()`, dynamic imports with variables, `new URL('…', import.meta.url)` | Work as in Vite                                                                                           |
| `?raw`, `?url`, `?inline`, `?no-inline`, `?worker`, `?sharedworker`                   | Work as in Vite                                                                                           |

With `@vitejs/plugin-vue` or `@sveltejs/vite-plugin-svelte` in the config, `.vue` and `.svelte` files need no
`bunfig.toml`. Tailwind CSS works through `@tailwindcss/vite`.

With React Router's plugin (`reactRouter()`) in the config, route modules work in stories: see
[React Router](../get-started/frameworks/react-router.md). For TanStack Router and TanStack Start, see
[TanStack](../get-started/frameworks/tanstack-react.md).

Vite itself does not run: Soroe reads the config with the Vite your project has installed (tested with 5, 6 and 8),
and Bun does the bundling. Reading the config takes 0.1 to 0.2 seconds at the start of a small project.

## For the catalog only

`viteFinal` gets the project's Vite config and returns the one for the catalog, as in Storybook. It also works
without a `vite.config.*`, as long as Vite is installed:

```ts nocheck
import { fileURLToPath } from 'node:url';

import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  viteFinal: (config, { configType }) => ({
    ...config,
    define: { ...config.define, __IN_CATALOG__: 'true' },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }),
});
```

`viteConfigPath` names a config in another place, and `viteConfigPath: false` reads none:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ viteConfigPath: false });
```

What `soroe.config.ts` says itself (`define`, `staticDirs`) wins over the Vite config.

## Vitest

`@soroe/soroe/vitest` runs the stories as tests of your Vitest: see [Vitest and bun test](../writing-tests/integrations/vitest.md).
There Vite does all the work, so every plugin applies.

## What does not work

- **Plugins that work on Vite's finished bundle** (`renderChunk`, `generateBundle`, `emitFile`, `transformIndexHtml`) or need its dev
  server (`configureServer`, `handleHotUpdate`). For UnoCSS and StyleX, use their PostCSS plugins.
- **The other `server` and `build` settings, `optimizeDeps`, `ssr` and `worker`** have no effect. The catalog is a
  site of its own, as in Storybook: its port, host and HTTPS come from [the CLI](../api/cli.md)
  (`--port`, `--host`, `--https`) and its output folder from `--out`, so `server.port`, `server.host`, `server.https`,
  `server.open`, `server.cors`, `build.outDir`, `build.target` and `build.rollupOptions` are not read.
- **Proxy options that are functions of Vite's own proxy** (`configure`, `bypass`, `selfHandleResponse`) are ignored
  with a warning. `target`, `changeOrigin`, `rewrite`, `headers`, `secure` and `ws` work. For a story that must not
  depend on a running backend, [mock the requests](../writing-stories/mocking-data-and-modules/mocking-network-requests.md).
- **Packages in `node_modules`** are not given to the plugins, apart from aliases and the modules that plugins make up.
- **Plugins of frameworks** (React Router, TanStack Start, Remix, Astro) are left out, because they build the whole app
  with its server. React Router, TanStack, SvelteKit, Next.js, Nuxt and Astro have
  [support of their own](../get-started/frameworks/index.md); Remix does not.
- **Plugins that write a library's type declarations** (`vite-plugin-dts`, `unplugin-dts`) are left out. Their files are
  written with Vite's bundle, which Soroe never makes, and they would type-check the whole project on every build.
- **`bun test`** does not read the Vite config; Vitest and `soroe test` do.
- `css.modules` other than `localsConvention`, `?init` of WebAssembly, and
  [module mocks](../writing-stories/mocking-data-and-modules/mocking-modules.md) named through an alias that only Vite knows.

On the dev server, restart after a change to the Vite config. A new file that an `import.meta.glob()` matches shows once
the file with the glob is saved.
