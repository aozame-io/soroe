# Actions

The Actions panel lists calls of the callback args a story receives, such as `onClick` or `onChange`,
with their arguments. Use it to check that a component reports events when you interact with it.

## Spy args

Give callback args a spy made with `fn()`:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog/test';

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

## Matching arg names

To log every arg whose name matches a pattern, without listing each one, set
`parameters.actions.argTypesRegex`. Args that have no value get a logging function:

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

const preview: Preview = {
  parameters: { actions: { argTypesRegex: '^on[A-Z].*' } },
};

export default preview;
```

Such generated functions are not spies, so prefer explicit `fn()` args when a test should check them.

## Declaring an action in argTypes

`argTypes.<name>.action` logs the arg under the given name:

```tsx file=src/components/ButtonNamed.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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

```ts file=src/components/DropZone.stories.ts
import type { StoryObj } from 'web-catalog';
import { action } from 'web-catalog/actions';

export default { title: 'DropZone' };

export const Default: StoryObj = {
  render: () => {
    const zone = document.createElement('div');
    zone.textContent = 'Drop here';
    zone.addEventListener('dragover', action('dragover'));
    return zone;
  },
};
```

`actions('onOpen', 'onClose')` returns one per name. With the `web-catalog/storybook-compat` plugin,
`storybook/actions` imports resolve here.
