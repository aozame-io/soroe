# Where soroe's own JS spends time, and whether Rust would help (2026-12-21)

Machine: 4 cores, bun 1.5.0. soroe main ca65092 vs branch claude/project-thread-4gw1qc.
Fixture Mantine 9.9.1 (191 files, 635 KB of story source, 1,263 stories) unless noted.

## Ranked hot spots (before the fix)

| #   | where                                                                              | time                                                | whose code                | Rust/native gain                                                                                                                  | decision                                                                                     |
| --- | ---------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | CSF analysis in the indexer (`analyzeCsf`: regexes per export over the whole file) | ~135 ms per build and per dev start (~30% of build) | ours                      | oxc-parser (napi) parseSync alone takes 18–26 ms for the same files, AST walk still in JS; +2.8 MB per OS binary, +~1.5 s install | **fixed in JS**: one pass per file -> ~27 ms (10 ms of it is Bun's native `Transpiler.scan`) |
| 2   | `fs.watch(root, {recursive})` also registers all of node_modules                   | 20–35 ms per dev start                              | Bun native, scope is ours | none (it's a syscall count)                                                                                                       | **fixed in JS** (PR 36): top-level folders watched one by one, node_modules skipped          |
| 3   | preview `Bun.build`                                                                | ~185 ms                                             | Bun (native)              | excluded                                                                                                                          | —                                                                                            |
| 4   | manager `Bun.build`                                                                | 7–15 ms                                             | Bun (native)              | excluded                                                                                                                          | —                                                                                            |
| 5   | index JSON + writing output                                                        | ~8 ms                                               | ours                      | none                                                                                                                              | —                                                                                            |
| 6   | HMR: re-index on save                                                              | ~8 ms (cached analysis) of 45 ms HMR                | ours                      | none                                                                                                                              | —                                                                                            |
| 7   | `soroe test` (sample, 25 stories, 1.2 s)                                           | own JS self time ~0; waits for Chrome               | browser                   | none                                                                                                                              | —                                                                                            |
| 8   | MDX compile                                                                        | ~2 ms/page (earlier measurement)                    | @mdx-js/mdx               | handled in the MDX thread                                                                                                         | —                                                                                            |
| 9   | docgen                                                                             | not implemented yet                                 | —                         | measure when it lands                                                                                                             | —                                                                                            |

## After the fix (interleaved A/B, 9 runs each, median of the CLI `build`)

| fixture                                | before | after                           |
| -------------------------------------- | ------ | ------------------------------- |
| Mantine (1,263 stories)                | 420 ms | 295 ms (-30%)                   |
| sample-300 (~3,000 stories)            | 357 ms | 277 ms (-22%)                   |
| sample (28 entries)                    | 100 ms | 92 ms                           |
| dev server ready, Mantine (in-process) | 220 ms | 105 ms (PR 34), 85 ms (+ PR 36) |

index.json of Mantine, sample-300 and all 21 example projects is byte-identical before/after (`dumpidx.ts`).
