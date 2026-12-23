# Actions

The Actions panel lists calls of the callback args a story receives, such as `onClick` or `onChange`,
with their arguments. Use it to check that a component reports events when you interact with it.

![The Actions panel after two clicks on a button: one onClick row with a count of 2](../images/actions.webp)

## Spy args

Give callback args a spy made with `fn()`:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Click me', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

Click the button and an `onClick` entry appears in the panel. The same spy can be asserted in a play
function (`await expect(args.onClick).toHaveBeenCalled()`).

## Opening the arguments

Each entry is a tree, as in Storybook. Its first level is open: one row for each argument of the
call. Click a row with an arrow to open the object or array inside. `parameters.actions.expandLevel`
sets how many levels are open at first (default `1`; `0` shows the one line only):

```tsx file=src/components/Button.stories.tsx project=expand
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Click me', onClick: fn() },
  parameters: { actions: { expandLevel: 2 } },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## Matching arg names

To log every arg whose name matches a pattern, without listing each one, set
`parameters.actions.argTypesRegex`. Args that have no value get a logging function:

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { actions: { argTypesRegex: '^on[A-Z].*' } },
};

export default preview;
```

Such generated functions are not spies, so prefer explicit `fn()` args when a test should check them.

## Declaring an action in argTypes

`argTypes.<name>.action` logs the arg under the given name:

```tsx file=src/components/ButtonNamed.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Components/ButtonNamed',
  component: Button,
  args: { label: 'Save' },
  argTypes: { onClick: { action: 'saved' } },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## `action()`

A handler that is not an arg can log to the panel too, as with Storybook's `storybook/actions`:

```tsx file=src/components/DropZone.stories.tsx
import type { StoryObj } from '@soroe/soroe';
import { action } from '@soroe/soroe/actions';

export default { title: 'DropZone' };

export const Default: StoryObj = {
  render: () => <div onDragOver={action('dragover')}>Drop here</div>,
};
```

`actions('onOpen', 'onClose')` returns one per name. With the `@soroe/soroe/storybook-compat` plugin,
`storybook/actions` imports resolve here.

## `configureActions()`

`configureActions` sets how calls are logged for the whole catalog, as in Storybook. Call it in the
preview file:

```ts file=.soroe/preview.ts
import { configureActions } from '@soroe/soroe/actions';

configureActions({ limit: 20, clearOnStoryChange: false });

export default {};
```

| Option               | Meaning                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `limit`              | How many entries the panel keeps (default 50). The oldest go first      |
| `clearOnStoryChange` | `false` keeps the entries when another story is opened (default `true`) |
| `depth`              | How deep the arguments of a call are read (default 10)                  |
