# Test coverage

`web-catalog test --coverage` measures which lines and functions of your code the stories ran. It
does what Storybook's test-runner does with `@storybook/addon-coverage`, without instrumenting the
code: Chrome records the coverage while the stories run (V8 precise coverage), and the build's source
maps lead each count back to your source files.

```sh
bunx web-catalog test --coverage
```

The command prints a table and writes two reports into `coverage/storybook/`:

| File                      | Format                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `lcov.info`               | LCOV, read by Codecov, Coveralls, SonarQube and editor plugins                          |
| `coverage-storybook.json` | Istanbul JSON, the file Storybook's test-runner writes; `nyc report` turns it into HTML |

Pick another folder with `--coverage-directory <dir>`.

## Which files count

By default every file of the project that the stories load counts, except `node_modules`, stories,
MDX pages, tests and mocks (`__tests__`, `__mocks__`, `*.test.*`, `*.spec.*`), and the
`.web-catalog/` and `.storybook/` folders. Narrow it down with the `istanbul.include` and
`istanbul.exclude` options of `@storybook/addon-coverage`, as in Storybook. The addon is built in, so
the package does not have to be installed:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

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

- Coverage in the sidebar's test widget (there is no test widget yet).
- Coverage from `web-catalog/vitest` or `web-catalog/bun-test`: use their own coverage
  (`vitest --coverage`, `bun test --coverage`).
