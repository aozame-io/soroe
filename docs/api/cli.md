# CLI

```text
web-catalog <command> [options]
```

Run it with `bunx web-catalog`, `npx web-catalog`, `pnpm exec web-catalog` or `yarn web-catalog`.

| Command             | What it does                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `dev`               | Starts the dev server with live updates (the default command)                                                                        |
| `build`             | Builds a static catalog into `--out` (default `catalog-static`)                                                                      |
| `preview`           | Serves a built catalog, with the cache headers a host should use                                                                     |
| `test [text]`       | Renders every story in headless Chrome, runs play functions and a11y checks; exits 1 on failure. `text` filters by story id or title |
| `index`             | Prints the story index (`index.json`) to stdout                                                                                      |
| `init`              | Writes a config, a preview file and an example story                                                                                 |
| `init addon [name]` | Writes a local addon into `addons/<name>/`                                                                                           |

| Option              | Applies to       | Meaning                                                                              |
| ------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `--cwd <dir>`       | all              | Project root (default: the current directory)                                        |
| `-p, --port <n>`    | `dev`, `preview` | Port (default 6006, or `port` in the config)                                         |
| `--host <host>`     | `dev`, `preview` | Host name to listen on (default `localhost`)                                         |
| `-o, --out <dir>`   | `build`          | Output folder                                                                        |
| `--renderer <name>` | all              | Overrides `renderer`                                                                 |
| `--open`            | `dev`, `preview` | Opens a browser                                                                      |
| `--browser <path>`  | `test`           | Chrome or Chromium to use (default: `BUN_CHROME_PATH` or detection)                  |
| `--max-workers <n>` | `test`           | Browser tabs running stories side by side (default: CPU cores, at most 8)            |
| `--visual`          | `test`           | Also compare screenshots with the baselines                                          |
| `-u, --update`      | `test`           | Write screenshots as the new baselines (implies `--visual`)                          |
| `--snapshots <dir>` | `test`           | Baseline folder, used as is                                                          |
| `--report <dir>`    | `test`           | Visual report folder (default `catalog-visual-report`)                               |
| `--missing <mode>`  | `test`           | No baseline yet: `write`, `fail` or `skip` (default `fail` on CI, `write` elsewhere) |
| `-h, --help`        |                  | Shows help                                                                           |
| `-v, --version`     |                  | Shows the version                                                                    |

## Environment variables

| Variable                   | Meaning                                                         |
| -------------------------- | --------------------------------------------------------------- |
| `BUN_CHROME_PATH`          | Chrome used by `test`                                           |
| `CI`                       | When set, `test --visual` fails on missing baselines            |
| `WEB_CATALOG_BUN`          | Bun executable to run with (installs through npm, pnpm or Yarn) |
| `WEB_CATALOG_CACHE_DIR`    | Where a downloaded Bun is kept (default `~/.cache/web-catalog`) |
| `WEB_CATALOG_DEBUG`        | `1` prints which Bun was chosen                                 |
| `WEB_CATALOG_GOOGLE_FONTS` | `off` stops `next/font/google` from adding Google Fonts links   |

## Not yet supported

Storybook's `--exact-port`, `--initial-path`, `--smoke-test`, `--ci`, `--quiet`, `--loglevel`, `--docs`,
`--test`, `--preview-url` and `--stats-json`. Commands that upgrade or repair a Storybook installation
(`upgrade`, `migrate`, `automigrate`, `doctor`, `add`, `remove`, `info`) have no equivalent.
