# MDX

MDX ファイルでは Markdown とコンポーネントを組み合わせられます。コンポーネントのページを自分で書くときや、紹介や使い方の
ガイドラインといった単独のページを書くときに使います。Storybook の docs アドオンと同じく、MDX はアドオン
`@soroe/addon-mdx` で使えるようになります。

```sh
bun add -d @soroe/addon-mdx
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

アドオンが無ければ、警告を出して `.mdx` ファイルをカタログから外します。Storybook から写した main.ts に
`@storybook/addon-docs`（とそのオプション）があり、`@soroe/addon-mdx` が入っていれば、代わりに `@soroe/addon-mdx` が使われます。ページのコンパイルには、
Rust で書かれた MDX コンパイラー `satteri` を、`remark-gfm` 以外の [remark / rehype プラグイン](#remark-and-rehype-plugins)を設定した場合は
`@mdx-js/mdx` を使います。どちらを使っても同じページになりますが、satteri の方がずっと高速です（4 コア、Bun 1.5.0 で計測）。

|                                     | `@mdx-js/mdx` 3.1.1            | `satteri` 0.11.7             |
| ----------------------------------- | ------------------------------ | ---------------------------- |
| MDX 200 ページの `build`            | 1.54 秒                        | 0.22 秒                      |
| MDX 2 ページの `build`              | 193 ms                         | 136 ms                       |
| MDX 200 ページの開発サーバーの起動  | 1.61 秒                        | 0.17 秒                      |
| インストール（npm、キャッシュ無し） | 2.9 秒、104 パッケージ、9.9 MB | 1.0 秒、3 パッケージ、5.0 MB |

既定では `src/**/*.mdx` と `docs/**/*.{md,mdx}` が対象です。`soroe.config.ts` の `docs` で変えられます。

## コンポーネントのページ {#a-component-page}

![Button の MDX ページ。バッジ付きの題名、「コードを表示」のリンクが付いた動くストーリー、文章、props の表が並んでいる](../../images/ja/mdx.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/components/Button.mdx
import { Canvas, Controls, Meta, Primary, Stories, Title } from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

Buttons start an action. Keep the label short and start it with a verb.

<Primary />

## Disabled buttons

Explain nearby why a button is disabled.

<Canvas of={ButtonStories.Disabled} />

<Controls />

<Stories />
```

`<Meta of={ButtonStories} />` は、ページをストーリーファイルに紐づけます。ページはコンポーネントのタイトルを使い、Autodocs が
生成したページと置き換わります。以降の [doc blocks](./doc-blocks.md) はそのストーリーを参照します。

## 単独のページ {#a-standalone-page}

ストーリーファイルに紐づける代わりに、ページ自身のタイトルを付けます。

```mdx file=src/Introduction.mdx
import { Meta } from '@soroe/soroe/blocks';

<Meta title="Introduction" />

# Sample UI

Components for Acme's products. Start with the **Components** section in the sidebar.
```

## ほかのページへのリンク {#links-to-other-pages}

カタログのページやストーリーへは、アドレスの `?path=` から後ろを書いてリンクします。

```md
See the [Button page](?path=/docs/components-button--docs) or
[its disabled state](?path=/story/components-button--disabled).
```

`?path=` から書いたリンクはページかストーリーを開くだけで、アドレスのほかの部分は使われません。`&compare=slider` のような指定を付けたアドレスや、
ページでもストーリーでもないアドレスへは、`<a href="./?path=…" target="_top">` と書きます。ブラウザーがそのアドレスを読み込みます。

## 自分のコンポーネントを使う {#using-your-own-components}

MDX では、自分のコンポーネント（React か hono/jsx）をインポートして描画できます。

```mdx file=src/Colors.mdx
import { Meta } from '@soroe/soroe/blocks';

import { Button } from './components/Button';

<Meta title="Guides/Buttons in text" />

You can place a <Button label="real button" /> right in a paragraph.
```

コンポーネントのタグの間に書いた子は、フレームワークの要素ではなく、DOM に描画した Markdown になります。コンポーネントに
渡す内容は props で渡してください。

## 複数の言語のページ {#pages-in-more-than-one-language}

_0.1.0-alpha.5 より後に追加（[新着情報](../whats-new.md)）_

ページはほかの MDX のページを読み込めます。訳のページを `translations` として export すると、グローバルの `locale` に合うものが
表示されます（無ければ [i18n アドオン](../addons/bundled/i18n.md)の既定の言語）。`ja` は `ja-JP` のときにも使われます。

```mdx nocheck
import { Meta } from '@soroe/soroe/blocks';

import Ja from './ja/Introduction.mdx';
import Zh from './zh/Introduction.mdx';

export const translations = { ja: Ja, zh: Zh };

<Meta title="Introduction" />

# Sample UI
```

訳のページに `<Meta>` は要りません。`docs: ['docs/*.mdx']` のように書いて、訳を [`docs` の glob](../configure/index.md) から外して
ください。外さないと、別のページとしてサイドバーに並びます。

## remark と rehype のプラグイン {#remark-and-rehype-plugins}

Storybook の docs アドオンと同じく、アドオンのオプションの `mdxPluginOptions` でプラグインを渡します。
`remark-gfm`（表、打ち消し線、タスクリスト、脚注）だけを使うなら、入れるパッケージも `remark-gfm` だけです（`bun add -d remark-gfm`）。
同じ記法が satteri に組み込まれているので、コンパイラーは satteri のままです。

```ts nocheck
import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  addons: [
    {
      name: '@soroe/addon-mdx',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
});
```

ほかのプラグインや、オプション付きの `remark-gfm` は satteri では実行できません。その場合、MDX は `@mdx-js/mdx` で
コンパイルされるので、`@mdx-js/mdx` も入れてください（`bun add -d @mdx-js/mdx`）。

## 補足 {#notes}

- 開発サーバーで MDX ファイルを保存すると、そのページだけをコンパイルし直して描画します。
- 言語を書いたコードブロック（` ```tsx `）は、`<Source>` と同じく色分けされ、コピーのボタンが付きます。
- MDX のページはどのレンダラーでも使えます。ページ自体は Soroe が描画し、その中のストーリーはプロジェクトのレンダラーが描画します。

<!-- translated from: e64201e69fad -->
