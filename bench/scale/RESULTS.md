# Scaling: 1,000 – 50,000 stories (2026-12-21)

4 cores, bun 1.5.0, Storybook 11.0.7 react-vite (cold: no node_modules/.cache, .vite). soroe main 3bb7c1d ("before") vs PR 43 ("after").
Catalog: `gen.ts` (1 component + 1 stories file per 10 stories, 2 plays, autodocs, 1 MDX page per 20 files for soroe).

## How to run

```sh
source <(echo "export PATH=<mise bun 1.5.0 dir>:\$PATH")
WC_DIR=~/soroe bash setup.sh 1000 5000 10000 20000 50000   # needs ../lib/setup.sh run once (mantine fixture)
bash build.sh $WORK/fixtures/scale-50000 3                         # cold soroe builds: ms + peak RSS
WC_DIR=~/soroe bun devscale.ts $WORK/fixtures/scale-50000    # dev ready, first iframe bundle, re-index on save (x5)
WC_DIR=~/soroe bun testw.ts $WORK/fixtures/scale-1000 3      # soroe test with 3 browser pages
WC_DIR=~/soroe bun idxonly.ts <fixture> / reidx.ts <fixture> # index cold / warm re-index
NODE_PATH=$(npm root -g) node ../lib/bench-dev.cjs <fixture> wc|sb 1 out.json   # dev first story + HMR, both tools
```

## Static build (cold, median of 3; Storybook 1 run)

| stories | soroe                | peak RSS | Storybook | peak RSS |
| ------- | -------------------- | -------- | --------- | -------- |
| 1,000   | 0.16 s               | 118 MB   | 4.0 s     | 570 MB   |
| 5,000   | 0.30 s               | 165 MB   | 5.2 s     | 803 MB   |
| 10,000  | 0.47 s               | 220 MB   | 9.6 s     | 1.0 GB   |
| 20,000  | 0.78 s               | 323 MB   | 17.8 s    | 1.5 GB   |
| 50,000  | 2.0 s (before 2.6 s) | 599 MB   | 63.9 s    | 3.4 GB   |

Both grow about linearly; Storybook ~1.3 ms/story, soroe ~40 µs/story (half of it Bun.build).

## Dev server

| stories | wc first story | wc HMR | SB first story | SB HMR |
| ------- | -------------- | ------ | -------------- | ------ |
| 1,000   | 0.5 s          | 8 ms   | 3.3 s          | 65 ms  |
| 10,000  | 1.0 s          | 7 ms   | 7.4 s          | 149 ms |
| 50,000  | 2.5 s          | 8 ms   | 30.4 s         | 589 ms |

soroe HMR stays flat (component edit). Saving a _stories_ file re-indexes:

| stories | re-index on save before | after  | dev ready before | after  |
| ------- | ----------------------- | ------ | ---------------- | ------ |
| 1,000   | 34 ms                   | 30 ms  | 80 ms            | 74 ms  |
| 10,000  | 84 ms                   | 48 ms  | 268 ms           | 192 ms |
| 50,000  | 500 ms                  | 150 ms | 1,325 ms         | 698 ms |

## What grew badly, and the fix (PR 43)

| where            | why                                                                      | fix                                                                          |
| ---------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| MDX pages        | `stories.find` per page over all entries (pages × entries)               | lookup maps built once                                                       |
| re-index on save | every file's entries (Markdown description, tags, ids) rebuilt each save | entries cached per file text                                                 |
| sorting          | title split in every comparison (n log n)                                | split once per entry                                                         |
| CSF meta         | `topLevelProps` re-parsed per key                                        | recent results cached; sanitize / storyNameFromExport memoised               |
| `soroe test`     | one browser page, stories one by one (~6 ms/story: 1k = 6 s, 5k = 29 s)  | parallel pages, default CPUs - 1 (`--maxWorkers`): 1k 6.0 → 3.3 s on 4 cores |

index cold at 50k: 1.0 → 0.5 s (Bun's native Transpiler.scan is now the biggest single item).

## Left as is

- index.json was ~28% larger than Storybook's at 50k (19.6 vs 15.3 MB) because each story's `source` was in it. PR 47 moves the source into the story modules (as Storybook's csf-plugin does): 14.8 MB, build time unchanged.
- dev first story at 50k: ~0.7 s our start + Bun's dev bundling of the entry (5,000 lazy imports) — Bun-native.
- Rust: what remains hot at scale is Bun.build / Transpiler.scan (native) and the browser; our remaining JS is linear and spread out. No Rust.
- docgen not implemented yet: measure with this catalog (1 component per file) when it lands.
