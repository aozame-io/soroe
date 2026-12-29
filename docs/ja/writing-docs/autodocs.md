# Autodocs

コンポーネントのストーリーに `autodocs` タグを付けると、Soroe がドキュメントページを生成します。ページはサイドバーの
コンポーネントのすぐ下に「Docs」という名前で出ます。

![生成されたドキュメントページ。コンポーネントの名前、最初のストーリー、args の表がある](../../images/ja/autodocs.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

/**
 * Buttons start an action. Use **one** primary button per view.
 *
 * - Secondary buttons for neutral actions
 * - Disabled buttons only when the reason is visible nearby
 */
const meta = {
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button' },
  argTypes: {
    size: { description: 'How much room the button takes', options: ['small', 'medium', 'large'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {
  parameters: { docs: { description: { story: 'For everything that is not the main action.' } } },
};
```

すべてのコンポーネントにページを作るには、プレビューファイルにタグを書き（`tags: ['autodocs']`）、除きたいファイルに
`tags: ['!autodocs']` を書きます。

## ページの内容 {#what-the-page-contains}

上から順に、次のものが並びます。

1. コンポーネントのタイトル
2. 説明: meta の上の JSDoc コメントか、`parameters.docs.description.component`
3. 描画した最初のストーリー。「コードを表示」の切り替え付き
4. そのストーリーの args の表。コントロール付きで、値を変えるとストーリーを描画し直す
5. 残りのすべてのストーリー。それぞれに、名前、JSDoc コメント（または `parameters.docs.description.story`）、描画した
   ストーリー、ソースが付く

コメントは Markdown で書きます。ソースファイルを実行せずに読み取ります。

## 表示されるストーリー {#which-stories-are-shown}

次のストーリーはページに出ません。

- テスト（`.test()` で書いたもの）
- play 関数で `mount` を使うもの（描画に play 関数が必要なため）
- `parameters.docs.disable: true` のもの
- `soroe.config.ts` で `hideFromAutodocs` を設定したタグが付いたもの

ファイルの一部のストーリーに直接 `autodocs` タグが付いていれば、それだけを表示します。

ドキュメントページはストーリーを 1 つずつ順に描画するので、モジュールのモックとリクエストのハンドラーは、それぞれの
ストーリーに順に適用されます。

## args の表 {#args-table}

表には各 arg の説明・型・既定値が、`table.category` ごとに分かれて並びます。これらの情報は、コンポーネントの props
（[docgen](#docgen)）、`argTypes`、args 自体から取ります。推定された情報で足りなければ、`argTypes.<name>.description` と
`table: { type: { summary }, defaultValue: { summary } }` で補ってください。行を隠すには `table: { disable: true }` を使います。

コントロールは[コントロールパネル](../essentials/controls.md)と同じものです。値を変えると、ストーリーと「コードを表示」のコードが
変わり、ページの中でそのストーリーを表示しているほかの場所も変わります。行のボタンはその arg だけを、表の見出しのボタンはすべての
arg を元に戻します。変更はこのページの中だけに反映され、URL には入りません。専用の iframe に表示するストーリー
（`docs.story.inline: false`）には反映されません。

_ドキュメントページのコントロールは 0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

`parameters.docs.controls` の `include`、`exclude`（名前か正規表現）、`sort`（`'alpha'`、`'requiredFirst'`）で、表の内容を
調整できます。meta に `subcomponents` があると、コンポーネントごとにタブが付きます
（[サブコンポーネント](../writing-stories/stories-for-multiple-components.md#subcomponents)）。

## Docgen {#docgen}

Storybook と同じく、meta の `component`（と `subcomponents`）の props が argTypes になります。読み取るのは、型、必須かどうか、JSDoc の説明
（TypeScript と同じく、最初の `@tag` より前の文）、既定値（分割代入から。無ければ `@default` タグ）です。これらが
args の表とコントロールパネルに入り（JSDoc に `@ignore` と書いた props は入りません）、meta に説明が無ければ、コンポーネント自体の JSDoc がページの説明になります。ストーリー・
meta・プレビューに書いた `argTypes` が優先されます。

meta に `component` が無いときは、Storybook と同じ規則で選びます。候補は、ストーリーファイルがインポートしている JSX コンポーネントの
うち、タイトルに名前が含まれるもの（`title: 'Button'` と `<Button>`、`title: 'Radio'` なら `<Radio.Group>` も）です。複数あれば、
一番外側のものを選びます。docgen は、パッケージがエクスポートするコンポーネント（`node_modules` のデザインシステム）にも対応し、
パッケージの型宣言（`.d.ts`）から読みます。普通の関数、`FC` / `forwardRef` / `memo` の型、ポリモーフィックな型やファクトリーの
コンポーネントの型、`Radio.Group` のような静的プロパティに対応しています。Storybook と同じく、30 個を超える props を持つ
パッケージの型からまとめて入ってくる props（DOM の属性、スタイルの props）は、その型がコンポーネント自身の props の型で
ない限り省き、`ref` は載せません。開発サーバーは、パッケージのコンポーネントの型宣言をストーリーが最初に必要とした
ときに読み、残りは空き時間に読むので、起動が遅くなることはありません。

| レンダラー              | 読み取る場所                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React、Preact、hono/jsx | ビルド時のコンポーネントのソース: 関数、アロー関数、`FC<P>`、`memo`、`forwardRef` のコンポーネント。`type` / `interface` の props（`&`、`Omit`、`Pick`、`Partial`、インポートした型も）。分割代入の既定値                                                                                                                     |
| Vue                     | `<script setup>`: `defineProps<T>()`、`withDefaults`、分割代入の既定値、`defineEmits`（「events」の分類）、`defineModel`（prop と、その `update:` イベント）、`defineSlots<T>()` とテンプレートの `<slot>` タグのスロット（「slots」）、`defineExpose` で公開したもの（「exposed」）。それ以外は、実行時の `props` オプション |
| Svelte                  | `$props()`: TypeScript の型か JSDoc の `@type` / `@typedef`、既定値、`$bindable`。runes 無しなら、`export let` の props、発行・転送されるイベント、スロット。説明は `<!-- @component -->` のコメント                                                                                                                          |
| Lit、カスタム要素       | タグの元になるクラス: `@property()` か `static properties`、フィールド、メソッド、発行するイベント、基底クラスと mixin、クラスの JSDoc（`@slot`、`@csspart`、`@cssprop`、`@cssstate`、`@fires`、`@attr`）                                                                                                                     |
| HTML                    | Storybook と同じく、無し                                                                                                                                                                                                                                                                                                      |

`renderer: 'lit'` では、タグ名（meta の `component` と `subcomponents`）で要素を探します。まずプロジェクトの
[Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) を調べます。フレームワークのオプション
`customElementsManifest` に書いたファイルを使い、無ければ `package.json` の `customElements` に書いたファイルを使います。次に
ストーリーファイルがインポートするソースを、最後にプレビューファイルがインポートするソースを調べます。表の行は Storybook と同じく、属性、
プロパティ、イベント、メソッド、スロット、CSS カスタムプロパティ、part、state に分かれます。それぞれの arg は、要素の対応する
部分を設定します（[Lit](../get-started/frameworks/lit.md#args)）。

```ts file=soroe.config.ts project=manifest
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'lit', options: { customElementsManifest: './dist/custom-elements.json' } },
});
```

プレビューファイルが `setCustomElementsManifest()` で渡したマニフェストは、これらのどれよりも先に調べます。Storybook 11 は
この呼び出しを非推奨にして、上のオプションに置き換えました。Soroe も同じ扱いです。この関数を呼んでいるプレビューファイルが
そのまま動くように、`@soroe/soroe` からエクスポートしています。

型は、TypeScript の型検査を使わずにソースの文字列から読みます。そのため、ジェネリクスと条件型は展開せずに名前で
表示し（Storybook が `Partial<Record<…>>` と表示する所では `ClassNames<ButtonFactory>`）、プロジェクトのコンポーネントがパッケージ
から受け継ぐ props（例: `React.ButtonHTMLAttributes`）は省きます。開発サーバーは起動時に docgen を読むので、変更した props の
型を表に出すには再起動してください。docgen を無効にするには、Storybook の `main.ts` と同じく、`soroe.config.ts` に
`typescript: { reactDocgen: false }` を書きます。

## ページを変える {#customizing-the-page}

| parameter                    | 効果                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `docs.description.component` | コンポーネントの説明を置き換える                                                                        |
| `docs.description.story`     | ストーリーの説明を置き換える                                                                            |
| `docs.source`                | ソースの表示方法（[コードパネル](./code-panel.md)）                                                     |
| `docs.canvas.sourceState`    | `'shown'` で「コードを表示」を開き、`'none'` で消す（`'hidden'` は閉じた状態）                          |
| `docs.story.inline`          | `false` で、ストーリーを専用の iframe に描画する（既定 `true`）                                         |
| `docs.story.height`          | ストーリーの最小の高さ、または iframe の高さ（既定 `100px`）                                            |
| `docs.theme`                 | ページのテーマ。例: `@soroe/soroe/theming` の `themes.dark`。無ければカタログの画面と同じライトかダーク |
| `docs.disable`               | ページからストーリーを外す                                                                              |
| `docs.controls`              | args の表の `include`、`exclude`、`sort`                                                                |
| `docs.argTypes`              | MDX の `<ArgTypes>` ブロックに対する同じ設定                                                            |
| `docs.extractArgTypes`       | docgen の代わりにコンポーネントの argTypes を返す関数                                                   |
| `docs.toc`                   | ページの横に置く目次（[Doc blocks](./doc-blocks.md)）                                                   |
| `docs.translate`             | 題・名前・説明を、読む人の言語にする（[下の節](#in-more-than-one-language)）                            |

自分でページを書くには、同じストーリーに `<Meta of={…} />` を向けた MDX ファイルを作ります（[MDX](./mdx.md)）。生成された
ページと置き換わります。

独自のページテンプレート（`parameters.docs.page`）は、React のブロックで使えます。
[Doc blocks](./doc-blocks.md#your-own-blocks-in-react) を見てください。

ページ全体を使うストーリーは iframe に表示します。`position: fixed` のオーバーレイ、メディアクエリ、ドキュメントページのほかの部分に
影響するスタイルを使っている場合などです。

```tsx file=src/components/Button.stories.tsx project=iframe
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { docs: { story: { inline: false, height: '300px' } } },
} satisfies Meta<typeof Button>;
export default meta;

export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

<!-- translated from: 9a09269ddc0c -->

## 複数の言語で書く {#in-more-than-one-language}

_0.1.0-alpha.5 より後に追加（[新着情報](../whats-new.md)）。Storybook には無い機能です。_

`parameters.docs.translate` を使うと、ドキュメントページの言葉を、ツールバーで選んだ言語のものに置き換えられます。言語を変えると
ページは描き直されます。`undefined` を返した文字は元のまま表示します。

```ts file=.soroe/preview.ts project=translate
import type { Preview } from '@soroe/soroe';

const JAPANESE: Record<string, string> = {
  'component components-button': 'A button, in Japanese',
  'story components-button--disabled': 'Its disabled state, in Japanese',
};

export default {
  parameters: {
    docs: {
      translate: (
        { kind, id }: { kind: string; id: string },
        { globals }: { globals: Record<string, unknown> },
      ) => (globals['locale'] === 'ja' ? JAPANESE[`${kind} ${id}`] : undefined),
    },
  },
} satisfies Preview;
```

最初の引数は次の値を持ちます。

| キー   | 値                                                                                                                                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind` | `'title'`（題の一部分）、`'name'`（ストーリーの名前）、`'subtitle'`、`'component'`・`'story'`・`'arg'`（それぞれの説明）、`'option'`（`control.labels` のラベル）、`'category'`（`table.category` か `table.subcategory`）、`'toc'`（目次の題） |
| `id`   | コンポーネントの id、ストーリーの id。引数なら `components-button--size`、選択肢なら `components-button--size--small`、分類なら `components-button--size--category`（または `--subcategory`）、`'toc'` ならドキュメントページの id              |
| `text` | 訳が無いときに表示する文字。コメントから取った説明は HTML なので、`id` で訳を探してください                                                                                                                                                     |

説明は Markdown で返します。`**太字**`、`` `コード` ``、リンク、箇条書きが使えます。引数の表では箇条書きは使えません。
コントロールパネルにも、訳した引数の説明・ラベル・分類が出ます。

サイドバーは[独自のラベル](../configure/sidebar-and-urls.md#custom-labels)、MDX のページは
[複数の言語のページ](./mdx.md#pages-in-more-than-one-language)を見てください。

<!-- translated from: 098d9704ee00 -->
