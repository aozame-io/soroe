# リンク

links アドオンを使うと、ストーリーから別のストーリーを開けます。画面の流れをたどるときなどに使います。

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

- `linkTo(title, name?)` はハンドラーを返します。title と name にはハンドラーの引数を受け取る関数も渡せます。
- `hrefTo(title, name)` は、カタログでそのストーリーを開く URL に解決されます。`<a href>` に使います。
- プレーンな HTML では `<a data-sb-kind="Flows/Checkout" data-sb-story="Payment">` が同じ働きのリンクになります
  （`data-soroe-title` と `data-soroe-story` でも動きます）。

<!-- translated from: 8219483c345b -->
