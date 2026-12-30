# React

React 18 と 19 に対応しています。プロジェクトに `react` と `react-dom` を入れてください。Soroe はプロジェクトに入っているものを使います。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'react' });
```

```tsx file=src/components/Button.tsx
type ButtonProps = { label: string; primary?: boolean; onClick?: () => void };

export function Button({ label, primary = false, onClick }: ButtonProps) {
  return (
    <button type="button" style={{ fontWeight: primary ? 700 : 400 }} onClick={onClick}>
      {label}
    </button>
  );
}
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Save', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const InAToolbar: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...args} />
      <Button label="Cancel" />
    </div>
  ),
};
```

- Storybook の React ビルダーと同じく、JSX には React の自動ランタイムを使います。tsconfig が `"jsx": "react"` でも、
  `import React` は要りません。tsconfig の `jsxImportSource` と `/** @jsxImportSource ... */` のプラグマには従います。
- `render` 関数とデコレーターでフックを使えます。
- コンポーネントのファイルを保存すると、React Fast Refresh により、状態を保ったままストーリーが更新されます。
- 非同期のサーバーコンポーネントはストーリーの `component` にすれば描画できます（[Next.js](./nextjs.md)）。
- [ドキュメントページ](../../writing-docs/mdx.md)の MDX では React コンポーネントを直接使えます。

## Strict モード {#strict-mode}

すべてのストーリーを React の `<StrictMode>` の中で描画するには、Storybook の `framework` にあるのと同じオプションを
設定します。

```ts file=soroe.config.ts project=strict
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'react', options: { strictMode: true } },
});
```

`main.ts` から写した `framework: { name: '@storybook/react-vite', options }` も使えます。Next.js のプリセットには
`nextjs({ strictMode: true })` があります。React の追加の検査が動くのは開発時だけなので、`soroe dev`、`bun test`、Vitest では
動き、ビルドしたカタログでは動きません。

## ポータブルストーリー {#portable-stories}

カタログの外の単体テスト向けに、`@soroe/soroe/react` が [`composeStories`](../../api/portable-stories.md) に必要な React の
`defaultRender` をエクスポートしています。

<!-- translated from: 579ffa25b1c1 -->
