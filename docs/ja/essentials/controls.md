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
| 関数（`fn()` のスパイ） | アクションに記録。JavaScript を書く欄も開ける     |
| `options` のある arg    | 4 個まではラジオボタン、それより多ければセレクト  |

Storybook と同じく、Soroe は meta の `component` の props も読みます（docgen）。`args` に値の無い props にも、型から
コントロールが付きます。`'sm' | 'md' | 'lg'` のような文字列リテラルのユニオンはラジオボタン（5 個まで。それより多ければ
セレクト）になります。TypeScript の `enum` と、`boolean | null` のように `null` を含むユニオンも同じです。
`(typeof SIZES)[number]` や `keyof typeof tones` のように `as const` の配列やオブジェクトから作るユニオンも、その定数が別のファイルにある場合を含めて同じです。
`boolean` はトグル、`number` と `string` は入力欄、オブジェクトと配列は 木の形のエディター、関数は
JavaScript を書く欄になります。何を読むかは [Docgen](../writing-docs/autodocs.md#docgen) を見てください。自分で書いた `argTypes` が常に
優先されます。

オブジェクトと配列は、Storybook と同じく木の形で出ます。値をクリックすると、その場で直せます。入力した文字は JSON として
読み取り（`41`、`true`、`null`、`["a"]`）、JSON でなければ文字列として扱います。オブジェクトや配列の **+** ボタンは項目を足し、
ごみ箱のボタンは項目を消します。鉛筆のボタンを押すと、値の全体を JSON の文字で編集する表示に切り替わります（もう一度押すと戻ります）。

## 関数の JavaScript を書く {#writing-javascript-for-a-function}

`onClick` のような関数の arg には、**JavaScript を書く**ボタンが付きます。押すと、空の関数が入った欄が開きます。
書いたコードは、入力の手を止めるとすぐにストーリーで使われます。

```js nocheck
(event) => {
  event.currentTarget.textContent = 'Saved';
};
```

- 呼び出しは、これまでどおり[アクション](./actions.md)に並びます。`fn()` のスパイにも記録されます。
- コードには色が付きます。<kbd>Tab</kbd> で空白を 2 つ足し、<kbd>Shift</kbd>+<kbd>Tab</kbd> で減らします。改行しても字下げは保たれます。
  キーボードで欄の外へ出るには、<kbd>Esc</kbd> を押してから <kbd>Tab</kbd> を押します。
- **元に戻す**を押すと、ストーリーがもともと渡していた関数に戻ります。ブラウザーの「元に戻す」（Undo）では、1 段階ずつ戻せます。
- コードの書き間違いと、呼び出したときのエラーは、欄の下に表示されます。コンポーネントは表示されたままで、呼び出しは
  `undefined` を返します。失敗したときのコンポーネントの動きを見るには、拒否される Promise を返します（`async () => { throw new Error('no') }`）。
- 書けるのは JavaScript です。TypeScript と JSX は書けません。`document`、`fetch`、`console` のようにページにあるものは使えますが、
  ストーリーのファイルでインポートしたものは使えません。
- コードは URL に入りません。リンクを開いただけで他人のコードが動くのを防ぐためです。別のストーリーを開くか、ページを
  再読み込みすると消えます。残したいコードは、ストーリーに書き写してください。
- Content-Security-Policy で `unsafe-eval` を禁じているページでは、コードを実行できません。そのことが欄の下に表示されます。

`control: false` か `table: { readonly: true }` を書くと、ボタンは出ません。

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
`select`、`multi-select`、`radio`、`inline-radio`、`check`、`inline-check`、`function`、`file`（`accept`。選んだファイルは、オブジェクト URL の配列で arg に入ります）です。`labels` は UI での選択肢の名前を変えます。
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

| キー           | 効果                                                                      |
| -------------- | ------------------------------------------------------------------------- |
| `expanded`     | `true` で、各 arg の説明と既定値を表示する                                |
| `sort`         | `'none'`（既定。`argTypes` と `args` の順）、`'alpha'`、`'requiredFirst'` |
| `include`      | 行を出す args だけを、名前の配列か正規表現で指定する                      |
| `exclude`      | 行を出さない args を、名前の配列か正規表現で指定する                      |
| `matchers`     | arg の名前と照合する正規表現 `{ color, date }`                            |
| `presetColors` | 自分の色見本を持たないカラーコントロールで使う色見本                      |
| `disable`      | `true` で、ストーリーのパネルを無効にする                                 |

コントロールを 1 つだけ隠すには、`argTypes.<name>.control: false` か `table: { disable: true }` を使います。

<!-- translated from: f581f157cc93 -->
