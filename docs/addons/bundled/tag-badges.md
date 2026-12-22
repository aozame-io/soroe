# Tag badges

The tag-badges addon shows [tags](../../writing-stories/tags.md) as badges: next to entries in the
sidebar, and in the toolbar for the open story or docs page. It reads the same configuration as the
community addon `storybook-addon-tag-badges`.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/tag-badges'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

function Button({ label }: { label: string }) {
  return <button type="button">{label}</button>;
}

const meta = {
  component: Button,
  args: { label: 'Button' },
  tags: ['version:1.2.0', 'new'],
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Legacy: Story = { tags: ['deprecated'] };
```

## Default badges

| Tags                                  | Badge                                        |
| ------------------------------------- | -------------------------------------------- |
| `new`                                 | New                                          |
| `alpha`, `beta`, `rc`, `experimental` | Alpha, Beta, Release candidate, Experimental |
| `deprecated`                          | Deprecated                                   |
| `outdated`                            | Outdated                                     |
| `danger`                              | Danger                                       |
| `code-only`                           | Code Only                                    |
| `version:*`, `v:*`                    | The version (turquoise below 1.0)            |

A component or group has the tags that all of its stories, docs pages and tests share. The sidebar
shows one badge per entry, the first in config order. A story, docs page or test does not repeat a
badge that its component already shows; components and groups always show theirs. The toolbar shows
every badge of the open entry.

## Custom badges

Set `tagBadges` in `.soroe/manager.ts`. Put your entries before the defaults: a tag uses the
first entry that matches it.

```ts file=.soroe/manager.ts
import {
  defaultConfig,
  type TagBadgeParameters,
} from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  tagBadges: [
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: getTagSuffix(tag) ?? 'unknown',
        style: getTagSuffix(tag) === 'done' ? 'green' : 'orange',
        tooltip: { title: 'Design status', desc: 'Where the design stands' },
      }),
      display: { sidebar: [{ type: 'component', skipInherited: false }], toolbar: true },
    },
    ...defaultConfig,
  ] satisfies TagBadgeParameters,
  tagBadgesOptions: { compactSidebar: true },
});
```

- `tags`: a string (exact match), a `RegExp`, or `{ prefix }` / `{ suffix }` to match the part
  before or after the first `:`. A string in `prefix` / `suffix` must match the whole part.
- `badge`: `{ text, shortText?, style?, tooltip? }`, or a function of `{ tag, entry, context,
  getTagParts, getTagPrefix, getTagSuffix }` that returns one. `style` is a preset (`grey`, `green`,
  `turquoise`, `blue`, `purple`, `pink`, `red`, `orange`, `yellow`) or CSS properties in camelCase;
  `borderColor` draws an inner ring.
- `display`: where the badge shows, for which entry types (`group`, `component`, `docs`, `story`,
  `test`). `sidebar` takes `true`, `false` or `{ type, skipInherited }`; `toolbar` and `mdx` take
  `true`, `false` or a type.
- `tagBadgesOptions.compactSidebar`: sidebar badges become 40 px pills with `shortText`; the full text
  is in the tooltip.
- `tagBadgesOptions.legacyTagIntersection` (default `true`): a component or group shows the tags that
  everything below it shares, docs pages and tests included. With `false` it shows the tags Storybook 11
  gives it: those its stories share.

The sidebar badges come from the `renderLabel` and `renderAriaLabel` sidebar options, which the addon
sets unless your manager file sets its own `renderLabel`. Call the addon's `renderLabel` /
`renderAriaLabel` from `manager-helpers` inside yours to keep the badges.

## Tooltips

_Added after 0.0.2 ([what's new](../../whats-new.md))._

A badge with a `tooltip` is a button in the toolbar and in MDX pages. A string shows while the badge is
hovered or focused. An object opens with a click: `title`, `desc` and `links`, a list of
`{ title, href?, onClick? }`. Sidebar badges have no tooltip.

```ts nocheck
tooltip: {
  title: 'Design status',
  desc: 'Where the design stands',
  links: [{ title: 'Open the board', href: 'https://example.com/board' }],
}
```

## In MDX pages

_Added after 0.0.2 ([what's new](../../whats-new.md))._

`MDXBadges` shows the badges for the tags of a stories file or of a story, and `CustomBadge` a badge of
your own:

```mdx file=src/components/Button.mdx
import { Meta } from '@soroe/soroe/blocks';
import { CustomBadge, MDXBadges } from '@soroe/soroe/addons/tag-badges/manager-helpers';
import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

# Button <MDXBadges of={ButtonStories} />

## Legacy <MDXBadges of={ButtonStories.Legacy} />

<CustomBadge text="Draft" style="turquoise" />
```

Without `of`, `MDXBadges` takes the file the page is attached to. The `mdx` condition of `display` takes
`component` (a stories file) and `story`. The badges come from the catalog UI, which has the config:
a page opened on its own (`iframe.html`) shows none, and a link with only an `onClick` is left out.
