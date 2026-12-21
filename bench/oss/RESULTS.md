# Real OSS Storybooks, soroe vs their own Storybook — round 2 (2026-12-21, main after PR 72/77)

Scripts: this folder (`bun build-all.ts`, `bun cmp-all.ts`, `ROUNDS=1 bun time-builds.ts`, `bun dev-all.ts`, `node docs-text.cjs`); see README.md.
Machine: cloud container, 4 cores. Builds: 1 cold round each (no caches either side). Dev: soroe median of 3 cold starts, Storybook 1.

## Build (cold, seconds)

| project    | soroe                  | Storybook | x    |
| ---------- | ---------------------- | --------- | ---- |
| ark-react  | 0.58                   | 14.6      | 25x  |
| ark-vue    | 3.49                   | 28.8      | 8x   |
| ark-svelte | 5.83 (warm cache 1.26) | 11.1      | 1.9x |
| rac-tw     | 0.71                   | 23.2      | 33x  |
| rac-docs   | 0.34                   | 26.2      | 77x  |
| radix      | 0.32                   | 34.1      | 107x |
| swc        | 3.67                   | 15.4      | 4x   |

## Dev server (first story painted / HMR save-to-screen)

| project    | soroe start | SB start | soroe HMR | SB HMR  |
| ---------- | ----------- | -------- | --------- | ------- |
| ark-react  | 1.25 s      | 9.7 s    | 9 ms      | 44 ms   |
| ark-vue    | 3.6 s       | 11.2 s   | 43 ms     | 41 ms   |
| ark-svelte | 6.2 s       | 10.1 s   | 29 ms     | 107 ms  |
| rac-tw     | 1.27 s      | 13.8 s   | 71 ms     | 293 ms  |
| rac-docs   | 0.82 s      | 19.7 s   | 9 ms      | 1211 ms |
| radix      | 0.81 s      | 28.6 s   | 37 ms     | 779 ms  |
| swc        | 3.9 s       | 17.6 s   | 16 ms     | 1524 ms |

## Render + play, every story (both static builds)

| project    | stories | passed both | same picture | docs pages ok |
| ---------- | ------- | ----------- | ------------ | ------------- |
| ark-react  | 611     | 611         | 611          | –             |
| ark-vue    | 600     | 590         | 589          | –             |
| ark-svelte | 596     | 588         | 588          | –             |
| rac-tw     | 82      | 82          | 82           | 51/51         |
| rac-docs   | 58      | 58          | 58           | 52/52         |
| radix      | 315     | 315         | 315          | –             |
| swc        | 418     | 417         | 415          | 103/103       |

- Stories failing on both sides = external hosts blocked in this container (picsum, fakestoreapi, ...). Same result both tools.
- ark-vue 1 diff: JsonTreeView "errors" story prints a stack trace with each server's URL (not a bug).
- swc 3 tooltip diffs (0.7–1%): the project patches its Storybook's tooltip autoplay. Not ours.
- swc a11y: was 3 diffs in round 1 (axe 4.14 vs 4.13) → 0 now (addon range ^4.2.0 like Storybook).
- swc docs: all 82 MDX + autodocs pages render with the project's React blocks; text 92–100% of Storybook (round 1: 21 pages failed).

## Fixed from round 1 findings

- React custom doc blocks / useOf / docs.page|container|components (PR 67)
- a11y axe range (PR 67)
- Svelte compile cache (main's compile cache, PR 73)
- `soroe dev`: CSS Modules in React projects failed to render (PR 72)
- Storybook extglob story globs (`*.stories.@(js|ts)`, `!(*.internal)`): HMR fell back to a full page reload (Vue 581→43 ms, Svelte 721→29 ms) and "Show code" source was missing in builds (PR 72)

## Same as Storybook (not changed)

- Ark React re-exports function stories (`export { Basic } from './examples/basic.tsx'`): editing basic.tsx doesn't update either tool (Fast Refresh has no mounted `Basic`). Verified on Storybook 11 dev.
- ark-svelte cold build is dominated by compiling ~1,700 lucide icon components (compile cache makes rebuilds 1.26 s).
