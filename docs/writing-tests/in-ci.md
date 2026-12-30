# Testing in CI

`soroe test` is the test runner for a whole catalog. It builds the catalog, opens it in headless
Chrome, and for each story: renders it, runs its play function and `.test()`s, then runs the
accessibility check. It prints one line per story and exits with code 1 if any story failed.

```sh
bunx soroe test             # every story
bunx soroe test button      # only stories whose id or title contains "button"
bunx soroe test --visual    # also compare screenshots (see Visual tests)
```

Chrome is found through `--browser <path>`, the `BUN_CHROME_PATH` environment variable, or Bun's
automatic detection. Stories tagged `!test` are skipped.

Stories run in several browser pages at once: one fewer than the CPUs by default, like Storybook's
test-runner (two on a machine with two CPUs). Set the number with `--maxWorkers <n>` (`--maxWorkers 1` runs them one after another).

When there is no story to test, `soroe test` exits with code 1: a typo in `stories` must not leave CI green. For a package that has no
stories yet, add `--passWithNoTests`. A part of `--shard` and a `--changed` run without stories succeed without it.

## GitHub Actions

```yaml
name: UI tests
on: [push, pull_request]
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test
```

GitHub's Ubuntu runners include Chrome. On other images, install Chrome or Chromium and set
`BUN_CHROME_PATH`.

## Only what changed

In a large catalog, most changes concern a few stories. `--changed` runs only those, with `--visual` too:

```sh
bunx soroe test --changed               # stories that your uncommitted changes concern
bunx soroe test --changed origin/main   # also what the branch committed since it forked from main
```

A story is concerned when it imports a changed file, directly or through components, style sheets and
images. Every story runs when the change can reach all of them: the config, the preview and what it
imports, a local addon, `package.json` or a lockfile, `tsconfig.json`, a static folder, and any file in the
project that is neither code nor imported by a story (a font, a JSON file). The output names the file.

Two things are not seen: a file loaded by a path put together at run time, and a global style of one
component that also hits another. So test pull requests with `--changed`, and every story on the main
branch:

```yaml
name: UI tests
on:
  push: { branches: [main] }
  pull_request:
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 } # the history, to compare with the base branch
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - if: github.event_name == 'pull_request'
        run: bunx soroe test --changed "origin/$GITHUB_BASE_REF"
      - if: github.event_name == 'push'
        run: bunx soroe test
```

## Several machines

A catalog with thousands of stories can be tested on several machines at once. `--shard <part>/<parts>`
runs one part of the stories, as the flag of the same name does in Vitest and in Storybook's
test-runner:

```yaml
jobs:
  stories:
    runs-on: ubuntu-latest
    strategy:
      matrix: { part: [1, 2, 3, 4] }
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test --shard ${{ matrix.part }}/4
```

Every story is in exactly one part, and the parts differ by one story at most. The stories are dealt
out in turn, so those of one heavy component are spread over all the parts. A filter and `--changed`
choose the stories first, and the parts are made of what they chose. With 1,260 stories, a run of
19 s becomes 6 s on each of four machines. Every machine installs and builds for itself, so a catalog
that is tested in a few seconds gains nothing.

Each part reports only its own stories: with `--visual` a part does not report the baselines that no
story uses, and `--coverage` covers what that part ran.

## Check the build

On every change, one of these is enough:

| Command               | Checks that the catalog builds | Runs the stories | Needs Chrome | Leaves files |
| --------------------- | ------------------------------ | ---------------- | ------------ | ------------ |
| `soroe test`          | yes                            | yes              | yes          | no           |
| `soroe build --check` | yes                            | no               | no           | no           |
| `soroe build`         | yes                            | no               | no           | the catalog  |

`soroe test` starts with the same build, the catalog UI and its addons included, in a temporary folder that
it deletes at the end. Whatever fails `--check` fails the test.

If you don't run `soroe test` on every change, check at least that the catalog still builds. It needs no
browser and leaves no files behind:

```yaml
name: Catalog
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe build --check
```

Build the files only when you need them, for example [when you publish](../sharing/publish.md#hosting). See [what the check finds and what it doesn't](../api/cli.md#check-the-build).

## Speed

The slowest part of a CI job is usually installing tools, not the catalog: a static build of a small
catalog takes well under a second. Two things keep installs fast:

- Use `oven-sh/setup-bun` (as above). Soroe runs on the Bun found on the `PATH`.
- If the job only has Node.js, cache the folder where Soroe keeps the Bun it downloads:

```yaml
- uses: actions/cache@v6
  with:
    path: ~/.cache/soroe
    key: soroe-bun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('package-lock.json') }}
- run: npm ci
- run: npx soroe test
```

### Vue, Svelte and MDX: the compile cache

Soroe keeps what it compiled from `.vue`, `.svelte` and `.mdx` files in
`node_modules/.cache/soroe/compile` (Storybook's webpack builder uses `node_modules/.cache` the same
way) and reads it back when a file, the files it read and the lockfile are unchanged. With 600
Vue or Svelte stories that is most of the build: on 4 cores a cold build of 3–5 s becomes 0.5–1 s.
Catalogs of React, Preact, Lit, HTML or hono/jsx have nothing to compile this way; their build is the
same with or without it. The exception is a Next.js catalog with `next/font/google`: the
[fonts' stylesheets](../get-started/frameworks/nextjs.md#fonts) are kept there too, which saves fetching
them again.

The docgen of components that stories import from a package, such as a design system in
`node_modules`, is kept there too in catalogs of React, Preact and hono/jsx. Before a kept result is
used, Soroe reads every file the docgen had read, looks for every file it had looked for and not
found, and resolves its imports again. If one answer differs, that component is read afresh. So a
kept result is never out of date, whether a package was upgraded, patched or built again in the
workspace. With 190 components of a design system, a build of 0.9 s becomes 0.6 s. The first build
gains nothing: writing the file makes it about 5% slower. A CI that does not keep the folder would pay
that on every run, so where the `CI` variable is set, Soroe uses a file that is there and writes one
only with `SOROE_COMPILE_CACHE=on`. Set it on the build step when you cache the folder as below. A
catalog whose stories import the project's own components has nothing to keep.

To keep it between CI runs, cache the folder:

```yaml
- uses: actions/cache@v6
  with:
    path: node_modules/.cache/soroe/compile
    key: soroe-compile-${{ github.sha }}
    restore-keys: soroe-compile-
- run: bunx soroe build
  env:
    SOROE_COMPILE_CACHE: 'on'
```

A build removes the entries it did not use, so the folder stays the size of one build. Set
`SOROE_COMPILE_CACHE=off` to build without it.

## Publishing the catalog from CI

See [Publish](../sharing/publish.md).
