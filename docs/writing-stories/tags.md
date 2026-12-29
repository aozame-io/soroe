# Tags

Tags are labels on stories and docs pages. Some are built in and decide where an entry shows up; you
can add your own to group, filter or hide stories.

## Applying tags

Tags can be set in the preview file, on the meta and on a story. They add up from the outside in, and
a tag prefixed with `!` removes a tag inherited from an outer level:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Every story in this file: a docs page, and the custom "stable" tag
  tags: ['autodocs', 'stable'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Still built, but left out of tests
export const Experimental: Story = { tags: ['!test', 'experimental'] };

// Only for tests: not listed in the sidebar
export const ManyButtons: Story = { tags: ['!dev'] };
```

## Built-in tags

| Tag        | Applied                  | Effect                                                                                  |
| ---------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `dev`      | to everything by default | Listed in the sidebar of the catalog. Remove with `!dev` to hide                        |
| `test`     | to everything by default | Run by `soroe test`, Vitest and bun test. Remove with `!test`                           |
| `manifest` | to everything by default | Described in the [manifests](../ai/manifests.md) for AI agents. Remove with `!manifest` |
| `autodocs` | by you                   | Generates a docs page for the component ([Autodocs](../writing-docs/autodocs.md))       |
| `play-fn`  | automatically            | The story has a play function                                                           |
| `test-fn`  | automatically            | The entry is a test written with `.test()` ([CSF Factories](./csf-factories.md))        |
| `!visual`  | by you                   | Skips the story in visual tests ([Visual tests](../writing-tests/visual-testing.md))    |

To give every story a docs page, add `autodocs` in the preview file:

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = { tags: ['autodocs'] };

export default preview;
```

## Filtering by tag

![The tag filter open next to the filter field: built-in filters and the project's tags, each with a count and an Exclude button](../images/tag-filter.webp)

The button next to the sidebar's filter field lists every tag. Click a tag to show only entries that have it,
or exclude it to hide them. The built-in filters "Documentation", "Play" and "Testing" select docs
pages, stories with a play function and tests. The selection is written to the URL
(`tags=stable;!experimental`).

## Configuring tags

The `tags` option of `soroe.config.ts` sets how each tag behaves:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  tags: {
    // Hidden by the sidebar filter until someone includes it
    experimental: { defaultFilterSelection: 'exclude' },
    // Never in the sidebar or on docs pages, and not offered in the filter
    internal: { hideFromSidebar: true, hideFromAutodocs: true, hideFromFilterPanel: true },
  },
});
```

| Option                   | Effect                                                                           |
| ------------------------ | -------------------------------------------------------------------------------- |
| `defaultFilterSelection` | `'include'` or `'exclude'`: the filter's state when nothing is chosen in the URL |
| `hideFromSidebar`        | Entries with the tag are not listed; the filter cannot bring them back           |
| `hideFromAutodocs`       | Stories with the tag are left out of generated docs pages                        |
| `hideFromFilterPanel`    | The tag is not offered in the filter menu                                        |

Tests can be filtered by tag too: `@soroe/soroe/vitest` and `@soroe/soroe/bun-test` take
`tags: { include, exclude, skip }` (see [Vitest and bun test](../writing-tests/integrations/vitest.md)).
