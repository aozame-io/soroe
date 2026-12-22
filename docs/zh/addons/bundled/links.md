# 链接

links 插件让故事可以打开另一个故事，例如用来逐步演示一个流程。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/links'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { linkTo } from '@soroe/soroe/addons/links';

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

- `linkTo(title, name?)` 返回一个处理函数。title 和 name 也可以是接收处理函数参数的函数。
- `hrefTo(title, name)` 解析为故事的目录 URL，用于 `<a href>`。
- 在纯 HTML 中，`<a data-sb-kind="Flows/Checkout" data-sb-story="Payment">` 以同样的方式链接（也可以使用 `data-soroe-title` 和
  `data-soroe-story`）。

<!-- translated from: 8219483c345b -->
