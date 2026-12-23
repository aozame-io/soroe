# コントロール（Controls）

コントロールパネルはストーリーの args のフォームを表示します。値を変えると、ストーリーをマウントし直さずにその値で描画し直し、URL にも
残します。ラベルが空のときやとても長いときのような極端な場合を、1 つずつストーリーを書かなくても試せます。

![Button のストーリーのコントロールパネル。ラベルのテキスト入力、variant のラジオボタン、size のセレクトがある](../../images/ja/controls.webp)

<video src="../../images/ja/controls.mp4" controls muted loop playsinline preload="metadata" aria-label="コントロールパネルでラベルを書き換え、variant を選び直す動画。ボタンがすぐに変わる"></video>

## 推定されるコントロール {#inferred-controls}

コントロールは arg の値から決まります。

| 値                      | コントロール                                      |
| ----------------------- | ------------------------------------------------- |
| 真偽値                  | トグル                                            |
| 数値                    | 数値入力                                          |
| 文字列                  | テキスト入力                                      |
| 色に見える文字列        | カラーピッカー                                    |
| `Date`                  | 日付と時刻の選択                                  |
| オブジェクトか配列      | 木の形のエディター（JSON の文字に切り替えられる） |
| 関数（`fn()` のスパイ） | 無し（アクションに記録）                          |
| `options` のある arg    | 4 個まではラジオボタン、それより多ければセレクト  |

Storybook と同じく、Soroe は meta の `component` の props も読みます（docgen）。`args` に値の無い props にも、型から
コントロールが付きます。`'sm' | 'md' | 'lg'` のような文字列リテラルのユニオンはラジオボタン（5 個まで。それより多ければ
セレクト）になります。TypeScript の `enum` と、`boolean | null` のように `null` を含むユニオンも同じです。`boolean` はトグル、`number` と `string` は入力欄、オブジェクトと配列は 木の形のエディターになり、関数には
付きません。何を読むかは [Docgen](../writing-docs/autodocs.md#docgen) を見てください。自分で書いた `argTypes` が常に
優先されます。

オブジェクトと配列は、Storybook と同じく木の形で出ます。値をクリックすると、その場で直せます。入力した文字は JSON として
読み取り（`41`、`true`、`null`、`["a"]`）、JSON でなければ文字列として扱います。オブジェクトや配列の **+** ボタンは項目を足し、
ごみ箱のボタンは項目を消します。鉛筆のボタンを押すと、値の全体を JSON の文字で編集する表示に切り替わります（もう一度押すと戻ります）。

## argTypes でコントロールを選ぶ {#choosing-controls-with-argtypes}

![右側に置いたバナーのコントロールパネル。テキスト、スライダー、チェックボックス、オブジェクト、色見本付きの色、ラジオボタン、スイッチ、日時の入力欄が 3 つのグループに並んでいる](../../images/ja/controls-kinds.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button', primary: false, size: 'medium' },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    backgroundColor: { control: { type: 'color', presetColors: ['#3d4fd6', '#e5484d'] } },
    label: { description: 'Text inside the button', table: { category: 'Content' } },
    disabled: { control: 'boolean', table: { category: 'State' } },
    // Shown only when another arg matches
    primary: { if: { arg: 'disabled', truthy: false } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Playground: StoryObj<typeof meta> = {};
```

コントロールの種類は、`text`、`number`、`range`（`min`、`max`、`step`）、`boolean`、`color`（`presetColors`）、`date`、`object`、
`select`、`multi-select`、`radio`、`inline-radio`、`check`、`inline-check`、`file`（`accept`。選んだファイルは、オブジェクト URL の配列で arg に入ります）です。`labels` は UI での選択肢の名前を変えます。
`control: false` は、その arg のコントロールを隠します。

- **グループ**: `table.category` を書くと、見出しの下に行をまとめます。`table.subcategory` を書くと、その中に 2 段目の見出しが付きます。
- **読み取り専用の行**: `table.readonly` を書くと、コントロールは表示され、値は変えられません。
- **値の無い args**: 真偽値・数値・文字列・オブジェクトの arg に値が無いときは、入力欄の代わりにボタン（「真偽値を設定」
  「数値を設定」「文字列を設定」「オブジェクトを設定」）を表示します。Storybook と同じく、「未設定」と `false` を見分けられます。
  ボタンを押すと `false`、`0`、`''`、`{}`（配列は `[]`）が入ります。値の無い `range` は、つまみが最小値の位置にあり、数字の代わりに `--` を表示します。
- **条件付きの行**: `if: { arg: 'name' }` は、その arg が truthy のときだけコントロールを表示します。`truthy: false`、`exists`、
  `eq`、`neq` で条件を細かくでき、`{ global: 'theme', eq: 'dark' }` で globals も調べられます。
- **マッピング**: `mapping` は選択肢のキーをストーリーに渡す値に変えます
  （[Args](../writing-stories/args.md#mapping-to-complex-values)）。

`argTypes` のすべてのフィールドは [ArgTypes のリファレンス](../api/arg-types.md)にあります。

## パネルを設定する {#configuring-the-panel}

`parameters.controls` で、ストーリー・コンポーネント・カタログ全体のパネルの見え方を変えます。

```tsx file=src/components/ConfiguredControls.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Controls/Configured',
  component: Button,
  args: { label: 'Save', primary: true, backgroundColor: '#3d4fd6' },
  parameters: {
    controls: {
      // Show the Description and Default columns too
      expanded: true,
      // 'alpha' or 'requiredFirst'
      sort: 'alpha',
      // Names, or a regular expression
      exclude: /^on[A-Z]/,
      // Arg names that get a color or date control when nothing else is set
      matchers: { color: /(background|color)$/i, date: /Date$/ },
      // Swatches for every color control
      presetColors: ['#3d4fd6', '#e5484d', { color: '#16161d', title: 'Ink' }],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

| キー                | 効果                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------ |
| `expanded`          | `true` で、各 arg の説明と既定値を表示する                                           |
| `sort`              | `'none'`（既定。`argTypes` と `args` の順）、`'alpha'`、`'requiredFirst'`            |
| `include`           | 行を出す args だけを、名前の配列か正規表現で指定する                                 |
| `exclude`           | 行を出さない args を、名前の配列か正規表現で指定する                                 |
| `matchers`          | arg の名前と照合する正規表現 `{ color, date }`                                       |
| `presetColors`      | 自分の色見本を持たないカラーコントロールで使う色見本                                 |
| `disableSaveFromUI` | `true` で、[変更をファイルに保存する](#saving-changes-to-the-story-file)ボタンを隠す |
| `disable`           | `true` で、ストーリーのパネルを無効にする                                            |

コントロールを 1 つだけ隠すには、`argTypes.<name>.control: false` か `table: { disable: true }` を使います。

## 変更をストーリーファイルに保存する {#saving-changes-to-the-story-file}

![コントロールパネルで値を変えると、下のバーに「ストーリーを更新」「新しいストーリーを作成」「リセット」が出る](../../images/ja/save-story.webp)

`soroe dev` では、値がストーリーの args と違う状態になると、パネルの下にバーが出ます。

- **ストーリーを更新**は変更した値を、ファイルにあるそのストーリーの `args` に書きます。
- **新しいストーリーを作成**を押すとエクスポート名を尋ねられ、表示中の値を持つストーリーのコピーを同じファイルの最後に足します。
  足した後、カタログがそのストーリーを開きます。
- **リセット**はファイルにある値に戻します。

書き換えるのは args だけです。ストーリーのコメント、JSX、`fn()` のスパイはそのまま残ります。プロジェクトに
[Prettier](https://prettier.io) とその設定があれば、それでファイルを整形します。

保存できないストーリーもあり、その理由はメッセージに出ます。たとえば、`args` はストーリーの中に直接書いたオブジェクトで
なければなりません（`args: Primary.args` は不可）。新しいストーリーは、ストーリーの
オブジェクトからだけ作れます（CSF 2 の関数からは作れません）。関数と要素はコントロールに入力できないので、書き込まれることはありません。

バーを隠すには、ストーリーかコンポーネント（カタログ全体で隠すならプレビューファイル）で
`parameters.controls.disableSaveFromUI` を `true` にします。ビルドしたカタログにはバーは出ません。

<!-- translated from: 87aab25d927b -->
