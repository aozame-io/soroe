# メイン設定

プロジェクトのルートに置く `soroe.config.ts`（または `.js`）です。型検査と補完を使うには、オブジェクトを `defineConfig` で
包みます。オプションはすべて省略できます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  storySort: { order: ['Introduction', 'Components', '*'] },
  addons: ['@soroe/soroe/addons/themes'],
  features: { measure: false },
  tags: { experimental: { defaultFilterSelection: 'exclude' } },
  port: 6006,
  outDir: 'catalog-static',
  visual: { threshold: 0.1 },
});
```

| オプション              | 型と既定値                                                                                                                                                                                                                                                                                                    | 参照                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `title`                 | `string`。サイドバーの一番上に出る                                                                                                                                                                                                                                                                            | ロゴは[テーマ](../configure/theming.md)                                              |
| `stories`               | glob か `{ directory, files, titlePrefix }`。既定は `['src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}', 'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}']`                                                                                                                                                      | [ストーリーを書く](../writing-stories/index.md)                                      |
| `docs`                  | glob。既定は `['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}']`。Storybook の `{ defaultName, docsMode }` でも可（glob は既定のまま）                                                                                                                                                               | [ドキュメントを書く](../writing-docs/index.md)                                       |
| `renderer`              | `'react' \| 'preact' \| 'vue' \| 'svelte' \| 'lit' \| 'angular' \| 'hono' \| 'vanilla'` かモジュールのパス。既定は `package.json` から検出                                                                                                                                                                    | [フレームワーク](../get-started/frameworks/index.md)                                 |
| `framework`             | `{ name: 'react', options: { strictMode: true } }`: オプション付きのレンダラー、または `@storybook/react-vite` のような Storybook のフレームワークパッケージ。フレームワークのプリセットが設定する                                                                                                            | [React](../get-started/frameworks/react.md#strict-mode)                              |
| `viteConfigPath`        | Vite の設定ファイルのパス。`false` なら読まない。既定は設定ファイルの隣の `vite.config.*`                                                                                                                                                                                                                     | [Vite を使うプロジェクト](../configure/vite.md)                                      |
| `viteFinal`             | `(config, { configType }) => config`。カタログで使う Vite の設定を変える                                                                                                                                                                                                                                      | [Vite を使うプロジェクト](../configure/vite.md#for-the-catalog-only)                 |
| `preview`               | プレビューファイルのパス。既定は `.soroe/preview.ts(x)` か `catalog.preview.ts(x)`                                                                                                                                                                                                                            | [プレビュー](./preview.md)                                                           |
| `manager`               | マネージャーファイルのパス。既定は `.soroe/manager.ts(x)`                                                                                                                                                                                                                                                     | [機能と動作](../configure/features-and-behavior.md)                                  |
| `storySort`             | `{ order, method, locales, includeNames }`、order の配列、または比較関数                                                                                                                                                                                                                                      | [サイドバーと URL](../configure/sidebar-and-urls.md)                                 |
| `storySorts`            | `storySort` に書けるもののリスト、または `(existing) => リスト`。後ろの並べ方は、前の並べ方で同じ順位の項目だけを並べる                                                                                                                                                                                       | [サイドバーと URL](../configure/sidebar-and-urls.md)                                 |
| `addons`                | パッケージ名、パス、または `{ name, options }`                                                                                                                                                                                                                                                                | [アドオン](../addons/index.md)                                                       |
| `experimental_indexers` | `(existing) => Indexer[]`: ほかの形式のファイルをストーリーにする方法                                                                                                                                                                                                                                         | [ストーリーインデクサー](#story-indexers)                                            |
| `typescript`            | `{ reactDocgen: false }` で docgen を無効にする                                                                                                                                                                                                                                                               | [Docgen](../writing-docs/autodocs.md#docgen)                                         |
| `features`              | `{ actions, backgrounds, colorPicker, componentsManifest, controls, highlight, interactions, measure, outline, toolbars, viewport }`。既定はすべて `true`                                                                                                                                                     | [基本機能](../essentials/index.md)、[マニフェスト](../ai/manifests.md)               |
| `tags`                  | `{ [tag]: { defaultFilterSelection, hideFromSidebar, hideFromAutodocs, hideFromFilterPanel } }`                                                                                                                                                                                                               | [タグ](../writing-stories/tags.md)                                                   |
| `managerMode`           | `'light'`（既定）か `'react'`                                                                                                                                                                                                                                                                                 | [Storybook のアドオン](../addons/storybook-addons.md)                                |
| `refs`                  | `{ [id]: { title, url, expanded?, disable? } \| false }`。`storybook.url` を持つ依存パッケージは自動で追加される                                                                                                                                                                                              | [コンポジション](../sharing/composition.md)                                          |
| `compare`               | 変更前の同じカタログ。url か `{ url, title?, ref? }`。リストにすると画面で選べる。`--compare` が優先                                                                                                                                                                                                          | [変更前後の比較](../sharing/compare.md)                                              |
| `share`                 | `{ url, image?, pictures? }`。ほかの場所に貼ったリンクに、題と画像を付ける                                                                                                                                                                                                                                    | [リンク](../sharing/links.md)                                                        |
| `mocks`                 | モジュールのパスかパッケージ名、または `{ path, spy }`                                                                                                                                                                                                                                                        | [モジュールのモック](../writing-stories/mocking-data-and-modules/mocking-modules.md) |
| `staticDirs`            | 配信し、ビルドにコピーするフォルダ: `'public'` か `{ from, to }`。既定は、あれば `['public']`                                                                                                                                                                                                                 | [アセット](../configure/images-and-assets.md)                                        |
| `favicon`               | ブラウザーのタブのアイコン。`staticDirs` にあるファイルのアドレスか、`data:` または `https:` のアドレス。既定は、静的フォルダの `favicon.svg` か `favicon.ico`                                                                                                                                                | [アセット](../configure/images-and-assets.md#the-browser-tabs-icon)                  |
| `previewHead`           | キャンバスのページの `<head>` に足す HTML、または関数 `(head) => html`                                                                                                                                                                                                                                        | [アセット](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)         |
| `previewBody`           | キャンバスのページの `<body>` の先頭に足す HTML、または関数                                                                                                                                                                                                                                                   | [アセット](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)         |
| `managerHead`           | カタログの UI の `<head>` に足す HTML、または関数                                                                                                                                                                                                                                                             | [アセット](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)         |
| `env`                   | `{ NAME: value }` か `(env) => env`。ストーリーで `process.env.NAME` として読める。`STORYBOOK_*` の変数は最初から渡される                                                                                                                                                                                     | [環境変数](../configure/environment-variables.md)                                    |
| `define`                | `{ [expression]: code }`。ビルド時に置き換える                                                                                                                                                                                                                                                                | [環境変数](../configure/environment-variables.md)                                    |
| `port`                  | dev と preview のサーバーのポート。既定 `6006`                                                                                                                                                                                                                                                                | [CLI](./cli.md)                                                                      |
| `outDir`                | ビルドの出力フォルダ。既定 `catalog-static`                                                                                                                                                                                                                                                                   | [公開](../sharing/publish.md)                                                        |
| `logLevel`              | `'trace' \| 'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'`。既定 `'info'`。`--loglevel` / `--quiet` が優先                                                                                                                                                                                               | [CLI](./cli.md)                                                                      |
| `security`              | `{ insecureRemoteIframeEmbed: true }` で、どの Web サイトからも開発サーバーを埋め込めるようにする（[下記](#security)）                                                                                                                                                                                        | [埋め込み](../sharing/embed.md)                                                      |
| `core`                  | `{ allowedHosts: ['catalog.example.com'] }`: 開発サーバーが応答するホスト名の追加（[下記](#security)）。`{ crossOriginIsolated: true }`: 開発サーバーが `Cross-Origin-Opener-Policy: same-origin` と `Cross-Origin-Embedder-Policy: require-corp` を送り、ストーリーで `SharedArrayBuffer` を使えるようにする | [CLI](./cli.md)                                                                      |
| `build`                 | `{ test: { disableMDXEntries, disableAutoDocs, disableDocgen, disabledAddons } }`: `build --test` で省くもの（最初の 3 つは既定で `true`）                                                                                                                                                                    | [CLI](./cli.md)                                                                      |
| `visual`                | `parameters.visual` の既定値と、`dir`、`reportDir`                                                                                                                                                                                                                                                            | [ビジュアルテスト](../writing-tests/visual-testing.md)                               |

フレームワークのプリセット（`nextjs()`、`nuxt()`、`sveltekit()`、`astro()`）は、プロジェクトの設定にスプレッドして使う部分的な
設定を返します。

形や範囲の合わない値は使われず、設定の残りはそのまま有効です。`soroe dev` と `soroe build` は、使わなかった値ごとに、ファイル・
項目・理由を警告に出します（例: `soroe.config.ts: port was ignored: 70000 is more than 65535`）。タイトルは 500 文字までです。
それより長いタイトルは切り詰め、これも警告に出します（例: `soroe.config.ts: title has 612 characters and was cut to 500`）。

Soroe に無いオプションも警告に出し、近い名前があれば一緒に示します
（例: ``soroe.config.ts: titel is not an option: did you mean `title`?``）。Storybook だけにあるオプション（下の表）は警告に出しません。

## セキュリティ {#security}

Storybook と同じく、開発サーバーをフレームに表示できるのは、自分のページと `localhost` のページだけです。ユーザーが開いた Web サイトが、
ユーザーのマシンで動いているカタログを、隠したフレームで開けないようにするためです。ほかの場所のページに埋め込む必要があるなら、
`security: { insecureRemoteIframeEmbed: true }` を設定します。ビルドしたカタログに制限はありません。

開発サーバーはソースを読み、テストを実行します。そのため、応答する相手を自分のページに限っています。

- リクエストはサーバーを `localhost`、`127.0.0.1` のようなアドレス、`--host` に渡した名前のどれかで指している必要があります。
  ほかの名前には `403` を返します。Web サイトが自分の名前をユーザーのマシンに向ける攻撃（DNS リバインディング）を防ぐためです。
  リバースプロキシの後ろに置くなど、別の名前でサーバーを開くときは、`core: { allowedHosts: ['catalog.example.com'] }` のようにその名前を並べます。
  `.example.com` と書くと、サブドメインもすべて含みます。`allowedHosts: true` はこの検査をやめますが、安全ではありません。
- 何かを変えるリクエスト（エディターで開く、レビュー）と開発用のソケットは、ほかのサイトのページから送られると拒否します。
- `index.json`、マニフェスト、検索用のテキストを読めるのは、このマシンのページと、許可したホストのページです。このマシンで動く別のカタログが
  [合成](../sharing/composition.md)できるようにするためで、ほかの Web サイトからは読めません。

`soroe preview` にも、最初と最後の決まりが当てはまります。表示するカタログが、まだ公開前のことがあるためです。

これらの検査はほかのマシンを締め出すものではありません。`--host 0.0.0.0`（またはネットワークのアドレス）で起動すると、サーバーに届く人は誰でも、
カタログのページにできることができます。信頼できるネットワークでだけ使ってください。

**Storybook との違い**: `insecureIframeMessaging` は受け付けますが、何もしません。カタログの UI とキャンバスは常に同じ
オリジンにあり、ほかのオリジンからのメッセージを無視します。[合成したカタログ](../sharing/composition.md)はメッセージをやり取りせずに
表示します。

## ストーリーインデクサー {#story-indexers}

インデクサーは、パスが `test` に一致するファイルを読み、サイドバーの項目を返す関数です。CSF ではないファイルをストーリーに
したいときに追加します。対象のファイルは `stories` にも一致する必要があります。`experimental_indexers` は、それまでの
インデクサー（組み込みのもの、続いてアドオンのプリセットのもの）を受け取ります。返したリストのうち、`test` がファイルに
一致する最初のインデクサーがそのファイルを読みます。

```ts file=soroe.config.ts project=indexers
import { defineConfig, type Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (fileName, { makeTitle }) => {
    const found: Record<string, string> = await Bun.file(fileName).json();
    return Object.keys(found).map((exportName) => ({
      type: 'story',
      exportName,
      // A title of your own goes through makeTitle() too, which adds the `titlePrefix`
      title: makeTitle(),
      tags: ['labels'],
    }));
  },
};

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'src/**/*.labels.json'],
  experimental_indexers: (existing) => [...existing, labels],
});
```

インデックスは、サイドバーに並べる項目の一覧にすぎません。ストーリーを表示するとき、キャンバスはそのファイルをインポートして、エクスポート `exportName` を
描画します。そのため、ファイルは CSF モジュールになる必要があります。CSF として読み込む
[Bun プラグイン](https://bun.com/docs/bundler/plugins)を書き、`bunfig.toml` に並べてください。項目の `importPath` で、別の
場所を指すこともできます。別のファイルか、自分のプラグインが解決する `virtual:` モジュールです。

```ts file=src/components/labelsPlugin.ts project=indexers
import type { BunPlugin } from 'bun';

const labelsPlugin: BunPlugin = {
  name: 'labels',
  setup(build) {
    build.onLoad({ filter: /\.labels\.json$/ }, async ({ path }) => {
      const found: Record<string, string> = await Bun.file(path).json();
      const stories = Object.entries(found).map(
        ([name, text]) => `export const ${name} = { args: { label: ${JSON.stringify(text)} } };`,
      );
      return {
        loader: 'js',
        contents: `import { Button } from './Button';
export default { component: Button };
${stories.join('\n')}`,
      };
    });
  },
};

export default labelsPlugin;
```

項目には `exportName` を書きます。Storybook と同じく、`name`、`title`、`metaId`、`tags`、`metaTags`（ドキュメントページのタグ）、
`importPath` も付けられます。

## Storybook の `main.ts` との比較 {#compared-with-storybooks-maints}

| Storybook                                                           | Soroe                                                                                                                                   |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `stories`（`{ directory, files, titlePrefix }` オブジェクトを含む） | `stories`                                                                                                                               |
| `framework`                                                         | React、Preact、Vue、Svelte、Angular、Web Components、HTML のパッケージは同じ。Next.js、SvelteKit、TanStack はフレームワークのプリセット |
| `security`                                                          | 同じ（`insecureIframeMessaging` は効果なし: [セキュリティ](#security)）                                                                 |
| `staticDirs`                                                        | `staticDirs`                                                                                                                            |
| `previewHead`、`previewBody`、`managerHead`                         | 同じ                                                                                                                                    |
| `docs`（`defaultName`、`docsMode`）、`build.test`、`logLevel`       | 同じ                                                                                                                                    |
| `env`                                                               | `env`（ほかの式には `define`）                                                                                                          |
| `typescript.reactDocgen: false`                                     | `typescript.reactDocgen: false`（ほかの `typescript` オプションは無視される）                                                           |
| `viteFinal`、ビルダーのオプションの `viteConfigPath`                | 同じ（[Vite を使うプロジェクト](../configure/vite.md)）                                                                                 |
| `webpackFinal`、`swc`、`babel`、`core.builder`                      | 不要。TypeScript は Bun がコンパイルし、バンドラーのプラグインは `bunfig.toml` に書く                                                   |
| `experimental_indexers`                                             | 同じ                                                                                                                                    |
| `core.disableTelemetry`                                             | 不要。何も収集しない                                                                                                                    |

**未対応**: アドオンのプリセットは `previewHead`・`previewBody`・`managerHead` に追加できません（関数には空文字列が
渡されます）。

<!-- translated from: 7fa4c3a7acf4 -->
