# Args

Args are a story's inputs: the props of the component, or whatever the `render` function needs. They
are serializable values that the catalog can change at runtime, through the Controls panel or the URL,
without remounting the story.

## Story, meta and project args

Args are merged from three levels. A later level wins over an earlier one, key by key:

1. `args` in the preview file apply to every story of the project;
2. `args` on the meta apply to every story of the file;
3. `args` on the story.

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // Every story in this file starts with these
  args: { label: 'Button', size: 'medium' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// label: 'Button', size: 'medium', primary: true
export const Primary: Story = { args: { primary: true } };

// label: 'Button', size: 'small'
export const Small: Story = { args: { size: 'small' } };
```

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  // Rarely needed: args every story in the catalog gets
  args: { disabled: false },
};

export default preview;
```

## Args in render functions

`render` receives the args and the story context:

```tsx file=src/components/ButtonPair.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

type Args = { firstLabel: string; secondLabel: string };

const meta: Meta<Args> = {
  title: 'Components/ButtonPair',
  args: { firstLabel: 'Back', secondLabel: 'Next' },
  render: ({ firstLabel, secondLabel }) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button label={firstLabel} />
      <Button label={secondLabel} primary />
    </div>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Finish: StoryObj<Args> = { args: { secondLabel: 'Finish' } };
```

## Changing args from inside a story

A component that reports its own state changes (a checkbox, a dialog) can write them back to the
args with `useArgs` from `@soroe/soroe/preview-api`, so the Controls panel stays in sync:

```tsx file=src/components/Checkbox.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { useArgs } from '@soroe/soroe/preview-api';

type Args = { label: string; checked: boolean };

const meta: Meta<Args> = {
  title: 'Components/Checkbox',
  args: { label: 'Subscribe', checked: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <label>
        <input
          type="checkbox"
          checked={args.checked}
          onChange={(event) => {
            updateArgs({ checked: event.target.checked });
          }}
        />
        {args.label}
      </label>
    );
  },
};

export default meta;
export const Default: StoryObj<Args> = {};
```

## Mapping to complex values

Args must be serializable to live in the URL. For values that are not (elements, icons, class
instances), list keys as `options` and turn them into values with `mapping`:

```tsx file=src/components/IconButton.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { label: string; icon: React.ReactNode };

const meta: Meta<Args> = {
  title: 'Components/IconButton',
  args: { label: 'Star', icon: 'none' },
  argTypes: {
    icon: {
      options: ['none', 'star', 'heart'],
      mapping: { none: null, star: <span aria-hidden>★</span>, heart: <span aria-hidden>♥</span> },
      control: 'select',
    },
  },
  render: ({ label, icon }) => (
    <button type="button">
      {icon} {label}
    </button>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const WithStar: StoryObj<Args> = { args: { icon: 'star' } };
```

## Args in the URL

Changed args are stored in the `args` query parameter, in the same `key:value;key:value` format as
Storybook, so a link reproduces what you see: `?path=/story/components-button--primary&args=label:Hello;primary:!false`.
Booleans are `!true` / `!false`, `!null` and `!undefined` are those values, colors are
`!hex(f00)`, and nested values use `obj.key:value` and `list[0]:value`. For safety, only simple
values are read back from a URL: letters, digits, spaces, `-` and `_`, numbers, booleans, dates and
colors. Letters can be of any language, with the punctuation of Chinese and Japanese (`label:カートに入れる`;
_after 0.1.0-alpha.9_).

**Differs from Storybook:** Storybook reads back only the letters A to Z.

A value from a URL gets the type in `argTypes`, or the type of the story's own value: `label:2026` is
the text `'2026'` when `label` is a string.

## Callback args

Functions such as `onClick` should be spies: create them with `fn()` from `@soroe/soroe/test`. Their
calls are listed in the [Actions](../essentials/actions.md) panel and can be asserted in a
[play function](./play-function.md). Spies are reset between renders.
