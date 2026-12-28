# ツールバーと globals

globals は、1 つのストーリーではなくすべてのストーリーに適用される値です。テーマ、ロケール、表示の密度などに使います。
プレビューファイルの `globalTypes` で定義し、`toolbar` を付けたものはツールバーにメニューが出ます。ストーリーは、主に
デコレーターの中で、`context.globals` から現在の値を読みます。

![プロジェクトが足したツールバーのメニュー「Density」。Comfortable と Compact が並んでいる](../../images/ja/toolbar-globals.webp)

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  globalTypes: {
    density: {
      description: 'Spacing of components',
      toolbar: {
        title: 'Density',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
  },
  initialGlobals: { density: 'comfortable' },
  decorators: [
    (Story, { globals }) => (
      <div style={{ padding: globals['density'] === 'compact' ? 4 : 16 }}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

- `items` には文字列（値とタイトルの両方になる）か `{ value, title }` のオブジェクトを書けます。
- `initialGlobals` はカタログを開いたときの値です。globalTypes の `defaultValue` では、globals ごとに同じ値を指定できます。
- ライトとダークの 2 つだけのメニューは、押すたびに切り替わるボタンになります。選択肢がそれ以外の `theme` のメニューと、`locale`・
  `lang`・`language` のメニューは、値の代わりにアイコンを表示します（0.1.0-alpha.4 より後に追加、
  [新着情報](../whats-new.md)）。
- 選択した値は URL に残ります（`globals=density:compact`）。

## ストーリーで globals を固定する {#pinning-globals-in-stories}

meta かストーリーに `globals` を書くと、そのストーリーの値を固定できます。該当するストーリーを選んでいる間、ツールバーの
メニューはロックされた状態で表示されます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Compact: StoryObj<typeof meta> = { globals: { density: 'compact' } };
```

## コードから globals を読み書きする {#reading-and-changing-globals-in-code}

デコレーター、`render`、`play` のコンテキストには `globals` があります。デコレーターとアドオンの中では、
`@soroe/soroe/preview-api` の `useGlobals()` が、globals と、それを更新する関数を返します。

組み込みのツールも globals（`backgrounds`、`viewport`、`measureEnabled`、`outline`、`vision`）を使います。アドオンも、
i18n アドオンの `locale` のように、独自の globals を追加します。

<!-- translated from: 32449e4bc0f5 -->
