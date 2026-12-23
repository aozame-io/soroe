# Toolbars & globals

Globals are values that apply to every story, rather than to one: a theme, a locale, a density. Define
them with `globalTypes` in the preview file, and each one with a `toolbar` gets a menu in the toolbar.
Stories read the current value from `context.globals`, typically in a decorator.

![A toolbar menu of the project, Density, open with Comfortable and Compact](../images/toolbar-globals.webp)

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  globalTypes: {
    density: {
      description: 'Spacing of components',
      toolbar: {
        title: 'Density',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
  },
  initialGlobals: { density: 'comfortable' },
  decorators: [
    (Story, { globals }) => (
      <div style={{ padding: globals['density'] === 'compact' ? 4 : 16 }}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

- `items` can be strings (used as both value and title) or `{ value, title }` objects.
- `initialGlobals` sets the value when the catalog opens; `defaultValue` in the global type does the
  same for one global.
- A menu with only a light and a dark item is a button that switches between them. Other menus for the
  `theme`, and those for the `locale`, `lang` or `language`, show an icon instead of the value
  (added after 0.1.0-alpha.4, [what's new](../whats-new.md)).
- The selected values are kept in the URL (`globals=density:compact`).

## Pinning globals in stories

Set `globals` on a meta or a story to fix a value for those stories. The toolbar shows the menu as
locked while such a story is selected:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Compact: StoryObj<typeof meta> = { globals: { density: 'compact' } };
```

## Reading and changing globals in code

Decorators, `render` and `play` get `globals` in their context. Inside decorators and addons,
`useGlobals()` from `@soroe/soroe/preview-api` returns the globals and a function to update them.

The built-in tools use globals too: `backgrounds`, `viewport`, `measureEnabled`, `outline` and
`vision`; addons add their own, such as `locale` for the i18n addon.
