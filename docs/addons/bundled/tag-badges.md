# Tag badges

The tag-badges addon shows [tags](../../writing-stories/tags.md) as badges: next to entries in the
sidebar, and in the toolbar for the open story or docs page. It reads the same configuration as the
community addon `storybook-addon-tag-badges`.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/tag-badges'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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

Set `tagBadges` in `.web-catalog/manager.ts`. Put your entries before the defaults: a tag uses the
first entry that matches it.

```ts file=.web-catalog/manager.ts
import {
  defaultConfig,
  type TagBadgeParameters,
} from 'web-catalog/addons/tag-badges/manager-helpers';
import { addons } from 'web-catalog/manager';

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

The sidebar badges come from the `renderLabel` and `renderAriaLabel` sidebar options, which the addon
sets unless your manager file sets its own `renderLabel`. Call the addon's `renderLabel` /
`renderAriaLabel` from `manager-helpers` inside yours to keep the badges.

## Not yet supported

- The `MDXBadges` and `CustomBadge` blocks for MDX pages.
- Links in tooltips: tooltips show their title and description as plain text.
- `tagBadgesOptions.legacyTagIntersection: false`: components always get the shared tags.
