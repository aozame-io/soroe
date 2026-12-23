# Astro

`.astro` のコンポーネントはブラウザーでは動かないので、Soroe が Astro の Container API を使ってサーバーで描画し、その HTML を
キャンバスに置きます。アイランドとして使うフレームワークのコンポーネント（React、Preact、Vue）には、対応するレンダラーで
普通のストーリーを書きます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

export default defineConfig({ ...astro({ islands: 'react', root: import.meta.dir }) });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/astro/plugin"]
```

プロジェクトに `astro` と `@astrojs/compiler` を入れてください（Astro 7 にはこのコンパイラーが付いてきません。無いときは `soroe init` が `devDependencies` に足します）。TypeScript 向けに `.astro` のインポートを宣言します。

```ts file=src/env.d.ts
declare module '*.astro' {
  const component: { readonly name: string };
  export default component;
}
```

```astro file=src/components/Callout.astro
---
type Props = { title: string; tone?: 'info' | 'warning' };
const { title, tone = 'info' } = Astro.props;
---
<aside class={`callout ${tone}`} role="note">
  <p><strong>{title}</strong></p>
  <slot>Nothing to say.</slot>
</aside>
```

args は props になります。`slots` という arg はスロット名と HTML の対応です。

```ts file=src/components/Callout.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Callout from './Callout.astro';

const meta = {
  component: Callout,
  args: { title: 'Heads up', tone: 'info', slots: { default: '<p>Maintenance on Friday.</p>' } },
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'warning'] } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Maintenance on Friday.'));
  },
};

export const Warning: Story = { args: { tone: 'warning', title: 'Careful' } };
```

コントロールを変えるとサーバーで描画し直し、`.astro` ファイルを保存するとストーリーが更新されます。静的ビルドは各ストーリーの
最初の args での描画結果を `astro/` に書き出します。`import.meta.env.PUBLIC_*` の値は `.env` から読みます。

## 制限 {#limitations}

- `.astro` ファイルの中のスクリプトと、アイランドのハイドレーション（`client:*`）は動きません。アイランドには、サーバーが出した
  HTML だけが表示されます。動作をテストするには、アイランドのコンポーネント自体のストーリーを書いてください。
- `astro:content` などの仮想モジュールは使えません。`astro:assets` は使え、`<Image>` は普通の `<img>` として描画されます。
- フロントマターでの画像のインポートには対応していません。`public/` のファイルを使ってください。
- 静的ビルドにはサーバーが無いので、コントロールで `.astro` のストーリーを描画し直すことはできません。

<!-- translated from: a1ff074dc402 -->
