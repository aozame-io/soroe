# Install

Add Soroe as a development dependency and let it create a starting point:

```sh
bun add -d @soroe/soroe
bunx soroe init
```

`init` writes three files, and leaves any file that already exists alone:

| File                              | Purpose                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------- |
| `soroe.config.ts`                 | Where stories live, which renderer to use, the catalog title ([reference](../api/main-config.md))   |
| `.soroe/preview.ts`               | Settings shared by every story: parameters, decorators, global CSS ([reference](../api/preview.md)) |
| `src/stories/Example.stories.tsx` | An example component with two stories (`.ts` when the project does not use React)                   |

The renderer is picked from your `package.json`: the first of React (`react` and `react-dom`),
Preact, Vue, Svelte, Lit and hono found in your dependencies, and plain HTML when none is. Set
`renderer` in the config file to choose another one (see [Frameworks](./frameworks.md)).

### Pre-releases

Versions that are not final yet are published under their own tags and never replace the default
one. Install one to try upcoming changes early:

```sh
bun add -d @soroe/soroe@rc      # release candidate: expected to become the next release unchanged
bun add -d @soroe/soroe@beta    # feature complete, still being tested
bun add -d @soroe/soroe@alpha   # work in progress: APIs may still change
```

Keep the addons and the lint plugin on the same version as `soroe` (for example
`@soroe/addon-mdx@beta` with `@soroe/soroe@beta`): every package is released together with one version.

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
