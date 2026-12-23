# アクション（Actions）

アクションパネルは `onClick` や `onChange` のように、ストーリーが受け取るコールバックの args の呼び出しを引数付きで
並べます。コンポーネントが操作に応じてイベントを発行しているかを確かめるのに使います。

## スパイの args {#spy-args}

コールバックの args には `fn()` で作ったスパイを渡します。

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

ボタンをクリックすると、パネルに `onClick` が出ます。同じスパイを play 関数で検証できます
（`await expect(args.onClick).toHaveBeenCalled()`）。

## 名前のパターンで指定する {#matching-arg-names}

1 つずつ書かずに、名前がパターンに一致するすべての args を記録するには、`parameters.actions.argTypesRegex` を設定します。
パターンに一致し、値の無い args に、記録用の関数が渡されます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { actions: { argTypesRegex: '^on[A-Z].*' } },
};

export default preview;
```

こうして作られた関数はスパイではないので、テストで検証する args には `fn()` を明示してください。

## argTypes で宣言する {#declaring-an-action-in-argtypes}

`argTypes.<name>.action` を書くと、その arg の呼び出しを指定した名前で記録します。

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

## `action()` {#action}

Storybook の `storybook/actions` と同じく、args ではないハンドラーもパネルに記録できます。

```tsx file=src/components/DropZone.stories.tsx
import type { StoryObj } from '@soroe/soroe';
import { action } from '@soroe/soroe/actions';

export default { title: 'DropZone' };

export const Default: StoryObj = {
  render: () => <div onDragOver={action('dragover')}>Drop here</div>,
};
```

`actions('onOpen', 'onClose')` は、名前ごとに 1 つずつハンドラーを返します。`@soroe/soroe/storybook-compat` プラグインがあれば、
`storybook/actions` のインポートも Soroe のものに解決されます。

<!-- translated from: c8b79616ebc4 -->
