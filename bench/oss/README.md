# Real-world Storybook projects on soroe

Seven public Storybook setups, pinned, built with their own Storybook and with soroe
(config copied from `.storybook/main.ts` as closely as possible), then every story opened in both
static builds and compared.

| name       | repo (commit)                                             | Storybook                                           | stories / entries |
| ---------- | --------------------------------------------------------- | --------------------------------------------------- | ----------------- |
| ark-react  | chakra-ui/ark `ac93b59` packages/react                    | 11.0.3 react-vite                                   | 611 / 611         |
| ark-vue    | same, packages/vue                                        | 11.0.3 vue3-vite                                    | 600 / 600         |
| ark-svelte | same, packages/svelte                                     | 11.0.3 sveltekit                                    | 596 / 596         |
| rac-tw     | adobe/react-spectrum `8681744` starters/tailwind          | 9 react-vite                                        | 82 / 133          |
| rac-docs   | same, starters/docs                                       | 9 react-webpack5                                    | 58 / 110          |
| radix      | radix-ui/primitives `72b4895` apps/storybook              | 9 react-vite                                        | 315 / 315         |
| swc        | adobe/spectrum-web-components `60b3c22` gen2/packages/swc | 11.0.3 web-components-vite (patched by the project) | 418 / 521         |

Latest results: [RESULTS.md](RESULTS.md).

The repositories and commits are in `sources.ts`. The [gallery](../../docs/gallery.md) of the website publishes some of
these catalogs (`scripts/site/siteCatalogs.ts`), so a new commit there changes the site too.

## Run

```sh
export PATH=<mise bun 1.5 dir>:$PATH            # bun 1.5 (mise which bun)
bun setup.ts            # or: bun setup.ts ark radix  (clones to $WORK=/tmp/wc-oss-work; WC_DIR=<checkout> for another soroe)
bun build-all.ts                     # soroe builds -> $WORK/wc/<name>
WORK=... bun cmp-all.ts ark-react:$WORK/wc/ark-react:$WORK/out/ark-react-sb ...   # -> results/latest/
ROUNDS=3 bun time-builds.ts          # cold build times, interleaved -> results/latest/builds.tsv
RUNS=3 SB_RUNS=1 bun dev-all.ts      # dev server: first story + HMR (dev/<name>.json) -> results/latest/dev-*.json
node docs-text.cjs 6391 6392 out.tsv  # every docs page: text length soroe vs Storybook (both builds served)
```

Set `PW_CHROMIUM=/path/to/chrome` when Playwright's own browser is not installed.

`compare.cjs`: per story, soroe via `__SOROE__.test(id)` (render, play, a11y per
`parameters.a11y.test`), Storybook via its channel events (`storyRendered`/`playFunctionThrewException`...);
screenshots 1000x750 diffed with pixelmatch (threshold 0.1), >0.5% differing pixels saved to `img/`;
the DOM under `#storybook-root` (with shadow trees, without generated ids and class names) compared as
text, differing pairs saved to `dom/`.
Docs entries: page rendered text on both sides.

HMR edits (`dev/<name>.json`) change a component the story renders as a component. Ark React's
stories are re-exported function stories (`export { Basic } from './examples/basic.tsx'`): an edit
of `basic.tsx` is taken by React Fast Refresh, which has no mounted `Basic` to refresh, so neither
Storybook nor soroe shows it until reload. Its edit is in `accordion-item-trigger.tsx` instead.

## Project patches (applied for both tools)

- ark: `with-collapsible.vue` imports `Collapsible.module.css` with the wrong case (fails on Linux).
- rac: `react-aria-components` pinned to 1.23.0 (the lockfile's 1.14 lacks subpath exports; Storybook fails too).
  `locks/rac-tw.yarn.lock` is the Tailwind starter's lockfile with that version.
- radix: `radio-group.stories.module.css` has a stray `,` line, which Bun's CSS parser rejects.

## Overlays (what a user writes instead of `.storybook/main.ts`)

`overlays/<name>/`: `soroe.config.ts`, `bunfig.toml` plugins (Vue/Svelte/SvelteKit plugins,
`@soroe/soroe/storybook-compat`, bun-plugin-tailwind) and the projects' Vite aliases / PostCSS as a
Bun plugin (`wc-alias.ts`, `wc-swc-plugin.ts`). Vite `resolve.alias` must be tsconfig `paths` where
the files use TS decorators: Bun 1.5 does not apply a folder's tsconfig to files a plugin resolved.
