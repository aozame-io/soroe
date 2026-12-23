# Doc blocks

Doc blocks はドキュメントページを組み立てるコンポーネントです。Autodocs のページもこれで組み立てています。MDX のページでは
`@soroe/soroe/blocks` からインポートして使います。`of` を受け取るブロックには、ストーリーのモジュール（`of={ButtonStories}`）か
1 つのストーリー（`of={ButtonStories.Primary}`）を渡せます。`of` が無ければ、`<Meta of={…} />` で紐づけたストーリーを
使います。MDX のページには [MDX アドオン](./mdx.md)が必要です。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

| ブロック        | 描画するもの                                                                                                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Meta>`        | 何も描画しない。`of` はページをストーリーファイルに紐づけ、`title` は単独のページに名前を付ける                                                                                                                                                                                               |
| `<Title>`       | コンポーネントの名前、または子                                                                                                                                                                                                                                                                |
| `<Subtitle>`    | 子。無ければ `parameters.componentSubtitle` か `docs.subtitle`                                                                                                                                                                                                                                |
| `<Description>` | `docs.description.component`、または meta かコンポーネントの JSDoc コメント。`of` でストーリーを渡せばその説明                                                                                                                                                                                |
| `<Primary>`     | 紐づけたファイルの最初のストーリー。「コードを表示」付き                                                                                                                                                                                                                                      |
| `<Canvas>`      | 「コードを表示」付きの 1 つのストーリー。`sourceState` は `"shown"` で開き、`"none"` で消す。`additionalActions` はボタンを足し、`story` は `<Story>` の props を受け取る。`withToolbar` は、拡大・縮小のボタン、ストーリーを最初から描き直すボタン、ストーリーを新しいタブで開くリンクを足す |
| `<Story>`       | 描画だけの 1 つのストーリー。`inline={false}` で iframe を使い、`height` で高さを決める（既定は `docs.story`）                                                                                                                                                                                |
| `<Stories>`     | 最初を除くすべてのストーリー。見出し付き。`includePrimary` で最初も含め、`title` で見出しを変える                                                                                                                                                                                             |
| `<ArgTypes>`    | 読み取り専用の args の表。`include`、`exclude`、`sort` の既定は `parameters.docs.argTypes`                                                                                                                                                                                                    |
| `<Controls>`    | コントロール付きの args の表。値を変えると、ページの中のどこにあってもそのストーリーを描画し直す。`include`、`exclude`、`sort` の既定は `parameters.docs.controls`                                                                                                                            |
| `<Source>`      | ストーリーのコード（`<Canvas>` の下に出るものと同じ）か、渡した `code` を、色分けして表示する。コピーのボタンが付く。`language`・`type`・`format`・`transform`・`dark` は `parameters.docs.source` より優先される                                                                             |
| `<Heading>`     | 文字列から作った id を持つ `<h2>`（`disableAnchor` で id を省く）。`<Subheading>` は `<h3>`                                                                                                                                                                                                   |
| `<Anchor>`      | 子を、ストーリーへのリンク（`#anchor--<story id>`）のスクロール先になる要素で囲む                                                                                                                                                                                                             |
| `<Markdown>`    | Markdown の文字列（GitHub の書き方）。文字列としてインポートした README など                                                                                                                                                                                                                  |
| `<Unstyled>`    | ドキュメントページの書式を適用しない子。`<Wrapper>` は子をサンセリフ体にする                                                                                                                                                                                                                  |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };
export const Small: Story = { args: { size: 'small' } };
```

```mdx file=src/components/Button.mdx
import {
  Canvas,
  Controls,
  Description,
  Meta,
  Source,
  Story,
  Subtitle,
  Title,
} from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

<Subtitle>Start an action</Subtitle>

<Description of={ButtonStories.Primary} />

<Canvas of={ButtonStories.Primary} />

A small button, without its code:

<Story of={ButtonStories.Small} />

<Controls of={ButtonStories.Primary} />

Styles live in a separate file:

<Source language="css" code=".button { border-radius: 6px; }" />
```

Markdown で書いた見出しにも id が付きます（Storybook で `rehype-slug` が付けるものと同じ）。小文字にし、記号を取り除き、空白を
`-` に変え、同じ見出しがページに複数あれば `-1`、`-2`… を付けます。

## スタイルガイド {#style-guides}

![ドキュメントブロックで作った Foundations のページ。色のパレットが、色ごとの名前と値付きで並んでいる](../../images/ja/doc-blocks.webp)

`<ColorPalette>`、`<IconGallery>`、`<Typeset>` はデザイントークンを示します。ストーリーは要らないので、`<Meta title="…" />`
だけのページで使えます。

| ブロック         | 描画するもの                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `<ColorPalette>` | `<ColorItem>` の行が並ぶ表                                                                                                             |
| `<ColorItem>`    | `title`、`subtitle` と、`colors`（色のリスト、またはラベル → 色のオブジェクト）の色見本                                                |
| `<IconGallery>`  | `<IconItem>` のグリッド。それぞれが子（アイコン）と `name` を表示する                                                                  |
| `<Typeset>`      | `sampleText`（無ければ既定の文）を、`fontSizes`（数値はピクセル）のそれぞれの大きさで表示する。`fontFamily`、`fontWeight` も指定できる |

```mdx file=src/StyleGuide.mdx
import {
  ColorItem,
  ColorPalette,
  IconGallery,
  IconItem,
  Markdown,
  Meta,
  Typeset,
} from '@soroe/soroe/blocks';

<Meta title="Design/Style guide" />

# Style guide

## Colors

<ColorPalette>
  <ColorItem title="Brand" subtitle="Buttons and links" colors={['#1ea7fd', '#0b6aa2']} />
  <ColorItem title="Gray" subtitle="Text" colors={{ text: '#333', muted: '#666' }} />
</ColorPalette>

## Type

<Typeset fontSizes={[12, 16, 24]} fontWeight={400} fontFamily="system-ui, sans-serif" />

## Icons

<IconGallery>
  <IconItem name="dot">
    <svg viewBox="0 0 10 10" aria-hidden="true">
      <circle cx="5" cy="5" r="4" />
    </svg>
  </IconItem>
</IconGallery>

<Markdown>
{`
  ## Changelog

- Added the brand colors
  `}
  </Markdown>
```

## 目次 {#table-of-contents}

`parameters.docs.toc` は、ドキュメントページの横に目次を置きます（生成したページでも MDX のページでも使えます）。`true` か、次の
オブジェクトを設定します。

| キー               | 働き                                                             |
| ------------------ | ---------------------------------------------------------------- |
| `headingSelector`  | 並べる見出し（既定 `h3`: 生成したページではストーリーの名前）    |
| `ignoreSelector`   | 除く見出し（既定 `.docs-story *, .skip-toc`）                    |
| `contentsSelector` | 見出しを探す場所（既定はページ全体）                             |
| `title`            | 一覧の上のタイトル（無ければ、スクリーンリーダー向けにだけ付く） |
| `disable`          | 目次には何も並べず、空の列だけを残してレイアウトを保つ           |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    docs: { toc: { headingSelector: 'h2, h3', title: 'On this page' } },
  },
};
export default preview;
```

ストーリーの中の見出しは載りません。幅 768px 未満の画面ではこの列を隠します。

## React で独自のブロックを書く {#your-own-blocks-in-react}

ドキュメントページは React 無しで作られているので、どのフレームワークでも動きます。React が入っていて、
[Storybook 互換プラグイン](../migration.md#6-run-both-side-by-side)を読み込んでいるプロジェクトでは、Storybook と同じように
独自のブロックを React で書けます。`.tsx` ファイルで `@storybook/addon-docs/blocks` からブロックをインポートし、`useOf` で
ページの情報を読みます。

```tsx nocheck
import { Canvas, Description, useOf } from '@storybook/addon-docs/blocks';

export const Overview = () => {
  const { csfFile, preparedMeta } = useOf('meta', ['meta']);
  const first = Object.values(csfFile.stories).find((s) => s.tags.includes('overview'));
  return (
    <>
      <Description />
      {first && <Canvas of={first.moduleExport} sourceState="none" />}
      <p>{preparedMeta.parameters.fileName}</p>
    </>
  );
};
```

こうすると、ページの React コンポーネント（MDX の中や `parameters.docs.page`）は React で描画され、次の parameters が
Storybook と同じように働きます。

| parameter         | 働き                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `docs.page`       | 生成したコンポーネントのページを置き換える。普通は MDX のテンプレート（`<Meta isTemplate />`）を使う |
| `docs.container`  | ページを囲む React コンポーネント。`context`（`channel`、`projectAnnotations`）を受け取る            |
| `docs.components` | MDX の要素（`h1`、`code`、`a` など）のコンポーネント                                                 |

`useOf` は `'meta'`、`'story'`、`'component'`、ストーリーファイル、その中のストーリーに対して、
`{ type: 'meta', csfFile, preparedMeta }`、`{ type: 'story', story }`、`{ type: 'component', component }` のどれかを返します。
`HeaderMdx`、`HeadersMdx`、`AnchorMdx`、`CodeOrSourceMdx`、`DocsContainer` も同じ場所からインポートできます。

## まだ対応していないこと {#not-yet-supported}

`TableOfContents` コンポーネント自体はありません（`parameters.docs.toc` を使ってください）。`unsafeTocbotOptions` は無視します。互換プラグインが無くても、`useOf` は MDX のページで
動きますが、React コンポーネントはプロジェクトのレンダラーがマウントします。

<!-- translated from: ac726bf38e6a -->
