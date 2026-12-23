# ストーリーとは

ストーリーはコンポーネントの 1 つの描画状態を表します。ボタンなら、主要なボタンのストーリー、無効なボタンのストーリー、
ラベルがとても長いボタンのストーリーなどです。どれも、どのコンポーネントをどんな入力で描画するかを書いた小さな
オブジェクトです。Soroe はすべてのストーリーをサイドバーに並べ、選択したものをキャンバスに描画します。

ストーリーは `*.stories.ts(x)`（または `.js`、`.jsx`、`.mjs`）という名前のファイルに書き、普通はコンポーネントの隣に
置きます。ファイルは Component Story Format（CSF）に従います。

- **デフォルトエクスポート**（_meta_）はコンポーネントを記述します。サイドバーでのタイトル、コンポーネント自体、ファイルの
  すべてのストーリーで共有する設定です。
- **名前付きエクスポート**は、それぞれがストーリーです。

たとえば、次のコンポーネントがあるとします。

```tsx file=src/components/Badge.tsx
export type BadgeProps = { label: string; tone?: 'neutral' | 'success' | 'danger' };

const colors = { neutral: '#e3e6ea', success: '#c8f0d4', danger: '#fbd5d5' };

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span style={{ padding: '2px 8px', borderRadius: 999, background: colors[tone] }}>{label}</span>
  );
}
```

そのストーリーは次のようになります。

```tsx file=src/components/Badge.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { label: 'Draft' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Success: Story = {
  args: { tone: 'success', label: 'Published' },
};

export const Danger: Story = {
  args: { tone: 'danger', label: 'Rejected' },
};
```

サイドバーに `Components/Badge` の項目と 3 つのストーリーが出ます。URL には `?path=/story/components-badge--success` のように、
タイトルとエクスポート名から作った id を使います。id の規則は Storybook と同じなので、ストーリーを一方のツールからもう一方へ移しても
リンクはそのまま使えます。

## Args {#args}

`args` はストーリーの入力です。`component` があって `render` 関数が無ければ、Soroe は args を props としてコンポーネントを
描画します。meta に書いた args はファイルのすべてのストーリーに適用され、その上にストーリー自身の args がマージされます。
上の `Success` は `<Badge label="Published" tone="success" />` を描画します。

args は**コントロール**パネルで編集する値でもあります。パネルでラベルを変えると、コンポーネントをマウントし直さずに新しい値で
ストーリーを描画し直します。変更した args は URL に書かれるので、見ている状態をそのまま共有できます。

コンポーネントに props を渡すだけでは足りないストーリーには、`render` 関数を書きます。`render` は args を受け取り、表示するものを
返します。

```tsx file=src/components/BadgeRow.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge/Row',
  component: Badge,
  args: { label: 'Status' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllTones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Badge {...args} tone="neutral" />
      <Badge {...args} tone="success" />
      <Badge {...args} tone="danger" />
    </div>
  ),
};
```

詳しくは [Args](../writing-stories/args.md) を見てください。

## ストーリーに型を付ける {#typing-stories}

`Meta` と `StoryObj` は `@soroe/soroe` からインポートします。meta を `satisfies Meta<typeof Badge>`、ストーリーを
`StoryObj<typeof meta>` として書くと、TypeScript がすべての args をコンポーネントの props と照合し、meta がすでに渡している
必須の props も把握します。型注釈なしでプレビューファイルから型が決まる、新しい
[CSF Factories](../writing-stories/csf-factories.md) の書き方も使えます。

## ストーリーに書けるほかのもの {#what-else-a-story-can-hold}

| フィールド   | 働き                                                                   | 詳しく                                                        |
| ------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| `parameters` | アドオンと機能の静的な設定（レイアウト、背景、a11y のルールなど）      | [Parameters](../writing-stories/parameters.md)                |
| `decorators` | ストーリーを、追加のマークアップやプロバイダーで包む                   | [デコレーター](../writing-stories/decorators.md)              |
| `play`       | 描画したストーリーを操作し、結果を検証する                             | [play 関数](../writing-stories/play-function.md)              |
| `loaders`    | ストーリーを描画する前にデータを取得する                               | [ローダー](../writing-stories/loaders.md)                     |
| `tags`       | ストーリーが出る場所（サイドバー、ドキュメント、テスト）を決める       | [タグ](../writing-stories/tags.md)                            |
| `argTypes`   | args を記述する: コントロール、選択肢、ドキュメント                    | [ArgTypes](../api/arg-types.md)                               |
| `globals`    | ストーリーでツールバーの値（テーマ、ビューポート、ロケール）を固定する | [ツールバーと globals](../essentials/toolbars-and-globals.md) |

<!-- translated from: 1ee365fa1263 -->
