# Test coverage

`soroe test --coverage` measures which lines and functions of your code the stories ran. It
does what Storybook's test-runner does with `@storybook/addon-coverage`, without instrumenting the
code: Chrome records the coverage while the stories run (V8 precise coverage), and the build's source
maps lead each count back to your source files.

```sh
bunx soroe test --coverage
```

The command prints a table and writes two reports into `coverage/storybook/`:

| File                      | Format                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `lcov.info`               | LCOV, read by Codecov, Coveralls, SonarQube and editor plugins                          |
| `coverage-storybook.json` | Istanbul JSON, the file Storybook's test-runner writes; `nyc report` turns it into HTML |

Pick another folder with `--coverage-directory <dir>`.

## In the catalog

_Added after 0.1.0-alpha.1 ([what's new](../whats-new.md))._

Turn on **Coverage** in the [testing widget](./index.md#the-testing-widget) of the dev server and run
all tests. The widget shows the share of lines that ran (red below 50%, yellow below 80%, as in
Storybook) and links a report with the lines of each file, at `/coverage/index.html`. Runs in watch
mode, or of a part of the stories, do not measure coverage.

## Which files count

By default every file of the project that the stories load counts, except `node_modules`, stories,
MDX pages, tests and mocks (`__tests__`, `__mocks__`, `*.test.*`, `*.spec.*`), and the
`.soroe/` and `.storybook/` folders. Narrow it down with the `istanbul.include` and
`istanbul.exclude` options of `@storybook/addon-coverage`, as in Storybook. The addon is built in, so
the package does not have to be installed:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    {
      name: '@storybook/addon-coverage',
      options: { istanbul: { include: ['src/**'], exclude: ['src/generated/**'] } },
    },
  ],
});
```

Patterns are globs relative to the project root. `exclude` replaces the default list.

## Differs from Storybook

- Lines and functions are measured; branches and statements are not (V8 counts ranges, not Istanbul's
  statements). In the JSON each line is one statement, and `branchMap` is empty.
- A module replaced by an automock counts as not run, because the stories never load the real file.
- Other `istanbul` options of the addon (`extension`, `cwd`, `nycrcPath` and so on) are ignored.

## Not yet supported

- Coverage from `@soroe/soroe/vitest` or `@soroe/soroe/bun-test`: use their own coverage
  (`vitest --coverage`, `bun test --coverage`).
