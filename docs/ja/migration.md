# Storybook から移行する

Soroe は Component Story Format のファイルを読み、Storybook と同じストーリーの id を使い、同じ API を Soroe のモジュール名で
提供します。Storybook のプロジェクトを移す作業のほとんどは、2 つの設定ファイルの移動とインポートの書き換えです。

## 1. インストールし、ストーリーはそのまま使う {#1-install-and-keep-your-stories-where-they-are}

```sh
bun add -d @soroe/soroe
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  // The globs from .storybook/main.ts
  stories: ['src/**/*.mdx', 'src/**/*.stories.{ts,tsx}'],
  renderer: 'react',
});
```

`stories` は、先頭の `../` を外してそのまま写します（パスは `.storybook` からではなく、プロジェクトのルートからの相対パスです）。
`@(ts|tsx)`、`!(*.internal)`、`{ directory, files, titlePrefix }` の項目は Storybook と同じように動き、MDX ファイルは `stories` に
残しても `docs` に移しても構いません。メタフレームワークでは、`renderer` を設定する代わりにプリセットをスプレッドします
（[フレームワーク](./get-started/frameworks/index.md)）。

## 2. 設定ファイルを移す {#2-move-the-config-files}

| Storybook                      | Soroe                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`           | `soroe.config.ts`（[オプション](./api/main-config.md#compared-with-storybooks-maints)）                                                                                                                                                                                                                                                                                     |
| `.storybook/preview.ts(x)`     | `.soroe/preview.ts(x)`。インポート以外はそのまま。`preview.js` や `preview.jsx` は名前を変える（見つかるのは `.ts` と `.tsx` だけ）                                                                                                                                                                                                                                         |
| `.storybook/manager.ts`        | `.soroe/manager.ts`。`addons.setConfig` を呼ぶだけのもの（`storybook/theming` の `themes` を含む）はそのまま動く                                                                                                                                                                                                                                                            |
| `.storybook/preview-head.html` | 設定の `previewHead`                                                                                                                                                                                                                                                                                                                                                        |
| `staticDirs: ['public']`       | `staticDirs: ['public']`（`public/` は自動で使われるので、書かなくてもよい）                                                                                                                                                                                                                                                                                                |
| `viteFinal` / `webpackFinal`   | `viteFinal`。`vite.config.*` も読む（[Vite を使うプロジェクト](./configure/vite.md)）。webpack の場合は `bunfig.toml` の Bun プラグイン（[設定](./configure/index.md#bundler-plugins-bunfigtoml)）。`resolve.alias` は tsconfig の `paths` に書く。Bun 1.5 では、プラグインが解決したファイルに、そのフォルダの tsconfig（`experimentalDecorators` など）が適用されないため |

Storybook 11 で新しく作ったプロジェクトは、プレビューを [`definePreview`](./writing-stories/csf-factories.md) で書き、
その中にアドオンを並べています。`addonA11y()` と `addonDocs()` は消してください。Soroe のアドオンは `soroe.config.ts` の `addons` で
有効になります。ストーリーファイルもプレビューをインポートしているので、そのパスも `../../.storybook/preview` から
`../../.soroe/preview` に変えます。

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

export default definePreview({
  // was: addons: [addonA11y(), addonDocs()]
  parameters: { controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } } },
});
```

## 3. インポートを書き換える {#3-rewrite-imports}

| Storybook                                                                                      | Soroe                                                                        |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `@storybook/react`（`Meta`、`StoryObj`、`Preview`、`definePreview`）、`@storybook/<framework>` | `@soroe/soroe`                                                               |
| Svelte と SvelteKit のプロジェクトの `defineMeta`、`definePreview`                             | `@soroe/soroe/svelte`                                                        |
| `storybook/test`                                                                               | `@soroe/soroe/test`                                                          |
| `storybook/actions`（`action`、`actions`）                                                     | `@soroe/soroe/actions`                                                       |
| `storybook/preview-api`                                                                        | `@soroe/soroe/preview-api`                                                   |
| `storybook/manager-api`                                                                        | `@soroe/soroe/manager`                                                       |
| `storybook/theming`                                                                            | `@soroe/soroe/theming`                                                       |
| `storybook/viewport`（`INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`）                               | `@soroe/soroe/viewport`                                                      |
| `storybook/highlight`                                                                          | `@soroe/soroe/highlight`                                                     |
| `storybook/internal/core-events`                                                               | `@soroe/soroe/core-events`                                                   |
| `@storybook/addon-docs/blocks`                                                                 | `@soroe/soroe/blocks`（MDX のページは Storybook のインポートのままでもよい） |
| `@storybook/addon-themes`                                                                      | `@soroe/soroe/addons/themes`                                                 |
| `@storybook/addon-links`                                                                       | `@soroe/soroe/addons/links`                                                  |
| `storybook-dark-mode`                                                                          | `@soroe/soroe/addons/dark-mode`                                              |
| `storybook-addon-remix-react-router`                                                           | `@soroe/soroe/addons/react-router`                                           |
| `@storybook/nextjs-vite/navigation.mock` などのモック                                          | `@soroe/soroe/nextjs/navigation.mock`                                        |
| `storybook-react-i18next`                                                                      | `@soroe/soroe/addons/react-i18next`                                          |
| `storybook-addon-rtl`                                                                          | `@soroe/soroe/addons/rtl`                                                    |
| `msw-storybook-addon`、`msw-storybook-addon/csf3`                                              | `@soroe/soroe/addons/msw`、`@soroe/soroe/addons/msw/csf3`                    |

`from '@storybook/react'` と `from 'storybook/test'` を検索して置き換えれば、ほとんどのファイルの書き換えは終わります。

`eslint-plugin-storybook` を使っているなら、[`@soroe/eslint-plugin`](./configure/integration/eslint-plugin.md) に替えてください。
同じルールが `@soroe/` の下にあります。`no-renderer-packages` ルールは残っている `@storybook/<renderer>` のインポートを
見つけます。

## 4. アドオン {#4-addons}

`addons` のリストはそのままで構いません。次の表の名前はパッケージを入れなくても認識します
（[Storybook のアドオン名](./addons/index.md#storybook-addon-names)）。

| Storybook のアドオン                                                                                 | Soroe                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Essentials（actions、backgrounds、controls、highlight、measure、outline、toolbars、viewport）        | 組み込み（[基本機能](./essentials/index.md)）                                                                                                                               |
| `@storybook/addon-a11y`                                                                              | `@soroe/addon-a11y` を入れる（[アクセシビリティテスト](./writing-tests/accessibility-testing.md)）                                                                          |
| インタラクション                                                                                     | 組み込み                                                                                                                                                                    |
| `@storybook/addon-docs`                                                                              | 組み込み。MDX のページには `@soroe/addon-mdx` が必要（[MDX](./writing-docs/mdx.md)）                                                                                        |
| `@storybook/addon-vitest`                                                                            | `@soroe/soroe/vitest` か `soroe test`                                                                                                                                       |
| `@storybook/addon-coverage`                                                                          | 組み込み: `soroe test --coverage`（[テストカバレッジ](./writing-tests/test-coverage.md)）                                                                                   |
| テーマ、リンク、疑似状態、デザイン、i18n、タグバッジ、ダークモード、React Router、react-i18next、RTL | [同梱のアドオン](./addons/index.md#bundled-addons)                                                                                                                          |
| `msw-storybook-addon`                                                                                | 同梱。必要なのは `msw` だけ。入れてあるパッケージもそのまま動く（[ネットワークリクエストのモック](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)） |
| ほかの React のアドオン                                                                              | [互換モード](./addons/storybook-addons.md)で使うか、移植する（[アドオンを書く](./addons/writing-addons.md)）                                                                |
| `@chromatic-com/storybook`                                                                           | 対応するものは無い。`parameters.chromatic` も読む[ビジュアルテスト](./writing-tests/visual-testing.md)を使う                                                                |

ストーリーを Vitest で動かしているなら、Vitest の設定に Storybook のプラグインが書いてあります。
[Soroe のプラグイン](./writing-tests/integrations/vitest.md)に置き換えてください。Soroe は `vite.config.*` も読むため、
このファイルが削除済みのパッケージをインポートしていると、カタログが起動しません。

```diff
-import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
+import { soroeTest } from '@soroe/soroe/vitest';

-plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
+plugins: [soroeTest()],
```

## 5. 違いを確かめる {#5-check-the-differences}

- **props の型は Soroe 独自の [docgen](./writing-docs/autodocs.md#docgen) が読みます**。TypeScript の型検査は使わないので、
  ジェネリクスと条件型は名前で表示し、パッケージから受け継いだ props は省きます。それらの説明が必要なら `argTypes` に書いてください。
- `title`、`tags`、`name`、`id`、`includeStories` / `excludeStories` はリテラルで書く必要があります。ストーリーファイルを
  実行せずにインデックスするためです。
- カタログの UI は Storybook の既定のテーマと同じく、OS のライト／ダークの設定に従います。
- Storybook 9 以降と同じく、ストーリーでは `@soroe/soroe/test` の `fn` を使い、play 関数では必ず `await expect(...)` と
  書いてください。

まだ使えない機能は各ページの最後に書いてあり、[互換性の表](../STORYBOOK-PARITY.md)（日本語）にまとめてあります。

## 6. 両方を並べて使う {#6-run-both-side-by-side}

Storybook との互換を保ったままストーリーで変えるのは、インポートのパスだけです。移行の間は、同じファイルを両方のツールで
使い続けられます。型だけのインポート（`import type { Meta } from '@storybook/react-vite'`）はそのままで構いません。互換プラグインが、
`storybook/test` や `storybook/preview-api` などの Storybook のモジュールを Soroe のものに対応付けます。プレビューファイルが
レンダラーのパッケージから呼ぶ関数も対応付けます。`definePreview` と、`@storybook/vue3` の `setup` と、`@storybook/web-components` の
`setCustomElementsManifest` です（それぞれの `-vite` のパッケージも同じです）。`@storybook/angular` のデコレーター
（`moduleMetadata`、`applicationConfig`、`componentWrapperDecorator`、`argsToTemplate`）を import するストーリーの
ファイルも同じように動きます（[Angular](./get-started/frameworks/angular.md)）。

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

プレビューを移すまでは、Storybook のプレビューがエクスポートするものを Soroe のプレビューからそのまま渡します。

```ts nocheck
// .soroe/preview.ts
export { default } from '../.storybook/preview';
```

React が入っていれば、このプラグインにより、ドキュメントページで自分の React の doc blocks、`useOf`、
`parameters.docs.page` / `container` / `components` も使えます
（[Doc blocks](./writing-docs/doc-blocks.md#your-own-blocks-in-react)）。

`webpackFinal` に書いていたエイリアス（`resolve.alias`）は、同じリストに足す小さな Bun プラグインか tsconfig.json の
`paths` に書き換えます。`viteFinal` のエイリアスはそのまま使えます。

## 7. Storybook を取り除く {#7-remove-storybook}

必要なものがカタログにそろったら、`.storybook/` を消し、`bunfig.toml` から互換プラグインを外して、パッケージを削除します。

```sh
bun remove storybook @storybook/react-vite @storybook/addon-docs @storybook/addon-a11y @storybook/addon-vitest
```

`addons` の Storybook の名前は、入れたパッケージの名前（`@soroe/addon-a11y`、`@soroe/addon-mdx`）に変え、組み込みのものは
消してください。元の名前のままでも動きますが、パッケージを削除したあとは lint の `no-uninstalled-addons` ルールが報告します。

<!-- translated from: aac1e25d5fde -->
