# Does soroe need a build cache? (2026-12-21)

4 cores, bun 1.5.0, soroe main 1c61bc5. Every build is cold (no `node_modules/.cache`), median of 3, interleaved.
"cached" = the same build with every bundler plugin's `onLoad` result read back from disk (`prof.ts`,
keyed by plugin + path + file contents): the most a cache of compiled files could save on an
unchanged re-build. Projects from `../oss/` and `../scale/`; Storybook times from `../oss/` (cold).

## How to run

```sh
export PATH=<mise bun 1.5 dir>:$PATH
bash ../oss/setup.sh && WORK=/tmp/wc-bench-work bash ../lib/setup.sh && WORK=/tmp/wc-bench-work bash ../scale/setup.sh 10000 50000
bash run.sh ark-vue=/tmp/wc-oss-work/ark/packages/vue mantine=/tmp/wc-bench-work/fixtures/mantine ...
bun --cpu-prof --cpu-prof-dir=/tmp/p <soroe>/src/cli.ts build && bun cpuprofile.ts /tmp/p/*.cpuprofile  # where JS time goes
```

## Result

| project (stories) | renderer / plugins            | no cache | plugin outputs cached  | cache (gzip) | Storybook |
| ----------------- | ----------------------------- | -------- | ---------------------- | ------------ | --------- |
| ark-react (611)   | React                         | 0.36 s   | 0.40 s                 | 12 KB        | 14.9 s    |
| ark-vue (600)     | Vue SFC (`soroe:vue`)         | 2.32 s   | **0.44 s**             | 464 KB       | 36.2 s    |
| ark-svelte (596)  | Svelte (`soroe:sveltekit`)    | 4.47 s   | **0.96 s**             | 1.3 MB       | 11.3 s    |
| rac-tw (82)       | React + bun-plugin-tailwind   | 0.73 s   | 0.49 s (unsafe, below) | 20 KB        | 24.8 s    |
| rac-docs (58)     | React                         | 0.29 s   | 0.28 s                 | —            | 31.0 s    |
| radix (315)       | React                         | 0.24 s   | 0.24 s                 | —            | 34.9 s    |
| swc (418)         | Lit + PostCSS plugin + 21 MDX | 2.66 s   | 2.06 s                 | 104 KB       | 11.0 s    |
| Mantine (1,263)   | React, package docgen         | 0.76 s   | 0.76 s                 | 184 KB       | 15.5 s    |
| generated 10,000  | React                         | 0.83 s   | 0.84 s                 | 120 KB       | 9.6 s     |
| generated 50,000  | React + 250 MDX               | 3.93 s   | 4.01 s                 | 612 KB       | 63.9 s    |

Unpacking any of these caches takes < 0.1 s locally; on CI the cache step's own overhead (not measured
here) comes on top.

## Where the rest of the time goes (CPU profile, outside `Bun.build`)

| project          | item                                                 | time    | cacheable?                                 |
| ---------------- | ---------------------------------------------------- | ------- | ------------------------------------------ |
| Mantine          | docgen (`storyDocgen`, `.d.ts` of @mantine/*)        | ~0.45 s | yes, but it is slow code first (see below) |
| generated 50,000 | docgen of 5,000 components                           | ~1.9 s  | same                                       |
| generated 50,000 | indexer (`analyzeCsf`)                               | ~1.0 s  | yes                                        |
| swc              | MDX compile (remark plugins → @mdx-js/mdx), 21 pages | ~1.6 s  | yes                                        |

docgen measured by turning it off (`typescript.reactDocgen: false`): Mantine 0.88 → 0.46 s, 50,000 4.4 → 2.5 s.
Before docgen landed, 50,000 built in 2.0 s.

## Reading

- React / TS-only projects (most, including 50,000 stories): bundling is Bun's native code, a cache
  saves nothing. Here no cache is right.
- Vue and Svelte: the per-file compile in a JS plugin is 80% of the build; a cache cuts it 5×.
- docgen now costs half of a React build; it should get faster code (that helps every cold CI run)
  before anything is cached.
- Not every plugin output can be keyed by its own file: Tailwind's CSS depends on the classes in
  every source file, so the rac-tw "cached" number would be a stale stylesheet. A real cache must
  only cover per-file compiles (Vue, Svelte, MDX, docgen) and key on compiler version + options.
- Storybook's Vite builders keep no build cache; its webpack builder caches in `node_modules/.cache`.
