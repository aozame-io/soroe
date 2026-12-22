# Compare before and after

_Added after 0.0.3 ([what's new](../whats-new.md))._

For a design review, the catalog can show each story as it was before a change next to how it is now.
Both are the real stories, not pictures: you can click, type and resize them. Give the address of the
same catalog from before the change, for example the one built from your main branch:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: { url: 'https://design.example.com/main', title: 'main' },
});
```

`compare: 'https://…'` works too; without a `title`, the UI says "Before". The
**Compare before and after** button then appears in the toolbar of every story.

## The three views

- **Slider**: both versions lie on top of each other. Drag the line, or focus it and use the arrow keys
  (Shift for bigger steps, Home and End for the edges). A click on **Before** or **After** shows that
  version alone.
- **Side by side**: each version is as wide as the whole canvas and drawn at half the size, so responsive
  layouts look as they do without the comparison. For small components, zoom in, or choose a small
  viewport: two that fit are not scaled down.
- **Difference**: what is the same is black. A small shift lights up everything after it, so use this view
  to find where a change starts, not to judge how big it is.

The other version gets the same args, globals (theme, locale and so on), viewport and zoom, and the two
scroll together. `compare=slider`, `compare=side` or `compare=diff` in the address opens a view, so
**Copy link** gives reviewers exactly what you see.

## For a pull request

Build the base branch and the pull request into one folder, and point one at the other. `--compare`
sets the address without changing the config:

```sh
bunx soroe build -o review --compare ./before
git worktree add ../base origin/main
(cd ../base && bun install && bunx soroe build -o "$OLDPWD/review/before")
bunx soroe preview -o review
```

Build the pull request first: a build empties its output folder.

Upload `review/` to any static host to share it. A relative address starts at the catalog's own page.

To see **which** stories changed, run the
[visual tests against the base branch](../writing-tests/visual-testing.md#comparing-against-the-base-branch-instead).

## Limits

- The other catalog must allow cross-origin requests for its `index.json`, as in
  [composition](./composition.md). The Soroe dev server and `soroe preview` do.
- A story that the other catalog does not have, because it is new or was renamed, says so and is shown
  alone. Stories of composed catalogs and docs pages are not compared.
- Args that cannot be written in an address, such as functions, keep the value they have in the other
  version.
- Scrolling together needs this version of Soroe on both sides. With an older one, or with a Storybook
  build, each side scrolls on its own. Areas that scroll inside a story always do.
