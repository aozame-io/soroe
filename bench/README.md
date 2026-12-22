# Benchmarks and verification scripts

Every script that checks how soroe behaves or how fast it is, next to Storybook on the same stories.
Each one measures the checkout it lives in (`WC_DIR=<checkout>` or `WC_REF=<commit>` for another one,
see `lib/common.ts`), installs its own pinned dependencies under `$WORK`, and writes numbers to a
`results*/` folder that git ignores. Run them with `bash` and bun 1.5 on `PATH`.

| script                     | what it answers                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `run.ts`                   | build / load / dev / HMR on the sample, sample-300 and Mantine fixtures (this page)         |
| `apps.ts`                  | the shop-admin catalog (`examples/apps`) in every framework: render + play parity and speed |
| `ci.ts`                    | what a user's CI pays: install (npm / pnpm / bun) + build + test                            |
| `oss/`                     | real OSS Storybooks (Ark UI, React Aria, Radix, Spectrum Web Components): parity and speed  |
| `audit/`                   | feature-matched Storybook builds, pixel diff of every story                                 |
| `scale/`                   | 1k–50k generated stories                                                                    |
| `vrt.ts`                   | `soroe test --visual` against Playwright-based visual testing                               |
| `mdx.ts`, `mdx-install.ts` | MDX compilers                                                                               |
| `aot.ts`, `prebuilt.ts`    | Bun AOT executables, prebuilt JS                                                            |
| `profile/`                 | where soroe's own JS spends time                                                            |
| `mutation/`                | how many planted bugs the unit tests catch (mutation sample, see docs/TEST-QUALITY.md)      |

## run.ts: soroe vs Storybook (React + Vite)

```sh
bun run.ts                    # everything (about 10 min on 4 cores)
bun run.ts mantine            # only some fixtures: sample | sample-300 | mantine
RUNS=7 DEV_RUNS=5 bun run.ts  # more repetitions (defaults: 5 builds, 3 dev starts)
```

Output: `results/*.json` and `results/RESULTS.md`. Work files go to `$WORK` (default `/tmp/wc-bench-work`).

Needs git, bun (version in `versions.ts`), node >= 22 and Playwright's chromium
(`npm i -g playwright@1.63.0 && npx playwright install chromium`).

## What is pinned

- `versions.ts`: Mantine tag, bun and Playwright versions (and WC_REF, empty = this checkout)
- `fixtures/*/package.json` + `fixtures/*/bun.lock`: every npm package (Storybook 11.1.0, Vite 8.4.4, React 19.3.1, @mantine/* 9.9.1, ...), installed with `--frozen-lockfile`

## Fixtures (each runs under both tools)

| fixture      | what                                                                                                                                                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sample`     | soroe's `examples/react` (15 stories). Storybook gets the same files; `soroe` imports are aliased to `storybook/test` (`.storybook/wc-shim.ts`), the Markdown page becomes MDX                                                                                                                                                         |
| `sample-300` | `sample` + 300 generated copies of `Button.stories.tsx` (~1,800 stories)                                                                                                                                                                                                                                                               |
| `mantine`    | Mantine's own `*.story.tsx` from core / charts / dates (191 files, 1,263 stories). Relative imports are pointed at the published `@mantine/*` packages so both tools bundle the real dependencies (recharts, dayjs, floating-ui, ...). Files that can't be bundled are dropped from both and listed in `results/mantine.excluded.json` |

## What is measured

| script                 | metric                                                                                                                                                                                                                                                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/bench-build.ts`   | static build wall time (median), peak RSS, output size. Storybook "cold" = no `node_modules/.cache` / `.vite`                                                                                                                                                                                                                     |
| `lib/bench-load.cjs`   | built output served as plain files (no compression): time, requests and bytes until the first story is painted, fresh browser cache                                                                                                                                                                                               |
| `lib/bench-dev.cjs`    | dev server: process start -> first story painted in the browser; save a file -> edited element in the preview's DOM (HMR), timed inside the page with a MutationObserver (`hmr_ms`; `hmr_poll_ms` = until Playwright's polling sees it, what results before 2026-12-21 08:50Z reported). Storybook started without its Vite cache |
| `lib/render-check.cjs` | (mantine) opens every 10th story in both static builds and checks it rendered without errors; lists story ids that differ                                                                                                                                                                                                         |

## Known differences between the two setups

- soroe runs accessibility checks (axe-core) by default; the Storybook setup has no a11y addon. axe is ~690 KB and is counted on soroe's side in the load numbers.
- Storybook's sample fixture has `@storybook/addon-docs` (autodocs + MDX); the mantine fixture has no addons (Mantine's own setup has none either).
- Mantine's real Storybook uses `@storybook/nextjs` (webpack). This compares against `@storybook/react-vite`, the faster option.

## CI cost (install + build + test in a user's project)

```sh
bun ci.ts                                     # pack this checkout and measure (WC_REF=<sha>: another commit)
WC_DIR=~/soroe LABEL=my-branch bun ci.ts  # pack a local checkout instead
RUNS=5 PMS="npm bun" bun ci.ts
```

`lib/bench-ci.ts` copies soroe's React example into an empty project (+ react, react-dom, @mdx-js/mdx), then per package manager:
cold install (empty cache, no lockfile), warm install (cache + lockfile, no node_modules = CI with a dependency cache),
first command with an empty bun cache (`SOROE_CACHE_DIR`), `--version`, `build`, and `soroe test` once.
npm / pnpm run on a PATH without bun (Node-only CI). Output `results/ci-<label>/CI.md` + `ci.json`.

## Prebuilt JS vs .ts sources (running on Bun)

```sh
WC_DIR=~/soroe bun prebuilt.ts            # ci.ts for both forms + sample / mantine fixtures
PARTS=ci WC_DIR=~/soroe bun prebuilt.ts   # only install / --version / build in a user project
bun lib/prebuilt/ab.ts $WORK/ci-ts/project-bun $WORK/ci-js/project-bun 25   # interleaved A/B
```

`lib/prebuilt/make.ts` turns a checkout (at or after the `#internal/*` imports change) into the package as it would ship with `src/**/*.ts` transpiled per file to `dist/**/*.js` (nothing bundled; only package.json `exports` / `imports` / `files` and the bin shim change). Results: `results/prebuilt/PREBUILT.md`.

`bun apps.ts` also takes `ONLY="dev"` (any of `build verify load dev install`) to re-run some steps into the same results folder, e.g. `WC_DIR=~/soroe LABEL=x ONLY=dev bun apps.ts`.

## MDX compilers (`bun mdx.ts`)

@mdx-js/mdx (JS) vs Rust: mdxjs-rs 1.0.4 (own napi addon from `fixtures/mdx/napi`, needs cargo; swc_common patched for current serde), satteri 0.11.7, @rspress/mdx-rs (reference only). Compiler alone (cold/warm, 2 KB / 57 KB / 200 pages), then `soroe build` + dev start of examples/react + 200 generated pages with each compiler swapped in (one-line patch of `import('@mdx-js/mdx')` in a copy of WC_DIR — works for commits before PR 38; after it satteri is already the default), output parity (stub JSX runtime) and a browser check of the static builds. Results: `results/mdx-<label>/MDX.md`.
