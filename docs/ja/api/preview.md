# プレビュー

プレビューファイル（`.soroe/preview.ts` か `.tsx`）は、どのストーリーよりも先にキャンバスで実行されます。デフォルト
エクスポートはすべてのストーリーに適用するアノテーションを持ち、インポート（グローバル CSS、ポリフィル）は
キャンバスのバンドルに入ります。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import '../src/global.css';

const preview: Preview = {
  parameters: { layout: 'centered' },
  args: {},
  argTypes: {},
  globalTypes: {
    locale: { description: 'Language', toolbar: { title: 'Locale', items: ['en', 'fr'] } },
  },
  initialGlobals: { locale: 'en' },
  decorators: [(Story) => <Story />],
  loaders: [async () => ({})],
  beforeAll: () => undefined,
  beforeEach: () => undefined,
  afterEach: () => undefined,
  tags: ['autodocs'],
};

export default preview;
```

```css file=src/global.css
body {
  margin: 0;
}
```

```ts file=src/css.d.ts
declare module '*.css';
```

| エクスポート              | 意味                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `parameters`              | すべてのストーリーの [Parameters](../writing-stories/parameters.md)                                                 |
| `args`、`argTypes`        | すべてのストーリーの args と argTypes                                                                               |
| `decorators`              | 一番外側の[デコレーター](../writing-stories/decorators.md)                                                          |
| `loaders`                 | すべてのストーリーの[ローダー](../writing-stories/loaders.md)                                                       |
| `globalTypes`             | [globals](../essentials/toolbars-and-globals.md) とツールバーのメニュー                                             |
| `initialGlobals`          | カタログを開いたときの globals の値                                                                                 |
| `beforeAll`               | 最初のストーリーの前に 1 回だけ実行する。後始末の関数を返せる                                                       |
| `beforeEach`、`afterEach` | 各ストーリーの前後に実行する（[インタラクションテスト](../writing-tests/interaction-testing.md#setup-and-cleanup)） |
| `tags`                    | すべてのストーリーの[タグ](../writing-stories/tags.md)                                                              |
| `render`                  | 既定の render 関数                                                                                                  |

同じアノテーションは、デフォルトエクスポートのオブジェクトの代わりに、名前付きエクスポートでも書けます。ファクトリー形式では、
`definePreview({ … })` をエクスポートします（[CSF Factories](../writing-stories/csf-factories.md)）。

このファイルの `sb.mock(import('…'))` は[モジュールのモック](../writing-stories/mocking-data-and-modules/mocking-modules.md)を
登録します。

<!-- translated from: 8679d7afce3f -->
