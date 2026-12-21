# Hot-spot profiling (own JS vs Bun-native), 2026-12-21

Prepare fixtures first (`bash ../run.sh` once, or `WORK=/tmp/wc-bench-work bash ../lib/setup.sh`),
then point `node_modules/soroe` of a fixture at the checkout to measure.
Use mise's bun 1.5.0 directly on PATH (not the shim).

| script                                                                       | what                                                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `WC_DIR=<checkout> bun phases.ts <fixture> 7`                                | in-process build phases: config, index, entries, Bun.build preview/manager |
| `WC_DIR=<checkout> bun index1.ts <fixture>`                                  | index split: glob / read / Bun.Transpiler.scan / analyzeCsf (cold + warm)  |
| `WC_DIR=<checkout> bun dev.ts <fixture>`                                     | startDevServer ready time + first iframe bundle                            |
| `bun --cpu-prof --cpu-prof-dir=out <cmd>` then `bun top.ts out/*.cpuprofile` | self time per function                                                     |
| `WC_DIR=<new> WC_OLD=<old> bash ab.sh <fixture> 9`                           | interleaved CLI build A/B, medians                                         |
| `WC_DIR=<checkout> bun dumpidx.ts <checkout> out.json <dirs...>`             | dump index.json of many projects (compare two checkouts byte for byte)     |
| `bun oxc.ts <fixture>` (after `bun add oxc-parser` next to it)               | oxc-parser parseSync time on the same files (Rust baseline)                |

Results: RESULTS.md.
