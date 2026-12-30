# 設定

プロジェクトは最大 3 つのファイルで設定します。どれも省略できます。

| ファイル               | 動く場所                               | 内容                                                                     | Storybook で対応するもの |
| ---------------------- | -------------------------------------- | ------------------------------------------------------------------------ | ------------------------ |
| `soroe.config.ts`      | Bun（カタログの起動時とビルド時）      | ストーリーの場所、レンダラー、アドオン、機能、refs、ビルドのオプション   | `.storybook/main.ts`     |
| `.soroe/preview.ts(x)` | キャンバス（すべてのストーリーに適用） | parameters、デコレーター、globals、ローダー、グローバル CSS のインポート | `.storybook/preview.ts`  |
| `.soroe/manager.ts`    | カタログの UI                          | UI のオプションとテーマ（`addons.setConfig`）                            | `.storybook/manager.ts`  |

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  addons: ['@soroe/soroe/addons/themes'],
  outDir: 'dist/catalog',
});
```

`.soroe/preview.tsx` の代わりに、プロジェクトのルートの `catalog.preview.ts(x)` か、設定の `preview` で指定したパスも
使えます。[メイン設定のリファレンス](../api/main-config.md)にすべてのオプションが、
[プレビューのリファレンス](../api/preview.md)にプレビューファイルのすべてのエクスポートがあります。

## バンドラーのプラグイン: `bunfig.toml` {#bundler-plugins-bunfigtoml}

Bun の開発サーバーはバンドラーのプラグインを `bunfig.toml` からしか読みません。そのため、`.vue` や `.svelte` ファイル、
Tailwind CSS、メタフレームワークのプラグインはここに書きます。`soroe build` も同じリストを読むので、設定は 1 か所で済みます。

```toml file=bunfig.toml
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

デフォルトエクスポートが Bun プラグインであるモジュールなら、どれでも使えます。パスはプロジェクトのフォルダから解決されます。
`soroe dev` は、プロジェクトのプラグインに Soroe のプラグイン（変更の反映、モジュールのモック）を加えた `bunfig.toml` を生成し、それを
使って起動し直します。どのフォルダからでも起動でき、元の `bunfig.toml` は変更されません。

`vite.config.*` のあるプロジェクトでは、Vite のプラグインをそのまま使えます。[Vite を使うプロジェクト](./vite.md)を参照してください。

## 項目 {#topics}

- [スタイルと CSS](./styling-and-css.md)
- [画像・フォント・アセット](./images-and-assets.md)
- [環境変数](./environment-variables.md)
- [Vite を使うプロジェクト](./vite.md)
- [ストーリーのレイアウトと描画](./story-layout.md)
- [サイドバーと URL](./sidebar-and-urls.md)
- [機能と動作](./features-and-behavior.md)
- [テーマ](./theming.md)
- [ESLint プラグイン](./integration/eslint-plugin.md)

<!-- translated from: 6e1b6ef77279 -->
