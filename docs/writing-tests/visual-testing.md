# Visual tests

Visual tests catch changes in appearance that functional tests miss: a broken layout, a wrong color, a
missing icon. `soroe test --visual` takes a screenshot of every story after its play function and
accessibility check, and compares it pixel by pixel with an approved baseline image. Everything runs
locally or in your CI: no external service, and no extra dependencies (the PNG codec and the image
comparison are built in).

```sh
bunx soroe test --visual   # compare; a missing baseline is created locally and fails on CI
bunx soroe test -u         # accept the current look: rewrite the baselines, then commit them
```

Stories run in several browser pages at once, one fewer than the CPUs (as Storybook's test-runner
does; two on a machine with two CPUs). Change it with `--maxWorkers <n>`.

## Baselines

Baselines are stored in `__visual__/<platform>/<story id>.png`. Fonts and anti-aliasing differ between
operating systems, so each platform has its own folder: commit the baselines made on the same OS as
your CI runs on. Change the folder with `visual.dir` in `soroe.config.ts`, or point a single run
elsewhere with `--snapshots <dir>`.

When a story has no baseline yet, `--missing` decides what happens: `write` (create it), `fail` or
`skip`. The default is `fail` on CI (when the `CI` environment variable is set) and `write` elsewhere.

A baseline that no story produces any more (a renamed story, a removed mode) is listed as `obsolete`
when every story ran. `-u` deletes it.

## Reading the results

When something differs, `catalog-visual-report/index.html` shows the baseline, the new screenshot and a
diff, next to a machine-readable `report.json`. In the diff, changed pixels are red, anti-aliased pixels
that were ignored are yellow, and ignored areas are blue. A change of a small area is also shown
enlarged, and "Slide between baseline and actual" puts the two images on top of each other with an edge
that you drag. Inside GitHub Actions a table of the
differences is also added to the job summary. Change the folder with `--report` or `visual.reportDir`.

## What is captured

- The story's content and 16 pixels around it; stories with `layout: 'fullscreen'` capture the whole
  viewport. A small centered button does not drown in empty space. `cropToViewport: true` captures the
  viewport as it is instead.
- What a story renders outside its own element, such as a dialog or a menu in `<body>` (a portal), is captured too.
- Before the screenshot, animations and transitions are finished, the text cursor is hidden, and fonts
  and images have loaded.
- While something visible has `aria-busy="true"`, the story is still loading, and the screenshot waits for it,
  for up to one second. A story that shows its loading state on purpose is not held up once it has its
  baseline. For data that takes longer, set `delay`.
- A screenshot that equals its baseline byte for byte passes at once. Otherwise more screenshots are
  taken until two in a row are the same, so a late request or a JavaScript animation does not decide
  the result. A page that never holds still fails with a note saying so.
- Anti-aliased pixels (the soft edges of text and shapes, which move with sub-pixel changes) are not
  counted as differences. `diffIncludeAntiAliasing: true` counts them.
- A color may differ a little (`threshold`, 0.1), because browsers do not blend colors the same way every
  time. Where a faint change fills an area of 100 pixels or more, such as a button in a slightly wrong
  brand color, it is a difference anyway. Setting a `threshold` of your own turns this second check off.

## Settings per story

`parameters.visual` (on a story, a meta or the preview) tunes the capture. The `visual` option of
`soroe.config.ts` sets project-wide defaults with the same keys.

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      // One screenshot per viewport (default 1024×768)
      viewports: [375, { width: 1280, height: 800 }],
      // Let colors differ this much, 0 to 1 (faint changes of whole areas pass too)
      threshold: 0.2,
      // Allow this many differing pixels (maxDiffPixelRatio for a share)
      maxDiffPixels: 10,
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const WithClock: Story = {
  args: { label: new Date().toLocaleTimeString() },
  // Paint over parts that change on every run, and wait a little longer
  parameters: { visual: { mask: ['button'], delay: 200 } },
};

// Not captured (the "!visual" tag does the same)
export const Animated: Story = { parameters: { visual: { disable: true } } };
```

| Key                       | Meaning                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `modes`                   | One screenshot per mode, with its globals (see [Modes](#modes))                               |
| `viewports`               | One screenshot per viewport: a width, `{ width, height }` or `'375x667'`                      |
| `threshold`               | Per-pixel color tolerance, 0 (exact) to 1. Default `0.1`, stricter for whole areas            |
| `maxDiffPixels`           | Differing pixels that still pass                                                              |
| `maxDiffPixelRatio`       | Share of differing pixels that still passes, 0 to 1                                           |
| `diffIncludeAntiAliasing` | Count anti-aliased pixels as differences. Default `false`                                     |
| `mask`                    | CSS selectors painted over before the screenshot                                              |
| `ignoreSelectors`         | CSS selectors whose area is left out of the comparison (still visible in the images)          |
| `delay`                   | Extra milliseconds to wait before the screenshot                                              |
| `cropToViewport`          | Capture the viewport instead of the story's content                                           |
| `prefersColorScheme`      | Emulate `prefers-color-scheme`: `'light'` or `'dark'`. A mode can set its own                 |
| `prefersReducedMotion`    | Emulate `prefers-reduced-motion`: `'reduce'` or `'no-preference'`                             |
| `forcedColors`            | Emulate `forced-colors`: `'active'` or `'none'`                                               |
| `media`                   | Emulate the CSS media type: `'print'` or `'screen'`                                           |
| `disable`                 | `true` skips the screenshot (the story still renders, plays and is checked for accessibility) |

`prefersColorScheme`, `prefersReducedMotion`, `forcedColors` and `media` are applied before the
screenshot, after the story rendered: CSS follows them, code that read `matchMedia` while rendering does
not. In a [mode](#modes) they are applied before the story renders, so both follow.

Layout measured by JavaScript inside the story is not recomputed when the viewport changes between
screenshots; CSS media queries are.

## Modes

A mode is a set of [globals](../essentials/toolbars-and-globals.md) to render the story with: a theme, a
locale, a viewport. Each mode gets its own screenshot, `<story id>.<mode>.png`, and the story renders
again (loaders, play function and all) for each one. Modes set on the preview or a meta are inherited
and merged by name, so a story can turn one off with `disable: true`.

```tsx file=src/components/Button.stories.tsx project=modes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // viewport: a key of parameters.viewport.options, '375x667', a width or { width, height }
        'dark mobile': { theme: 'dark', viewport: 'mobile1' },
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Only the light and dark screenshots for this one
export const Secondary: Story = {
  parameters: { visual: { modes: { 'dark mobile': { disable: true } } } },
};
```

`prefersColorScheme: 'dark'` in a mode is not a global: the browser reports a dark color scheme, for
components that follow the system (the `prefers-color-scheme` media query or `matchMedia`).

Modes also count without screenshots: `soroe test` runs the play function and the
[accessibility check](./accessibility-testing.md#dark-mode-themes-and-languages) in each of them.

When a story has modes, `viewports` is not used: give a mode a `viewport` instead. A story's own
`globals` win over a mode's, as they do in the toolbar.

## Stable data: `isVisualTest()`

`isVisualTest()` is `true` while `soroe test --visual` renders the story. Use it to replace data
that changes from run to run.

```ts file=src/clock.ts
import { isVisualTest } from '@soroe/soroe';

export const now = (): Date => (isVisualTest() ? new Date('2026-01-01T09:00:00Z') : new Date());
```

## Coming from Chromatic

Stories written for Chromatic keep working: `parameters.chromatic` is read as well, below
`parameters.visual`. `modes`, `delay`, `diffThreshold` (the same as `threshold`),
`diffIncludeAntiAliasing`, `disableSnapshot` (the same as `disable`), `ignoreSelectors`,
`cropToViewport`, `prefersReducedMotion`, `forcedColors`, `media` and `viewports` mean the same.
`isChromatic()` becomes `isVisualTest()`, and TurboSnap
[`--changed`](./in-ci.md#only-what-changed). What has no equivalent: the hosted review and approval UI
and other browsers than Chrome. Here a baseline is accepted by committing it.

## Comparing against the base branch instead

Committed baselines need updating whenever the look changes on purpose. An alternative is to compare
each pull request with its base branch on the same machine: check the base out in a second worktree,
capture it with `test -u --snapshots <tmp>`, then run `test --visual --snapshots <tmp> --missing skip` on
the pull request. Both sets of screenshots come from the same OS and fonts, so only real changes show
up. Report the differences rather than failing the job, since intended changes look the same as
regressions.

The same works on your own machine, to see what your uncommitted changes did to the look. Nothing has
to be captured beforehand and nothing is committed:

```sh
git worktree add --detach /tmp/base HEAD
ln -s "$PWD/node_modules" /tmp/base/node_modules
(cd /tmp/base && bunx soroe test -u --snapshots /tmp/base-shots)
bunx soroe test --visual --snapshots /tmp/base-shots
git worktree remove --force /tmp/base
```

The second run lists each story that looks different as `changed`, and each story that the last commit
does not have as `new`. The pictures are in the [report](#reading-the-results). Run it from the root of
the repository; when the catalog is in a subfolder, `cd` into the same subfolder of `/tmp/base` and link
that folder's `node_modules` too. For a branch, write its base (`origin/main`) in place of `HEAD`.

## Same pixels on every machine

Screenshots made on different operating systems, or with different fonts installed, differ slightly.
For baselines that match everywhere, make and check them in the same container, for example the
official Playwright image, which ships Chromium with its fonts:

```sh
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble \
  sh -c 'npx soroe test --visual --browser "$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1)"'
```
