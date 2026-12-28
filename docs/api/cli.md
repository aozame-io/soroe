# CLI

```text
soroe <command> [options]
```

Run it with `bunx soroe`, `npx soroe`, `pnpm exec soroe` or `yarn soroe`.

| Command                  | What it does                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dev`                    | Starts the dev server with live updates (the default command)                                                                                                                                     |
| `build`                  | Builds a static catalog into `--out` (default `catalog-static`)                                                                                                                                   |
| `preview`                | Serves a built catalog, with the cache headers a host should use                                                                                                                                  |
| `test [text]`            | Renders every story in headless Chrome, runs play functions and a11y checks; exits 1 on failure. `text` filters by story id or title; a `text` that matches no story also exits 1                 |
| `index`                  | Prints the story index (`index.json`) to stdout                                                                                                                                                   |
| `figma pull`             | Saves the Figma frames that stories name as SVG files into a static folder, for the Design panel; `-o <dir>` names the folder ([Design](../addons/bundled/design.md#frames-saved-in-the-catalog)) |
| `mcp <url \| folder>`    | An MCP server over stdio for a published or built catalog ([MCP server](../ai/mcp.md#a-built-catalog))                                                                                            |
| `skills [id]`            | Prints the skills for AI agents; `skills install` writes them and an `AGENTS.md` section ([Agent skills](../ai/skills.md))                                                                        |
| `tools [toolset] [tool]` | Tools for AI agents: component docs from the stories ([Agent tools](../ai/tools.md))                                                                                                              |
| `init`                   | Writes a config, a preview file and an example story                                                                                                                                              |
| `init addon [name]`      | Writes a local addon into `addons/<name>/`                                                                                                                                                        |

| Option                       | Applies to         | Meaning                                                                                                                                                                                                                                                                             |
| ---------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <dir>`                | all                | Project root (default: the current directory)                                                                                                                                                                                                                                       |
| `-c, --config-dir <dir>`     | all but `init`     | Folder with `soroe.config.*`, `preview.*` and `manager.*` ([below](#a-config-folder))                                                                                                                                                                                               |
| `-p, --port <n>`             | `dev`, `preview`   | Port (default 6006, or `port` in the config)                                                                                                                                                                                                                                        |
| `--host <host>`              | `dev`, `preview`   | Host name to listen on (default `localhost`). Other machines that reach it can do what you can ([security](./main-config.md#security))                                                                                                                                              |
| `-o, --out <dir>`            | `build`, `preview` | Output folder: where `build` writes and `preview` serves from (default `catalog-static`, or `outDir` in the config). `--output-dir` is the same. `build` refuses a folder that holds the project, a story file or a `staticDirs` folder, because it empties its output folder first |
| `--renderer <name>`          | all                | Overrides `renderer`                                                                                                                                                                                                                                                                |
| `--open`                     | `dev`, `preview`   | Opens a browser                                                                                                                                                                                                                                                                     |
| `--initial-path <path>`      | `dev`, `preview`   | The page `--open` shows first, for example `/docs/intro--docs`                                                                                                                                                                                                                      |
| `--exact-port`               | `dev`              | Fails when the port is taken (by default the next free port is used)                                                                                                                                                                                                                |
| `--https`                    | `dev`, `preview`   | Serves over HTTPS, with `--ssl-cert <file>` and `--ssl-key <file>` (and `--ssl-ca <file>`)                                                                                                                                                                                          |
| `--docs`                     | `dev`, `build`     | Only docs pages in the sidebar (`docs.docsMode`)                                                                                                                                                                                                                                    |
| `--preview-only`             | `dev`, `build`     | The canvas without the catalog UI ([below](#preview-only))                                                                                                                                                                                                                          |
| `--compare <url>`            | `dev`, `build`     | Compares stories with the catalog at this address, before and after. Repeat it, as `<title>=<url>`, for [several points in the past](../sharing/compare.md#several-points-in-the-past) ([Compare](../sharing/compare.md))                                                           |
| `--review <ref>`             | `build`            | Adds a page with the stories changed since this git ref. Repeat it, one for each `--compare`, for [a list for each point](../sharing/compare.md#what-changed-since-each-point) ([Compare](../sharing/compare.md#the-stories-that-changed))                                          |
| `--mcp <host>`               | `build`            | Adds the function that answers `/mcp` on this host: `cloudflare` ([MCP server](../ai/mcp.md#a-built-catalog))                                                                                                                                                                       |
| `--test`                     | `build`            | Leaves docs pages and docgen out, for a catalog that only runs tests (`build.test` in the config)                                                                                                                                                                                   |
| `--check`                    | `build`            | Reports whether the catalog builds, and writes no output ([below](#check-the-build))                                                                                                                                                                                                |
| `--ci`                       | `dev`, `preview`   | CI mode: never opens a browser                                                                                                                                                                                                                                                      |
| `--smoke-test`               | `dev`              | Exits once the server has started: 0, or 1 when stories failed to index                                                                                                                                                                                                             |
| `--stats-json [dir]`         | `build`            | Writes Bun's bundle metafile of the preview as `preview-stats.json` (default: the output folder)                                                                                                                                                                                    |
| `--loglevel <level>`         | all                | `trace`, `debug`, `info` (default), `warn`, `error` or `silent`. Also `logLevel` in the config                                                                                                                                                                                      |
| `--quiet`                    | all                | Only warnings and errors (`--loglevel warn`); `dev` still prints its address                                                                                                                                                                                                        |
| `--debug`                    | all                | More output (`--loglevel debug`)                                                                                                                                                                                                                                                    |
| `--browser <path>`           | `test`             | Chrome or Chromium to use (default: `BUN_CHROME_PATH` or detection)                                                                                                                                                                                                                 |
| `--maxWorkers <n>`           | `test`             | Browser pages that run stories at the same time: a number, or a share of the CPUs such as `50%` (default: number of CPUs minus one, but 2 with two CPUs)                                                                                                                            |
| `--changed [ref]`            | `test`             | Only the stories that your changes concern ([Only what changed](../writing-tests/in-ci.md#only-what-changed))                                                                                                                                                                       |
| `--shard <part>/<parts>`     | `test`             | Only one part of the stories, to spread a run over several machines ([Several machines](../writing-tests/in-ci.md#several-machines))                                                                                                                                                |
| `--visual`                   | `test`             | Also compare screenshots with the baselines                                                                                                                                                                                                                                         |
| `-u, --update`               | `test`             | Write screenshots as the new baselines (implies `--visual`)                                                                                                                                                                                                                         |
| `--snapshots <dir>`          | `test`             | Baseline folder, used as is                                                                                                                                                                                                                                                         |
| `--report <dir>`             | `test`             | Visual report folder (default `catalog-visual-report`)                                                                                                                                                                                                                              |
| `--missing <mode>`           | `test`             | No baseline yet: `write`, `fail` or `skip` (default `fail` on CI, `write` elsewhere)                                                                                                                                                                                                |
| `--coverage`                 | `test`             | Writes a coverage report ([Test coverage](../writing-tests/test-coverage.md))                                                                                                                                                                                                       |
| `--coverage-directory <dir>` | `test`             | Coverage report folder (default `coverage/storybook`)                                                                                                                                                                                                                               |
| `-h, --help`                 |                    | Shows help                                                                                                                                                                                                                                                                          |
| `-v, --version`              |                    | Shows the version                                                                                                                                                                                                                                                                   |

## Environment variables

| Variable              | Meaning                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BUN_CHROME_PATH`     | Chrome used by `test`                                                                                                                                                        |
| `CI`                  | When set, `test --visual` fails on missing baselines                                                                                                                         |
| `FIGMA_ACCESS_TOKEN`  | The Figma token `figma pull` reads the frames with ([Design](../addons/bundled/design.md#frames-saved-in-the-catalog))                                                       |
| `SOROE_BUN`           | Bun executable to run with (installs through npm, pnpm or Yarn)                                                                                                              |
| `SOROE_CACHE_DIR`     | Where a downloaded Bun is kept (default `~/.cache/soroe`)                                                                                                                    |
| `SOROE_COMPILE_CACHE` | `off` stops reusing compiled Vue / Svelte / MDX files and the docgen of package components; `on` also writes that docgen in CI ([CI speed](../writing-tests/in-ci.md#speed)) |
| `SOROE_DEBUG`         | `1` prints which Bun was chosen                                                                                                                                              |
| `SOROE_GOOGLE_FONTS`  | `off` keeps `next/font/google` from fetching Google Fonts ([Next.js](../get-started/frameworks/nextjs.md#fonts))                                                             |

## A config folder

By default the config is `soroe.config.*` in the project root, with the preview and manager files in
`.soroe/`. `--config-dir` reads all three from one folder instead, for a project with several catalogs:

```text
.catalogs/
  marketing/   soroe.config.ts  preview.ts
  product/     soroe.config.ts  preview.ts  manager.ts
```

```sh
bunx soroe dev --config-dir .catalogs/product
```

The folder is relative to the project root (`--cwd`), and several catalogs can run at the same time.
**Differs from Storybook:** paths inside the config (`stories`, `staticDirs`...) still start at the
project root, not at the config folder. `testAllStories` and `soroeTest` take the folder as `configDir`.

## Preview only

`--preview-only` skips the catalog UI. `dev` then serves `iframe.html` alone, and
`iframe.html?navigator=true` shows a plain list of the stories beside the canvas; `--open` opens that
page. `build` writes everything except `index.html` and its assets, which is enough for
[embedded stories](../sharing/embed.md) and tests.

## Check the build

_Added after 0.0.3 ([what's new](../whats-new.md))._

```sh
bunx soroe build --check
```

`--check` runs the same build as `soroe build` and exits with code 0, or 1 with the errors. It writes no
output, and an output folder from an earlier build stays as it is. Use it in CI on every change, and run
the full build only where you need the files ([CI example](../writing-tests/in-ci.md#check-the-build)).

It fails on whatever fails the build:

- an error in the config
- a story file that can't be indexed, or two stories with the same id
- an import that can't be resolved, or a name the module doesn't export
- a syntax error in a story, component, stylesheet, MDX page or manager addon

It does not catch:

- stories that throw when they render, failing play functions and accessibility problems:
  `soroe test` does
- type errors: run `tsc`
- problems that only come up while writing, such as a full disk

`soroe test` makes this check too, so a CI job that runs the tests doesn't need it.

It takes about as long as a build, because it leaves none of the build's steps out. What you save is the
output. The other build flags work with it; `--stats-json` needs a folder.

## Differs from Storybook

`-h` is help here, not `--host`. `--no-open` is accepted and
ignored, as in Storybook 11. Commands that upgrade or repair a Storybook installation
(`upgrade`, `migrate`, `automigrate`, `doctor`, `add`, `remove`, `info`) have no equivalent.
