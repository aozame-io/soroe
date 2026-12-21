# Visual tests

Visual tests catch changes in appearance that functional tests miss: a broken layout, a wrong color, a
missing icon. `web-catalog test --visual` takes a screenshot of every story after its play function and
accessibility check, and compares it pixel by pixel with an approved baseline image. Everything runs
locally or in your CI: no external service, and no extra dependencies (the PNG codec and the image
comparison are built in).

```sh
bunx web-catalog test --visual   # compare; a missing baseline is created locally and fails on CI
bunx web-catalog test -u         # accept the current look: rewrite the baselines, then commit them
```

## Baselines

Baselines are stored in `__visual__/<platform>/<story id>.png`. Fonts and anti-aliasing differ between
operating systems, so each platform has its own folder: commit the baselines made on the same OS as
your CI runs on. Change the folder with `visual.dir` in `web-catalog.config.ts`, or point a single run
elsewhere with `--snapshots <dir>`.

When a story has no baseline yet, `--missing` decides what happens: `write` (create it), `fail` or
`skip`. The default is `fail` on CI (when the `CI` environment variable is set) and `write` elsewhere.

## Reading the results

When something differs, `catalog-visual-report/index.html` shows the baseline, the new screenshot and a
diff with the changed pixels in red, next to a machine-readable `report.json`. Inside GitHub Actions a
table of the differences is also added to the job summary. Change the folder with `--report` or
`visual.reportDir`.

## What is captured

- The story's content and 16 pixels around it; stories with `layout: 'fullscreen'` capture the whole
  viewport. A small centered button does not drown in empty space.
- Before the screenshot, animations and transitions are finished, the text cursor is hidden, and fonts
  and images have loaded.

## Settings per story

`parameters.visual` (on a story, a meta or the preview) tunes the capture. The `visual` option of
`web-catalog.config.ts` sets project-wide defaults with the same keys.

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      // One screenshot per viewport (default 1024×768)
      viewports: [375, { width: 1280, height: 800 }],
      // Pixel color tolerance, 0 to 1
      threshold: 0.1,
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

Layout measured by JavaScript inside the story is not recomputed when the viewport changes between
screenshots; CSS media queries are.

## Comparing against the base branch instead

Committed baselines need updating whenever the look changes on purpose. An alternative is to compare
each pull request with its base branch on the same machine: check the base out in a second worktree,
capture it with `test -u --snapshots <tmp>`, then run `test --visual --snapshots <tmp> --missing skip` on
the pull request. Both sets of screenshots come from the same OS and fonts, so only real changes show
up. Report the differences rather than failing the job, since intended changes look the same as
regressions.
