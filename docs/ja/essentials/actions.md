# アクション（Actions）

アクションパネルは `onClick` や `onChange` のように、ストーリーが受け取るコールバックの args の呼び出しを引数付きで
並べます。コンポーネントが操作に応じてイベントを発行しているかを確かめるのに使います。

![ボタンを 2 回クリックしたあとのアクションパネル。onClick の行が 1 つあり、回数が 2 になっている](../../images/ja/actions.webp)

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

## 引数を開く {#opening-the-arguments}

Storybook と同じく、1 件の記録は木の形で出ます。最初は 1 段目が開いていて、呼び出しの引数が 1 行ずつ並びます。
矢印のある行をクリックすると、その中のオブジェクトや配列が開きます。最初に開いておく段数は
`parameters.actions.expandLevel` で決めます（既定は `1`。`0` にすると 1 行だけが出ます）。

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

## `configureActions()` {#configureactions}

`configureActions` は、Storybook と同じく、呼び出しの記録のしかたをカタログ全体について決めます。プレビューファイルで呼びます。

```ts file=.soroe/preview.ts
import { configureActions } from '@soroe/soroe/actions';

configureActions({ limit: 20, clearOnStoryChange: false });

export default {};
```

| オプション           | 意味                                                            |
| -------------------- | --------------------------------------------------------------- |
| `limit`              | パネルに残す件数（既定 50）。超えると古いものから消える         |
| `clearOnStoryChange` | `false` で、ほかのストーリーを開いても記録を残す（既定 `true`） |
| `depth`              | 呼び出しの引数を読み取る深さ（既定 10）                         |

<!-- translated from: af70cb35fe3a -->
