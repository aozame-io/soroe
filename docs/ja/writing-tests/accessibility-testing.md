# アクセシビリティテスト

どのストーリーも、描画の後（play 関数があれば、それが終わった後の最終的な状態）に
[axe-core](https://github.com/dequelabs/axe-core) で検査します。違反は該当する要素とルールの説明へのリンク付きで、
**アクセシビリティ**パネルに出ます。

![アクセシビリティパネル。テキスト入力欄にラベルが無いことを報告している](../../images/ja/accessibility.webp)

Storybook の a11y アドオンと同じく、検査はアドオン `@soroe/addon-a11y` で使えるようになります。

```sh
bun add -d @soroe/addon-a11y
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-a11y'],
});
```

アドオンが無ければ、アクセシビリティパネルも見え方のシミュレーターも無く、`parameters.a11y` は無視されます。Storybook から写した
main.ts に `@storybook/addon-a11y` があり、`@soroe/addon-a11y` が入っていれば、代わりに `@soroe/addon-a11y` が使われます（入っていなければ警告が出ます）。
axe-core は検査を実行するときだけ読み込むので、パネルを閉じている間はダウンロードしません。
[ポータブルストーリー](../api/portable-stories.md)では、Storybook と同じようにアドオンのアノテーションを足してください。
`import * as a11yAddonAnnotations from '@soroe/addon-a11y/preview'` を書き、
`setProjectAnnotations([a11yAddonAnnotations, previewAnnotations])` を呼びます。

## 違反でテストを失敗させる {#failing-tests-on-violations}

違反をどう扱うかは `parameters.a11y.test` で決めます。

| 値               | 効果                                                    |
| ---------------- | ------------------------------------------------------- |
| `'todo'`（既定） | パネルとテストの出力で報告するが、失敗にはしない        |
| `'error'`        | `soroe test`、Vitest、bun test でストーリーを失敗にする |
| `'off'`          | 検査をせず、axe-core も読み込まない                     |

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
      // Switch single axe rules off (or on)
      rules: { region: { enabled: false } },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Known problem: report it, but do not fail CI yet
export const LowContrast: Story = {
  args: { backgroundColor: '#dddddd' },
  parameters: { a11y: { test: 'todo' } },
};
```

## ダークモード・テーマ・言語ごとの検査 {#dark-mode-themes-and-languages}

ライトテーマでは読みやすい文字も、ダークテーマでは薄すぎることがあります。検査したい見た目を
[モード](./visual-testing.md#modes)として並べると、`soroe test` はどのストーリーもそのままで 1 回、さらにモードごとに 1 回ずつ
実行します。play 関数とアクセシビリティの検査も毎回行います。スクリーンショットは要りません。

```tsx file=.soroe/preview.tsx project=modes
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // Not a global: the browser reports a dark color scheme
        'system dark': { prefersColorScheme: 'dark' },
        japanese: { locale: 'ja' },
      },
    },
  },
};

export default preview;
```

失敗すると、どのモードで起きたかが表示されます。モードを 1 つ足すと、およそ 1 回分の実行時間が増えます。見た目が変わるものだけを
並べてください。ストーリーでモードを外すには `disable: true` と書きます。モードを書かなければ何も変わりません。

## axe を設定する {#configuring-axe}

| キー           | 意味                                                                                 |
| -------------- | ------------------------------------------------------------------------------------ |
| `a11y.test`    | 上で説明した `'todo'`、`'error'`、`'off'`                                            |
| `a11y.config`  | `axe.configure()` に渡す（`rules: [{ id, enabled }]` など）                          |
| `a11y.options` | `axe.run()` に渡す。例: `runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }`    |
| `a11y.context` | 検査する範囲: セレクターか `{ include, exclude }`                                    |
| `a11y.rules`   | `{ '<rule id>': { enabled: false } }` でルールを無効にする（有効に戻すこともできる） |
| `a11y.disable` | `test: 'off'` と同じく、`true` で検査を飛ばす                                        |

Storybook と同じく、検査の対象は、Soroe 自身の要素を除いたページです。ストーリーはページ全体を表すものではないので、`region` ルールは
無効にしています。

## 問題の場所を見る {#seeing-the-problem}

![2 型 2 色覚を選んだ視覚フィルターのメニュー。ダッシュボードの緑と赤のバッジが似た色に見えている](../../images/ja/vision-filter.webp)

パネルには 3 つの一覧があります。**違反**、**合格**（すべての要素が満たしたルール）、**要確認**（axe が判定できなかったもの）
です。要確認のものは自分の目で確かめてください。背景画像の上にある文字のコントラストがよくある例です。テストで失敗になるのは違反だけです。

アクセシビリティパネルの目のボタンを押すと、開いている一覧の要素がキャンバスで枠に囲まれます。枠をクリックすると、ルールと直し方の
メニューが出ます。「要素へ移動」を選ぶと、その要素までキャンバスがスクロールします。

ツールバーの**見え方のシミュレーター**は、ロービジョンや色覚特性のある人の見え方に近い形でストーリーを表示します。ぼやけ、
コントラストの低下、2 型色覚、1 型色覚、3 型色覚、1 色覚、グレースケールがあります。globals の `vision` を設定するので、
ストーリーで `globals: { vision: 'deuteranopia' }` と書いて固定できます。ドキュメントのページでは、
ストーリーの部分だけ見え方が変わり、まわりの文章は変わりません。

<!-- translated from: c101b1d1ffe5 -->
