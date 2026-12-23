# マニフェスト

Soroe は Storybook 11 の**マニフェスト**を書き出します。コンポーネントとその props、使い方を記述した短い JSON ファイルで、
AI コーディングエージェントがソースを grep したり実在しない API を想像で書いたりせずに、コンポーネントを見つけて正しい props で
使えるようにするものです。

| URL                          | 内容                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `/manifests/components.json` | ストーリーのあるすべてのコンポーネント: 名前、説明、要約、props とストーリーのコード片へのリンク               |
| `/manifests/docs.json`       | コンポーネントに紐づいていないすべての MDX・Markdown ページ。要約とソースへのリンク付き                        |
| `/manifests/components.html` | 人が読める形にした両方の内容と、読み取り中に見つかった問題（エージェントに何が見えるかを確認するのに使えます） |
| `/services/…`                | マニフェストが `$ref` でリンクする詳細: 各コンポーネントの docgen、ストーリーのコード片、各ページのソース      |

マニフェストは、`soroe build` が `index.json` の隣に書き出し、`soroe dev` が配信します。形式は Storybook 11.0 が書き出すもの（`"v": 1`）と
同じです。

## 含まれるもの {#what-goes-in}

- **コンポーネント**: コンポーネントの id（ストーリーの id の `--` より前）ごとに 1 件。props は
  [ArgTypes ブロック](../writing-docs/autodocs.md#docgen)と同じ docgen から取ります（JSX のコンポーネントは
  `reactDocgenTypescript`、Vue は TypeScript での記述）。説明は meta の上の JSDoc、無ければコンポーネントのものです。
  コンポーネントの `@summary` などの JSDoc タグも残ります。meta の
  [`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents) に書いたコンポーネントの情報も、同じ形で
  そのコンポーネントの項目の中に入ります。
- **ストーリー**: それぞれのストーリーと、args から作ったコード片。ストーリーを実行せずにソースから読みます。

  ```tsx nocheck
  const Primary = () => <Button label="Save" variant="primary" onClick={fn()} />;
  ```

  自分の `render` を持つストーリーのコード片は、その関数になります。Vue のストーリーは、args を属性にした単一ファイル
  コンポーネントになります。静的に読めない args（インポートした値、Vue での `fn()`、別のストーリーの `args` 以外の
  スプレッド）は、ストーリーの `warning` に名前が出ます。

- **インポート**: ストーリーファイルのインポートのうち、コード片が使うもの。
- **ドキュメントページ**: `<Meta of={…} />` のある MDX ページはそのコンポーネントの下に並びます。ほかの MDX と
  Markdown のページは `docs.json` に入ります。

## 除外する {#leaving-things-out}

すべてのストーリーとドキュメントページには、既定で `manifest` タグが付いています。除外するにはこのタグを外します。

```ts file=src/components/Button.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { label: 'Save' } };
// not shown to agents
export const Internal: Story = { args: { label: 'Debug' }, tags: ['!manifest'] };
```

meta に `tags: ['!manifest']` を書くとファイル全体を、`<Meta tags={['!manifest']} />` を書くと MDX ページを除外します。

`components` と `docs` のマニフェストを書き出さないようにするには、次のように設定します（[アドオンが足したマニフェスト](../addons/writing-presets.md#adding-manifests)は残ります）。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { componentsManifest: false },
});
```

## エージェントから使う {#using-them-from-an-agent}

Soroe の[ビルドしたカタログ向けの MCP サーバー](./mcp.md#a-built-catalog)は、これらのファイルを読みます。エージェントのマシンで
`soroe mcp <url>` を動かすか、公開したファイルの隣に関数を置きます。

Storybook の MCP ライブラリ `@storybook/mcp` もこれらのファイルをそのまま読みます。`manifestProvider` を Soroe の
ビルド（または開発サーバー）から読むようにすれば、エージェントが `docs-list`・`docs-show`・`docs-show-story` ツールを使えます。
公開済みのカタログでは、次のように書きます。

```ts nocheck
import { createStorybookMcpHandler } from '@storybook/mcp';

const handler = await createStorybookMcpHandler({
  manifestProvider: async (_request, path) =>
    (await fetch(new URL(path, 'https://ui.example.com/'))).text(),
});

Bun.serve({
  port: 6100,
  fetch: (request) =>
    new URL(request.url).pathname === '/mcp'
      ? handler(request)
      : new Response(null, { status: 404 }),
});
```

コマンドラインでは、[`soroe tools`](./tools.md) が同じファイルから同じドキュメントを出力します。

開発サーバーにも、同じツールを持つ [MCP エンドポイント](./mcp.md)が `/mcp` にあります。

Svelte のコンポーネントとカスタム要素（`renderer: 'lit'`）は、Storybook が書き出すのと同じく、TypeScript のインターフェースと
リストで記述され、ストーリーのコード片は Svelte ファイルや `html` テンプレートになります。プレーンな HTML のカタログでは、
コンポーネントとそのストーリーは並びますが、props とコード片はありません。

**未対応**: ストーリーが `*.stories.svelte` ファイルにあるコンポーネントは、props とコード片が付きません。

**Storybook との違い**: props は Soroe 自身の docgen が読み、react-docgen-typescript の形にします（Storybook 11 は、
TypeScript コンパイラーを動かす react-component-meta や vue-component-meta などを使います）。Lit では、`onSomething` という
arg を、Soroe が描画するときと同じくリスナー（`@something=${…}`）として示します。Storybook ではプロパティになります。
コード片の args は、整形し直さずにストーリーファイルに書かれたまま残します。Storybook の `template`（ライブコードに使う）は
書き出しません。

<!-- translated from: 4758048c1f9a -->
