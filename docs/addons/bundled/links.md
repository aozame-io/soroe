# Links

The links addon lets a story open another story, for example to walk through a flow.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ addons: ['web-catalog/addons/links'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { linkTo } from 'web-catalog/addons/links';

import { Button } from './Button';

const meta = {
  title: 'Flows/Checkout',
  component: Button,
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cart: Story = {
  args: { label: 'Go to payment', onClick: linkTo('Flows/Checkout', 'Payment') },
};
export const Payment: Story = {
  args: { label: 'Back to cart', onClick: linkTo('Flows/Checkout', 'Cart') },
};
```

- `linkTo(title, name?)` returns a handler. Title and name can also be functions of the handler's
  arguments.
- `hrefTo(title, name)` resolves to the catalog URL of a story, for `<a href>`.
- In plain HTML, `<a data-sb-kind="Flows/Checkout" data-sb-story="Payment">` links the same way
  (`data-wc-title` and `data-wc-story` work too).
