# Compare before and after

_Added after 0.0.3 ([what's new](../whats-new.md))._

For a design review, the catalog can show each story as it was before a change next to how it is now.
Both are the real stories, not pictures: you can click, type and resize them. Give the address of the
same catalog from before the change, for example the one built from your main branch:

![A banner compared with a slider: the version before on the left, the version after on the right, and the view buttons above](../images/compare.webp)

<video src="../images/compare.mp4" controls muted loop playsinline preload="metadata" aria-label="Dragging the slider across a banner, then switching to Side by side and to Difference"></video>

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: { url: 'https://design.example.com/main', title: 'main' },
});
```

`compare: 'https://…'` works too; without a `title`, the UI says "Before". Two buttons then turn
the comparison on and off: **Compare mode** at the top of the sidebar, and **Compare before and after** in the toolbar of every
story. While it is on, both buttons are marked, and a bar above the story says which view you see.

## The three views

![The same banner side by side: before on the left and after on the right](../images/compare-side-by-side.webp)

- **Slider**: both versions lie on top of each other. Drag the line, or focus it and use the arrow keys
  (Shift for bigger steps, Home and End for the edges).
- **Side by side**: each version is as wide as the whole canvas and drawn at half the size, so responsive
  layouts look as they do without the comparison. For small components, zoom in, or choose a small
  viewport: two that fit are not scaled down.
- **Difference**: what is the same is black. A small shift lights up everything after it, so use this view
  to find where a change starts, not to judge how big it is.

**Before** and **After**, at the two ends of the same row, show one version alone.

The other version gets the same args, globals (theme, locale and so on), viewport and zoom, and the two
scroll together. `compare=slider`, `compare=side` or `compare=diff` in the address opens a view, so
**Copy link** gives reviewers exactly what you see.

### Docs pages

_Added after 0.1.0-beta.2 ([what's new](../whats-new.md))._ The docs page of a component has the same three views, so a changed
description, table of props or code shows next to the stories. MDX and Markdown pages have them, too; in a catalog built with
`--review`, those show [their changed lines](#the-stories-that-changed) instead.

With `--review`, the docs page of a component has one more view: **Changed lines** shows the description, the props with their types
and defaults, and the code of the stories as text, with **−** and **+**. It reads the
[manifests](../ai/manifests.md) of both catalogs. Texts that a story file sets in `argTypes` are not part of them: they show in the other views.

A catalog on another origin shows its docs pages in English and in light colors, because its address does not carry the language and
the colors of your UI. Serve both from one origin to compare them.

## Several points in the past

_Added after 0.0.5 ([what's new](../whats-new.md))._

To see what changed since a release, or since a commit, give `compare` a list. Each entry is one catalog
from the past:

```ts file=soroe.config.ts project=points
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    { url: 'https://design.example.com/v2.0', title: 'v2.0' },
    { url: 'https://design.example.com/v1.0', title: 'v1.0' },
  ],
});
```

The comparison opens with the first one. A list next to **Before** chooses another; the view, the args and
the scroll position stay. `compareWith=` in the address names the choice, so a copied link opens the same
point. The name in the address is made of the title: `v2.0` becomes `compareWith=v2-0`.

On the command line, repeat `--compare`, with the title before the address:

```sh
bunx soroe build -o review --compare main=./main --compare v2.0=./v2.0
```

What stands before the first `=` is the title, unless it has a `/`, `:`, `?` or `#`. Start a relative
address that has a `=` of its own with `./`.

A catalog is loaded only when someone chooses it.

### What changed since each point

[The list of changed stories](#the-stories-that-changed) follows the choice too. Say which git ref each
catalog was built from, with `ref` in the config or with one `--review` for each `--compare`, in the
same order:

```ts file=soroe.config.ts project=refs
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: './main', title: 'main' },
    { url: './v2.0', title: 'v2.0', ref: 'v2.0' },
  ],
});
```

`soroe build --review origin/main` then writes one list for each catalog that has a ref: the stories
changed since `origin/main` for the first, and since `v2.0` for the second. The page with
all components gets the same list of points as the comparison, the marks are those of the chosen one, and a story
opened from the page is compared with that point. For a catalog without a ref, the page says that it has no list.
The lists are only written with `--review`, because they need the git history.

### Every release

To compare with any release, publish the catalog of each release once, at an address of its own, and leave it
there. Your catalog only holds the list of addresses, so it does not get larger with each release. The config
is TypeScript and can make the list from the git tags, newest first:

```ts file=soroe.config.ts project=releases
import { defineConfig } from '@soroe/soroe';

const tags = await Bun.$`git tag --list 'v*' --sort=-v:refname`.text();
const releases = tags.split('\n').filter((tag) => tag !== '');

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    ...releases.map((tag) => ({
      url: `https://design.example.com/${tag}`,
      title: tag,
      ref: tag,
    })),
  ],
});
```

A new tag is then in the list at the next build, with no change to the config. The build needs the tags: in
GitHub Actions, get them with `fetch-depth: 0` in `actions/checkout`.

### Building the catalogs from before

Soroe does not build them: each needs the dependencies of its own commit. If each release already
publishes its catalog, give `compare` those addresses and build nothing. Otherwise check out each ref
into its own folder and build it there, after the build of the current branch (a build empties its
output folder):

```sh
bunx soroe build -o review \
  --compare main=./main --review origin/main \
  --compare v2.0=./v2.0 --review v2.0
for ref in origin/main v2.0; do
  git worktree add "../at-${ref##*/}" "$ref"
  (cd "../at-${ref##*/}" && bun install && bunx soroe build -o "$OLDPWD/review/${ref##*/}")
done
bunx soroe preview -o review
```

Each is a whole catalog, so the folder to upload grows by the size of one build for each point. A tag
never changes: in CI, keep its catalog in a cache keyed by the commit, and only the current branch and
`main` are built again.

### Catalogs of older versions

A published catalog stays as it was built, so the version of Soroe that made it can be older than yours. You do
not have to build it again: catalogs of every version since 0.0.1 can be compared. Each change to Soroe is
tested against catalogs built with the released versions.

_Added after 0.1.0-beta.1 ([what's new](../whats-new.md))._ A catalog says in its `index.json` which version made it.
The bar over the story says when the two sides may differ for another reason than your change:

- **An arg did not arrive.** A catalog on another origin gets your args through its address, which cannot
  carry some characters, such as `<` and `/`. Catalogs built before 0.1.0-alpha.10 do not take text outside
  ASCII there either, such as Japanese. To compare with any arg, serve the catalogs from one origin.
- **The other catalog is newer than yours.** It was built with a version of Soroe that yours does not know.

## For a pull request

Build the base branch and the pull request into one folder, and point one at the other. `--compare`
sets the address without changing the config, and `--review` adds [the list of changed stories](#the-stories-that-changed):

```sh
bunx soroe build -o review --compare ./before --review origin/main
git worktree add ../base origin/main
(cd ../base && bun install && bunx soroe build -o "$OLDPWD/review/before")
bunx soroe preview -o review
```

Build the pull request first: a build empties its output folder.

Upload `review/` to any static host to share it. A relative address starts at the catalog's own page.

## The stories that changed

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

![The page with all components, narrowed to the ones that changed, each marked as New, Modified or Related](../images/review.webp)

`soroe build --review <ref>` finds the stories that the branch changed since it forked from that git ref, and marks them in
the catalog. Link to `?path=/review/` from the pull request: it opens the
[page with all components](../get-started/browse-stories.md#see-components-side-by-side), narrowed to those that changed.

- Each component on that page is marked **New**, **Modified** or **Related**. Modified stories are
  those of the changed component itself or, when it has none, those that use it directly. Related stories
  show it inside something else.
- **Changed only** at the top of the page switches between the changed components and all of them.
- A click opens the story in the comparison above, if there is a catalog to compare with. The bar over the
  story steps through the others, the modified ones first, and leads back to the page.
- **Compare mode** at the top of the sidebar compares the story on screen right away if it changed, and opens the first one
  that changed if not. The same button leads back to the catalog as usual.
- In the compare mode, the sidebar lists the changed stories only. Choose **All** under the filter field to see the others too.
  A component with a new or modified story keeps its docs page there, without a mark.

![The changed lines of a docs page: removed ones in red with a minus, added ones in green with a plus](../images/compare-docs.webp)

**Docs pages** written in MDX or Markdown are compared as text. In the compare mode, a page that changed shows its lines as
a pull request does: removed lines with **−**, added ones with **+**, in one column or side by side. **Page**
above them shows the page itself. Below the changed components, the page with all components has a row for each of
them, with its lines inside, and also for the pages that were deleted. When a page imports others, such as its translations, their changes are
part of it.

These lines are written into the catalog, so whoever can open it can read them. Comments are left out: `{/* … */}` and
`<!-- … -->` become empty lines, and a page where nothing else changed is not listed. JavaScript comments in the
`import` and `export` lines of a page stay.

The list comes from the parts of the files that changed since the ref, and from what each story uses, style
sheets included. It follows the names a story imports: a story that takes only `Button` from
`components/index.ts` is not listed when `Badge` changes. Comments, types and formatting list nothing. What a
file does when it loads, such as `customElements.define()`, counts for every story that loads the file.

The list shows what **can** look different: a story that uses a changed component may not show the part
that changed. To see what does look different, run the
[visual tests against the base branch](../writing-tests/visual-testing.md#comparing-against-the-base-branch-instead).

A change to the preview file, to something it uses or to the config can change every story. The page names
such files instead of listing the whole catalog. It also names changed components and style sheets that
no story imports.

git needs the history back to where the branch forked. In GitHub Actions, get it with
`fetch-depth: 0` in `actions/checkout`. Without it, the build stops with an error.

## Limits

- The other catalog must allow cross-origin requests for its `index.json`, as in
  [composition](./composition.md). The Soroe dev server and `soroe preview` allow it for pages on the same machine.
- A story that the other catalog does not have, because it is new or was renamed, says so and is shown
  alone; docs pages do the same. Stories and docs pages of composed catalogs are not compared: the compare mode stays on, and
  the bar says so.
- Args that cannot be written in an address, such as functions, keep the value they have in the other
  version.
- A catalog on the same origin as yours, such as the `before` folder above, scrolls in step with yours,
  and shows another story without loading again when Soroe built it. A catalog on another origin loads
  again for each story and follows your scrolling a moment later, and scrolling together needs Soroe 0.0.4
  or later on both sides there: with an older one, or with a Storybook build, each side scrolls
  on its own. Areas that scroll inside a story always do.
