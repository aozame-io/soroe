# Testing in CI

`web-catalog test` is the test runner for a whole catalog. It builds the catalog, opens it in headless
Chrome, and for each story: renders it, runs its play function and `.test()`s, then runs the
accessibility check. It prints one line per story and exits with code 1 if any story failed.

```sh
bunx web-catalog test             # every story
bunx web-catalog test button      # only stories whose id or title contains "button"
bunx web-catalog test --visual    # also compare screenshots (see Visual tests)
```

Chrome is found through `--browser <path>`, the `BUN_CHROME_PATH` environment variable, or Bun's
automatic detection. Stories tagged `!test` are skipped.

Stories run in several browser pages at once: one fewer than the CPUs by default, like Storybook's
test-runner. Set the number with `--maxWorkers <n>` (`--maxWorkers 1` runs them one after another).

## GitHub Actions

```yaml
name: UI tests
on: [push, pull_request]
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx web-catalog test
```

GitHub's Ubuntu runners include Chrome. On other images, install Chrome or Chromium and set
`BUN_CHROME_PATH`.

## Speed

The slowest part of a CI job is usually installing tools, not the catalog: a static build of a small
catalog takes well under a second. Two things keep installs fast:

- Use `oven-sh/setup-bun` (as above). web-catalog runs on the Bun found on the `PATH`.
- If the job only has Node.js, cache the folder where web-catalog keeps the Bun it downloads:

```yaml
- uses: actions/cache@v4
  with:
    path: ~/.cache/web-catalog
    key: web-catalog-bun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('package-lock.json') }}
- run: npm ci
- run: npx web-catalog test
```

## Publishing the catalog from CI

See [Publish](../sharing/publish.md).
