# テーマ

カタログの UI は OS のライト／ダークの設定に従います。ユーザーが[設定ページ](./features-and-behavior.md#theme)で選んだときは、
そちらが優先されます。ブランドに合わせたり、最初の表示をどちらかに決めたりするには、
`.soroe/manager.ts` でテーマを渡します。

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Acme UI',
    brandUrl: 'https://example.com',
    brandImage: '/logo.svg',
    brandTarget: '_self',
    colorSecondary: '#3d4fd6',
    appBorderRadius: 8,
    fontBase: '"Inter", system-ui, sans-serif',
  }),
});
```

`create()` は、`base`（`'light'` か `'dark'`、必須）のテーマから始めて、渡した変数を適用します。変数名は Storybook と同じです。

| 変数                                                                                       | 使われる所                                 |
| ------------------------------------------------------------------------------------------ | ------------------------------------------ |
| `colorPrimary`、`colorSecondary`                                                           | アクセント: 選択、有効なツール、フォーカス |
| `appBg`、`appContentBg`、`appPreviewBg`、`appHoverBg`、`appBorderColor`、`appBorderRadius` | アプリの面                                 |
| `fontBase`、`fontCode`                                                                     | 書体                                       |
| `textColor`、`textInverseColor`、`textMutedColor`                                          | 文字                                       |
| `barBg`、`barTextColor`、`barHoverColor`、`barSelectedColor`                               | ツールバーとタブ                           |
| `buttonBg`、`buttonBorder`、`booleanBg`、`booleanSelectedBg`                               | ボタンとトグル                             |
| `inputBg`、`inputBorder`、`inputTextColor`、`inputBorderRadius`                            | フォームの入力欄                           |
| `brandTitle`、`brandUrl`、`brandImage`、`brandTarget`                                      | サイドバーの一番上のタイトルかロゴ         |

`@soroe/soroe/theming` の `themes.light` と `themes.dark` は完全な 2 つの基本テーマです。`themes.normal` は OS の設定に
従います（既定）。

## ドキュメントページ {#docs-pages}

ドキュメントページは既定ではライトです。`parameters.docs.theme` でテーマを渡せます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

カタログではなくコンポーネントのテーマを切り替えるには、[Themes](../essentials/themes.md) を見てください。

<!-- translated from: 1b99602df507 -->
