# 疑似状態

pseudo-states アドオンは、本来はポインターやキーボードの操作が必要な状態
（`:hover`、`:active`、`:focus`、`:focus-visible`、`:focus-within`、`:visited`、`:link`、`:target`）でコンポーネントを表示します。
状態は、ツールバーで切り替えるか、ストーリーで固定します。

![擬似クラスのメニュー。Hover、Active、Focus visible などが並び、下にすべての状態のボタンの一覧がある](../../../images/ja/pseudo-states.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pseudo-states'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import './button.css';

function Button({ label }: { label: string }) {
  return (
    <button type="button" className="btn">
      {label}
    </button>
  );
}

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

// Every element in the story
export const Hovered: Story = { parameters: { pseudo: { hover: true } } };
// Only matching elements
export const Focused: Story = { parameters: { pseudo: { focusVisible: ['.btn'] } } };
```

```ts file=src/css.d.ts
// Lets TypeScript accept CSS imports
declare module '*.css';
```

```css file=src/components/button.css
.btn:hover {
  background: #dfe3ff;
}

.btn:focus-visible {
  outline: 2px solid #3d4fd6;
}
```

ストーリーのルート以外の要素の中に状態を適用するには、`rootSelector` を使います。

ストーリーで固定した状態は、ドキュメントページでもそのストーリーのキャンバスの中だけに適用されます。

parameters のキーは Storybook の pseudo-states アドオンと同じで、`hover`、`active`、`focus`、
`focusVisible`、`focusWithin`、`visited`、`link`、`target` です。

アドオンは同一オリジンのスタイルシートを読み、これらの疑似クラスを使うルールの隣に、疑似クラスをクラスに置き換えたルールを足します
（`.btn:hover` は `.btn.pseudo-hover, .pseudo-hover-all .btn` にもなります）。`:not(:hover)` のような否定と、
Shadow DOM の中のスタイルは書き換えません。

<!-- translated from: b3551f6cba06 -->
