# HTML & Web Components

Without a UI library, use `renderer: 'vanilla'` (the default when no library is found). A story's
`render` can return:

- an HTML string;
- a DOM node;
- a function `(element) => cleanup` that mounts into the canvas element itself.

`component` can be a function `(args) => string | Node`, or a custom element tag name: then the
element is created for you, string, number and boolean args become attributes, and
`onSomething` callbacks listen to the `something` event.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: 'vanilla' });
```

```ts file=src/components/Alert.stories.ts
import type { Meta, StoryObj } from 'web-catalog';

type Args = { message: string; kind: 'info' | 'error' };

const meta: Meta<Args> = {
  title: 'HTML/Alert',
  args: { message: 'Saved.', kind: 'info' },
  argTypes: { kind: { options: ['info', 'error'] } },
  render: ({ message, kind }) =>
    `<div role="${kind === 'error' ? 'alert' : 'status'}" class="alert alert-${kind}">${message}</div>`,
};

export default meta;
type Story = StoryObj<Args>;

export const Info: Story = {};
export const Failure: Story = { args: { kind: 'error', message: 'Could not save.' } };

export const AsDomNode: Story = {
  render: ({ message }) => {
    const p = document.createElement('p');
    p.textContent = message;
    return p;
  },
};
```

HTML strings are inserted as they are: escape values that come from users before you put them in a
string.
