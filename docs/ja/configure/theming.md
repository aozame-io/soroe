# テーマ

カタログの UI は OS のライト／ダークの設定に従います。ユーザーが[設定ページ](./features-and-behavior.md#theme)で選んだときは、
選んだほうが優先されます。ブランドに合わせたり、最初の表示をどちらかに決めたりするには、
`.soroe/manager.ts` でテーマを渡します。

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Sample UI',
    brandUrl: 'https://example.com',
    brandImage: '/logo.svg',
    brandTarget: '_self',
    colorSecondary: '#3d4fd6',
    appBorderRadius: 8,
    fontBase: '"Inter", system-ui, sans-serif',
  }),
});
```

`create()` は、`base`（`'light'` か `'dark'`、必須）のテーマを土台にして、渡した変数を適用します。変数名は Storybook と同じです。

| 変数                                                                                       | 使われる所                                 |
| ------------------------------------------------------------------------------------------ | ------------------------------------------ |
| `colorPrimary`、`colorSecondary`                                                           | アクセント: 選択、有効なツール、フォーカス |
| `appBg`、`appContentBg`、`appPreviewBg`、`appHoverBg`、`appBorderColor`、`appBorderRadius` | アプリの背景と枠線                         |
| `fontBase`、`fontCode`                                                                     | 書体                                       |
| `textColor`、`textInverseColor`、`textMutedColor`                                          | 文字                                       |
| `barBg`、`barTextColor`、`barHoverColor`、`barSelectedColor`                               | ツールバーとタブ                           |
| `buttonBg`、`buttonBorder`、`booleanBg`、`booleanSelectedBg`                               | ボタンとトグル                             |
| `inputBg`、`inputBorder`、`inputTextColor`、`inputBorderRadius`                            | フォームの入力欄                           |
| `brandTitle`、`brandUrl`、`brandImage`、`brandTarget`                                      | サイドバーの一番上のタイトルかロゴ         |

縦と横の長さがほぼ同じ `brandImage` は、プロジェクトに独自のアイコンがなければ、ブラウザーのタブのアイコンにもなります。
横長のロゴを使うときは、[タブのアイコン](./images-and-assets.md#the-browser-tabs-icon)も指定してください。

`@soroe/soroe/theming` の `themes.light` と `themes.dark` は完全な 2 つの基本テーマです。`themes.normal`（既定）は OS の設定に
従います。

`appBg` はサイドバーの背景です。`appContentBg` はアドオンのパネル、設定のページ、カード、メニューの背景で、`appPreviewBg` は
ストーリーの背景です。`appBg` も `appContentBg` も変えていないライトのテーマでは、パネルと設定のページもサイドバーと同じ
灰色になり、ストーリーの背景はそれより薄い灰色になります。どちらかを変えて `appPreviewBg` を書かなければ、ストーリーの
背景は白です。組み込みの灰色は、ユーザーが設定の[テーマ](./features-and-behavior.md#theme)で白に替えられます。テーマで決めた色は
そのまま残ります。

## 大きさ {#sizes}

テーマではカタログの画面の大きさもピクセルで決められます。書かなかった項目は既定のままです。

```ts file=.soroe/manager.ts project=sizes
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    fontSize: 18,
    spacing: 5,
    controlHeight: 40,
    smallBorderRadius: 8,
    pillBorderRadius: 8,
  }),
});
```

| 変数                | 既定 | 使われる所                                                                                       |
| ------------------- | ---- | ------------------------------------------------------------------------------------------------ |
| `fontSize`          | 16   | ふつうの文字。小さい文字と大きい文字は、これとの比を保って変わります                             |
| `spacing`           | 4    | すき間と余白の単位。どのすき間も、この値の何倍かになっています                                   |
| `controlHeight`     | 32   | ボタンと入力欄の高さ。書かないと `fontSize` に合わせて、文字 1 ピクセルにつき 2 ピクセル伸びます |
| `smallBorderRadius` | 4    | 小さいものの角。メニューの行、タグ、コードなど                                                   |
| `pillBorderRadius`  | 999  | ピル形のもの、スイッチ、バッジの角。`0` にすると四角になります                                   |

スマートフォンとタブレットでは、テーマが無いときと同じく、ボタンと入力欄が 4 ピクセル高くなります。この 5 つが効くのはカタログの画面だけで、
ドキュメントページとストーリーの大きさは変わりません。

**Storybook との違い**: Storybook のテーマには、大きさの変数がありません。この 5 つは Soroe だけのものです。

## アイコン {#icons}

テーマで、カタログの画面のアイコンのスタイルを選べます。サイドバー、ツールバー、パネル、アドオンのツールのアイコンが変わります。

```ts file=.soroe/manager.ts project=icons
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    iconStyle: 'solid',
    iconCorners: 'sharp',
  }),
});
```

| 変数          | 既定      | 使われる所                                                                         |
| ------------- | --------- | ---------------------------------------------------------------------------------- |
| `iconStyle`   | `'line'`  | `'solid'` にするとアイコンを塗ります。`'duotone'` にすると、線の後ろを薄く塗ります |
| `iconCorners` | `'round'` | `'sharp'` にすると、線の端が四角く、角が尖ります                                   |
| `iconStroke`  | 1.3       | 線の太さ。アイコンの 16×16 のマスでの値です。ソリッドのアイコンは 0.3 太くなります |

3 つは組み合わせられます。スタイルは、カタログの画面と同じアイコンをアプリで使える [`@najimu/icons`](https://aozame-io.github.io/najimu/ja/icons#styles) と同じです。大きさの変数と同じく、
ドキュメントページとストーリーは変わりません。

**Storybook との違い**: Storybook のテーマには、アイコンの変数がありません。この 3 つは Soroe だけのものです。

## フォント {#fonts}

カタログの UI には英字用に Geist と Geist Mono が付いています。名前は `"Soroe Sans"` と `"Soroe Mono"` です。日本語や
中国語などの文字には、OS のフォントを使います。`fontBase` と `fontCode` で差し替えられ、テーマに書いていないフォントは
ダウンロードされません。この設定はストーリーには影響せず、ストーリーではプロジェクトのスタイルがそのまま使われます。

どのパソコンでも同じ日本語フォントで表示するには、Web フォントとして足します。[Fontsource](https://fontsource.org) の
パッケージは小さなファイルに分かれていて、ブラウザーはページにある文字のファイルだけをダウンロードします。

```sh
bun add -d @fontsource-variable/noto-sans-jp
```

次に、パッケージのファイルをカタログにコピーする設定をして、UI とキャンバスの両方からスタイルシートを読み込みます。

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

最後に、Soroe のフォントの後ろに名前を書きます。英字は Soroe のフォントのままです。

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
なくてもストーリーではそのフォントが使われます。

```css
body {
  font-family: 'Noto Sans JP Variable', sans-serif;
}
```

ファイルはそのままコピーするので、ビルド時間はほとんど延びません。カタログはパッケージの分だけ大きくなります
（Noto Sans JP で約 7 MB）。中国語も `@fontsource-variable/noto-sans-sc` などで同じようにできます。
ドキュメントページには下の `parameters.docs.theme` で同じ `fontBase` と `fontCode` を渡します。

## ドキュメントページ {#docs-pages}

ドキュメントページは、カタログの画面と同じくライトかダークになります。[ダークモードアドオン](../addons/bundled/dark-mode.md)があれば、ページだけ別のモードにもできます。カタログに渡した 1 つの `theme` の色は、Storybook と同じくドキュメントページには付きません。
[ライトとダークの両方のテーマ](#a-light-and-a-dark-theme)を渡したときは、その色になります。ただし、ストーリーを表示する枠の背景はライトのままです。ダークモードの無い
コンポーネントでは、背景をダークにすると黒い文字が読めなくなるからです。コンポーネントの[テーマ](../essentials/themes.md)で `dark` という名前のものを選ぶと、枠の背景もダークになります。
カタログの画面と関係なくページのテーマを決めるには、`parameters.docs.theme` に渡します。カタログに渡した 1 つのテーマをページにも使うときは、同じテーマをここに渡します。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

**Storybook との違い**: Storybook のドキュメントページはテーマを渡すまでライトのままです。

カタログではなくコンポーネントのテーマを切り替えるには、[Themes](../essentials/themes.md) を見てください。

## ライトとダークの両方のテーマ {#a-light-and-a-dark-theme}

テーマの `base` は 1 つなので、カタログは最初にそちらの配色で開きます。ユーザーが設定ページでもう一方を選ぶと、テーマのブランド、フォント、角の丸み、大きさは残り、
色はその配色の土台のテーマに替わります。両方の色を決めるには、配色ごとにテーマを 1 つずつ渡します。

```ts file=.soroe/manager.ts project=pair
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: {
    light: create({ base: 'light', brandTitle: 'Sample UI', colorSecondary: '#3d4fd6' }),
    dark: create({ base: 'dark', brandTitle: 'Sample UI', colorSecondary: '#9aa5ff' }),
  },
});
```

カタログはユーザーが選んだ配色のテーマを使います。選んでいなければ OS の設定に合うほうを使い、ドキュメントページもそのテーマの色、角の丸み、フォントになります。
[ダークモードアドオン](../addons/bundled/dark-mode.md)を使うときは、ドキュメントページのテーマをツールバーのボタンで、UI のテーマを設定ページで切り替えます。
2 つのテーマは、アドオンの `parameters.darkMode.light` と `parameters.darkMode.dark` にも渡せます。ただし、こちらはキャンバスと一緒に読み込まれるので、
カタログを初めて開いたときに既定のテーマが一瞬見えます。両方に渡したときは `.soroe/manager.ts` のテーマを使います。

**Storybook との違い**: Storybook の `theme` に渡せるテーマは 1 つです。

## 例 {#examples}

[10 個のカタログ](../examples.md#themes-for-the-catalog-ui)で、同じストーリーを別々のテーマで見られます。すべての変数、ロゴ、ファビコン、
ウェブフォント、大きさ、ドキュメントページ、ライトとダークの組まで変えています。ソースは [`examples/themes`](../../../examples/themes) にあります。

<!-- translated from: 55b6baaa660d -->
