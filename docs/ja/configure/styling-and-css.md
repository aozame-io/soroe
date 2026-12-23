# スタイルと CSS

ストーリーはキャンバスの iframe の中で描画されるので、アプリケーションと同じグローバルスタイルが必要です。

## CSS をインポートする {#importing-css}

グローバルなスタイルシートはプレビューファイルでインポートします。コンポーネントのファイルからそのコンポーネントの CSS をインポートしても
構いません。Bun がバンドルし、静的ビルドでは CSS をストーリーファイルごとに分けて、一緒に読み込みます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import '../src/global.css';

const preview: Preview = {};
export default preview;
```

```css file=src/global.css
:root {
  font-family: system-ui, sans-serif;
  color: #1d2330;
}
```

CSS Modules（`*.module.css` と、`*.module.scss`・`.less`・`.styl`）も使えます。デフォルトインポートはクラス名の対応表になります。

## Sass {#sass}

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

`.scss` と `.sass` のファイルは、開発サーバーでもビルドでも、プロジェクトのコンパイラーでコンパイルします。

```sh
bun add -d sass          # or sass-embedded
```

`@use` は、パーシャル、パッケージ内のファイル（`@use 'pkg/theme'`、`~pkg/theme` も可）、`tsconfig.json` の `paths` の
エイリアスを解決します。パーシャルを変更すると、再読み込みせずにキャンバスが更新されます。

## Less と Stylus {#less-and-stylus}

_0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

`.less`、`.styl`、`.stylus` のファイルも、同じようにプロジェクトのコンパイラーでコンパイルします。

```sh
bun add -d less          # or stylus
```

Less の `@import` はパッケージと `tsconfig.json` のエイリアスも含めて、Sass と同じように解決します。Stylus が解決するのは
相対パスと `node_modules` のファイルで、エイリアスは解決しません。また Stylus では、ほかのファイルからインポートされた
ファイルの `url()` は、Vite と同じく、インポートした側のファイルからの相対パスになります。

## Vue と Svelte のコンポーネントのスタイル {#styles-in-vue-and-svelte-components}

_0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

`.vue` と `.svelte` のファイルの `<style lang="scss">` も同じコンパイラーでコンパイルします。`lang` には `scss`、`sass`、
`less`、`styl`、`stylus`、`postcss` を指定できます。プロジェクトの [PostCSS の設定](#postcss)は、`lang` の有無にかかわらず、
これらのスタイルにも適用します。

```svelte nocheck
<button class="save">Save</button>

<style lang="scss">
  @use './theme';

  .save {
    &:hover {
      color: theme.$accent;
    }
  }
</style>
```

`vite.config.*` の `css` の設定（`additionalData` を含む `css.preprocessorOptions` など）は、カタログにも適用されます
（[Vite を使うプロジェクト](./vite.md)）。`svelte.config.js` の `preprocess` オプションは読みません。

## PostCSS {#postcss}

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

Vite を使う Storybook と同じく、プロジェクトに PostCSS の設定があれば使います。`postcss.config.js`（`.mjs`、`.cjs`、`.ts` なども
可）、`.postcssrc`（JSON か YAML）、`package.json` の `postcss` を、プロジェクトのフォルダからワークスペースのルートまで
さかのぼって探します。`postcss` 本体とプラグインは、プロジェクトのものを使います。

```js nocheck
// postcss.config.mjs
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
```

`plugins` には、オブジェクトか、プラグインのリストか、Next.js と同じ形のリスト（名前か `[name, options]` の組を並べたもの）を書けます。
`@import` は、プラグインを実行する前に展開します。設定があるとすべての CSS ファイルを PostCSS で処理するため、Bun だけのときより
遅くなります。必要なければ設定ファイルを置かないでください（ネストと `@import` は Bun が処理します）。

## Tailwind CSS {#tailwind-css}

Tailwind CSS はすでにある設定のまま PostCSS で動きます（v4 は `@tailwindcss/postcss`、v3 は `tailwindcss`）。設定が無ければ、
v4 の公式の Bun プラグインの方が速く動きます。

```sh
bun add -d tailwindcss bun-plugin-tailwind
```

```toml file=bunfig.toml project=tailwind
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

```css file=src/app.css project=tailwind
@import 'tailwindcss';
```

```tsx file=.soroe/preview.tsx project=tailwind
import type { Preview } from '@soroe/soroe';

import '../src/app.css';

const preview: Preview = {};
export default preview;
```

```tsx file=src/components/Pill.stories.tsx project=tailwind
import type { Meta, StoryObj } from '@soroe/soroe';

function Pill({ label }: { label: string }) {
  return <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{label}</span>;
}

const meta = { component: Pill, args: { label: 'New' } } satisfies Meta<typeof Pill>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

- コンポーネントで使ったクラスは、開発サーバーでもビルドでも自動で生成されます。
- `dark:` を OS の設定ではなく属性やクラスで切り替えるには、`@custom-variant` を宣言し
  （`@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` など）、[themes アドオン](../essentials/themes.md)で
  切り替えます。
- `bun-plugin-tailwind` 0.1.2 は自前の Tailwind コンパイラー（4.1）を内蔵していて、プロジェクトに入れた `tailwindcss` のバージョンではなく
  内蔵のほうを使います。新しいユーティリティを書いてもスタイルが変わらないときは、おそらくこれが理由です。PostCSS プラグインは、プロジェクトに入れたバージョンを
  使います。

## ほかのプリプロセッサー {#other-preprocessors}

ほかの言語を使うには、その言語を扱う Bun プラグインを `[serve.static] plugins` に追加します。

## フォントと `<head>` の内容 {#fonts-and-head-content}

Web フォントを読み込んだり、キャンバスの `<head>` にタグを足したりする方法は、
[画像・フォント・アセット](./images-and-assets.md)にあります。

<!-- translated from: cf12a36c22fc -->
