# Astro

`.astro` のコンポーネントはブラウザーでは動かないので、Soroe が Astro の Container API を使ってサーバーで描画し、その HTML を
キャンバスに置きます。アイランドとして使うフレームワークのコンポーネント（React、Preact、Vue）には、対応するレンダラーで
普通のストーリーを書きます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

export default defineConfig({ ...astro({ islands: 'react', root: import.meta.dirname }) });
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

コントロールを変えるとサーバーで描画し直します。`.astro` ファイル（そのファイルが使う `.astro` も含みます）を保存すると、
ストーリーが更新されます。フロントマターがインポートするほかのモジュールを保存したときは、ページを再読み込みしてください。
静的ビルドは各ストーリーの最初の args での描画結果を `astro/` に書き出します。`import.meta.env.PUBLIC_*` の値は `.env` から読みます。

## サイトから読み込むもの {#what-is-read-from-the-site}

- **スタイル。** `<style lang="scss">`（Sass、Less、Stylus）、`define:vars`、`is:global` は Astro と同じように使えます。
  フロントマターでインポートしたスタイルシート（`import '../styles/global.css'`）は、ストーリーと一緒に読み込まれます。
- **`astro.config` の `vite`。** そこに書いたプラグイン（Tailwind の `@tailwindcss/vite`）、`define`、`resolve.alias`、`css` の
  オプションはカタログにも適用されます。設定のほかの部分（インテグレーション、`i18n`、アダプター）は読みません。
- **`.astro` ファイルの中のアイランド。** React、Preact、Vue、Svelte のコンポーネントはプロジェクトに入っている
  インテグレーション（`@astrojs/react`、`@astrojs/vue`、`@astrojs/svelte`）が描画します。
- **Astro のモジュール。** `astro:assets`（`<Image>` は普通の `<img>` として描画されます）、`astro:components`、
  `astro:transitions`、`astro:prefetch`、`astro:middleware` が使えます。

## 制限 {#limitations}

- `.astro` ファイルの中のスクリプトと、アイランドのハイドレーション（`client:*`）は動きません。アイランドには、サーバーが出した
  HTML だけが表示されます。動作をテストするには、アイランドのコンポーネント自体のストーリーを書いてください。
- `astro:content` や `astro:i18n` のように、サイト全体が要るモジュールは使えません。ストーリーはそのモジュールの名前を示す
  メッセージを出して失敗します。モジュールから得る値を props として渡すか、それを読むモジュールを
  [モックして](../../writing-stories/mocking-data-and-modules/mocking-modules.md)ください。
- フロントマターでの画像のインポートには対応していません。`public/` のファイルを使ってください。
- 静的ビルドにはサーバーが無いので、コントロールで `.astro` のストーリーを描画し直すことはできません。

<!-- translated from: 51d251d38590 -->
