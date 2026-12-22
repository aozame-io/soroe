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

## フォント {#fonts}

カタログの UI には、英字用に Geist と Geist Mono が付いています。名前は `"Soroe Sans"` と `"Soroe Mono"` です。日本語や
中国語などの文字には、OS のフォントを使います。`fontBase` と `fontCode` で差し替えられ、テーマに書いていないフォントは
ダウンロードされません。ストーリーには影響せず、プロジェクトのスタイルがそのまま使われます。

どのパソコンでも同じ日本語フォントで表示するには、Web フォントとして足します。[Fontsource](https://fontsource.org) の
パッケージは小さなファイルに分かれていて、ブラウザーは、ページにある文字のファイルだけをダウンロードします。

```sh
bun add -d @fontsource-variable/noto-sans-jp
```

パッケージをカタログにコピーし、UI とキャンバスの両方からスタイルシートを読み込みます。

```ts file=soroe.config.ts project=fonts
import { defineConfig } from '@soroe/soroe';

const font = '<link rel="stylesheet" href="./fonts/noto-sans-jp/index.css" />';

export default defineConfig({
  staticDirs: [
    { from: './node_modules/@fontsource-variable/noto-sans-jp', to: '/fonts/noto-sans-jp' },
  ],
  managerHead: font,
  previewHead: font,
});
```

次に、Soroe のフォントの後ろに名前を書きます。英字は Soroe のフォントのままです。

```ts file=.soroe/manager.ts project=fonts
import { addons } from '@soroe/soroe/manager';
import { create, themes } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    ...themes.normal,
    fontBase: '"Soroe Sans", "Noto Sans JP Variable", sans-serif',
    fontCode: '"Soroe Mono", "Noto Sans JP Variable", monospace',
  }),
});
```

`previewHead` がキャンバスにも同じフォントを読み込むので、コンポーネントでも使えます。アプリと同じように、コンポーネントの
CSS に名前を書いてください。アプリのフォントを読み込む CSS を `.soroe/preview.ts` でインポートしているなら、`previewHead` が
なくてもストーリーに出ます。

```css
body {
  font-family: 'Noto Sans JP Variable', sans-serif;
}
```

ファイルはそのままコピーするので、ビルド時間はほとんど延びません。カタログは、パッケージの分だけ大きくなります
（Noto Sans JP で約 5 MB）。中国語も、`@fontsource-variable/noto-sans-sc` などで同じようにできます。
ドキュメントページには、下の `parameters.docs.theme` で同じ `fontBase` と `fontCode` を渡します。

## ドキュメントページ {#docs-pages}

ドキュメントページは、カタログの画面と同じくライトかダークになります。ストーリーの後ろの箱は、ライトのままです。ダークモードの無い
コンポーネントでは、黒い文字が読めなくなるからです。コンポーネントの[テーマ](../essentials/themes.md)で `dark` という名前のものを選ぶと、箱もダークになります。
カタログの画面と関係なくページのテーマを決めるには、`parameters.docs.theme` に渡します。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

**Storybook との違い**: Storybook のドキュメントページは、テーマを渡すまでライトのままです。

カタログではなくコンポーネントのテーマを切り替えるには、[Themes](../essentials/themes.md) を見てください。

<!-- translated from: 428182bc3cdf -->
