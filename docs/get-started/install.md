# Install

Add Soroe as a development dependency and let it create a starting point:

```sh
bun add -d @soroe/soroe
bunx soroe init
```

`init` writes these files, and leaves any file that already exists alone:

| File                              | Purpose                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `soroe.config.ts`                 | Where stories live, which renderer to use, the catalog title, the order of the sidebar ([reference](../api/main-config.md)) |
| `.soroe/preview.ts`               | Settings shared by every story: parameters, decorators, global CSS ([reference](../api/preview.md))                         |
| `src/stories/Example.stories.tsx` | An example button with two stories, written for your renderer (`.ts` for Vue, Svelte, Lit, Angular, Astro and plain HTML)   |
| `src/stories/Button.vue`          | The component of the example, where components are files of their own (`Button.svelte`, `Button.astro`)                     |
| `bunfig.toml`                     | The plugin that compiles the component files. Only for Vue, Svelte, Angular and the frameworks below                        |

The renderer is picked from your `package.json`: the first of React (`react` and `react-dom`),
Preact, Vue, Svelte, Lit, Angular and hono found in your dependencies, and plain HTML when none is. Set
`renderer` in the config file to choose another one (see [Frameworks](./frameworks/index.md)).

A Next.js, Nuxt, SvelteKit or Astro project (`next`, `nuxt`, `@sveltejs/kit` or `astro` in the dependencies)
gets the preset of its framework in the config instead of `renderer`
([Frameworks](./frameworks/index.md#meta-frameworks)).

`init` does not change a `bunfig.toml` the project already has: it prints the lines to add to it. A Vue or
Svelte project whose `vite.config.*` has the Vite plugin for its components gets none, as Soroe reads the
plugin there ([Projects that use Vite](../configure/vite.md)).

Plain `tsc` does not know what a `.vue`, `.svelte` or `.astro` import is, so it reports one in the example. The page of
your framework has the declaration to add ([Vue](./frameworks/vue.md), [Svelte](./frameworks/svelte.md),
[Astro](./frameworks/astro.md)). `vue-tsc` and `svelte-check` need nothing.

## Packages

| Package on npm                                                               | Install it for                                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`@soroe/soroe`](https://www.npmjs.com/package/@soroe/soroe)                 | The catalog and the `soroe` command                                             |
| [`@soroe/addon-a11y`](https://www.npmjs.com/package/@soroe/addon-a11y)       | [Accessibility checks](../writing-tests/accessibility-testing.md) with axe-core |
| [`@soroe/addon-mdx`](https://www.npmjs.com/package/@soroe/addon-mdx)         | [MDX pages](../writing-docs/mdx.md)                                             |
| [`@soroe/eslint-plugin`](https://www.npmjs.com/package/@soroe/eslint-plugin) | [Lint rules](../configure/integration/eslint-plugin.md) for story files         |

Only the first one is required. Every release publishes all of them with the same version, so keep them
on the same one. Until 1.0, a new minor version such as 0.2.0 can change how something works; [What's new](../whats-new.md)
lists what each release adds and changes.

### Pre-releases

Versions that are not final yet are published under their own tags and never replace the default
one. There is not always one: `bun info @soroe/soroe dist-tags` lists the tags that exist. Install one
to try upcoming changes early:

```sh
bun add -d @soroe/soroe@rc      # release candidate: expected to become the next release unchanged
bun add -d @soroe/soroe@beta    # feature complete, still being tested
bun add -d @soroe/soroe@alpha   # work in progress: APIs may still change
```

Give the addons and the lint plugin the same tag (`@soroe/addon-mdx@beta` with `@soroe/soroe@beta`).

## Start the catalog

```sh
bunx soroe dev
```

The dev server listens on <http://localhost:6006>. Add, change or delete a story file and the
catalog updates without a reload. Use `-p` to pick another port and `--open` to open a browser.

To produce a static site you can host anywhere:

```sh
bunx soroe build     # writes catalog-static/
bunx soroe preview   # serves catalog-static/ to check it
```

See [Publish](../sharing/publish.md) for hosting, and the [CLI reference](../api/cli.md) for every
command and option.

## Without Bun

You can install Soroe with any package manager. The `soroe` command is a small Node.js
script that looks for Bun and runs the catalog with it:

```sh
npm i -D @soroe/soroe    && npx soroe dev
pnpm add -D @soroe/soroe && pnpm exec soroe dev
yarn add -D @soroe/soroe && yarn soroe dev
```

It uses, in order: the path in `SOROE_BUN`, the Bun that started it, a Bun 1.5.0 or later on
your `PATH`, an `@oven/bun-<os>-<cpu>` package or a `bun` package you installed yourself, and finally
a copy it downloads once through npm (`npm pack`) and keeps in `~/.cache/soroe` (set
`SOROE_CACHE_DIR` to change it). The download is pinned to a version and checked against a
sha512 hash. Set `SOROE_DEBUG=1` to print which Bun was chosen.

The Bun binaries are optional peer dependencies, so no package manager installs them on its own:
projects that already have Bun do not download 80 MB they never use. There is no install script,
so pnpm does not ask you to approve one.

- Offline machines: put Bun on the `PATH`, or add `@oven/bun-<os>-<cpu>` to your dev dependencies.
- Yarn Plug'n'Play is not supported (Bun cannot read packages from zip files). Set
  `nodeLinker: node-modules` in `.yarnrc.yml`.

## Add it to an existing Storybook project

Soroe reads the same story files. Point `stories` at them, move the content of
`.storybook/preview.ts` to `.soroe/preview.ts`, and change the imports. The
[migration guide](../migration.md) has the full list.
