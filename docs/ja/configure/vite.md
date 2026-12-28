# Vite を使うプロジェクト

_0.1.0-alpha.5 より後に追加（[新着情報](../whats-new.md)）。_

Vite でビルドしたり、Vitest でテストしたりしているアプリなら、同じ設定をもう一度書く必要はありません。`soroe.config.ts` の
隣に `vite.config.*` があれば、`soroe dev`、`soroe build`、`soroe test` がそれを読み、ストーリーでもアプリと同じ設定を使います。

| Vite の設定やコード                                                             | カタログでの扱い                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `resolve.alias`、`resolve.tsconfigPaths`                                        | 同じエイリアスを、スクリプトでもスタイルシートでも使える                                               |
| `define`、`.env` ファイル、`envDir`、`envPrefix`、`import.meta.env`             | 同じ値になる。モードは `soroe dev` では `development`、`soroe build` と `soroe test` では `production` |
| `plugins`                                                                       | `resolveId`、`load`、`transform` のフックを Vite と同じ順に実行する                                    |
| `css.preprocessorOptions`、`css.postcss`、`css.modules.localsConvention`        | 同じ                                                                                                   |
| `publicDir`                                                                     | `staticDirs` を指定していなければ、配信とコピーの対象になる                                            |
| `server.proxy`                                                                  | `soroe dev` が同じリクエストを転送する。WebSocket も含む                                               |
| `server.headers`                                                                | `soroe dev` のページと静的ファイルに付けて送る                                                         |
| `build.sourcemap`、`build.minify: false`                                        | `soroe build` に反映される                                                                             |
| JSX の読み込み元（`oxc.jsx.importSource`、`esbuild.jsxImportSource`）           | 同じ                                                                                                   |
| `import.meta.glob()`、変数を含む動的インポート、`new URL('…', import.meta.url)` | Vite と同じように動く                                                                                  |
| `?raw`、`?url`、`?inline`、`?no-inline`、`?worker`、`?sharedworker`             | Vite と同じように動く                                                                                  |

設定に `@vitejs/plugin-vue` か `@sveltejs/vite-plugin-svelte` があれば、`.vue` や `.svelte` ファイルのために `bunfig.toml` を
書く必要はありません。Tailwind CSS は `@tailwindcss/vite` のまま使えます。

設定に React Router のプラグイン（`reactRouter()`）があれば、ルートモジュールをストーリーで使えます。
[React Router](../get-started/frameworks/react-router.md) を参照してください。TanStack Router と TanStack Start については
[TanStack](../get-started/frameworks/tanstack-react.md) を参照してください。

Vite そのものは動きません。Soroe は、プロジェクトに入っている Vite（5、6、8 で確認済み）を使って設定を読み、ファイルは Bun が
まとめます。小さなプロジェクトでは、設定を読むために起動が 0.1〜0.2 秒長くなります。

## カタログだけの設定 {#for-the-catalog-only}

`viteFinal` は Storybook と同じく、プロジェクトの Vite の設定を受け取り、カタログで使う設定を返します。Vite が入っていれば、
`vite.config.*` がなくても使えます。

```ts nocheck
import { fileURLToPath } from 'node:url';

import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  viteFinal: (config, { configType }) => ({
    ...config,
    define: { ...config.define, __IN_CATALOG__: 'true' },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }),
});
```

`viteConfigPath` には、別の場所にある設定ファイルのパスを書きます。`viteConfigPath: false` にすると、設定を読みません。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ viteConfigPath: false });
```

`soroe.config.ts` に書いた設定（`define`、`staticDirs`）は、Vite の設定より優先されます。

## Vitest {#vitest}

`@soroe/soroe/vitest` を使うと、ストーリーを手元の Vitest のテストとして実行できます。[Vitest と bun test](../writing-tests/integrations/vitest.md)
を参照してください。この場合はすべての処理を Vite が行うので、どのプラグインも使えます。

## 使えないもの {#what-does-not-work}

- **Vite がまとめ終えたファイルを扱うプラグイン**（`renderChunk`、`generateBundle`、`emitFile`、`transformIndexHtml`）と、Vite の
  開発サーバーが必要なプラグイン（`configureServer`、`handleHotUpdate`）。UnoCSS と StyleX では、それぞれの PostCSS プラグインを使ってください。
- **`server` と `build` のそのほかの設定、`optimizeDeps`、`ssr`、`worker`** は無視されます。カタログは Storybook と同じく、アプリとは
  別のサイトです。ポート、ホスト、HTTPS は [CLI](../api/cli.md)（`--port`、`--host`、`--https`）で、出力先のフォルダは `--out` で決まります。
  そのため `server.port`、`server.host`、`server.https`、`server.open`、`server.cors`、`build.outDir`、`build.target`、`build.rollupOptions` は
  読みません。
- **Vite のプロキシそのものを操作する関数のオプション**（`configure`、`bypass`、`selfHandleResponse`）は、警告を出して無視します。`target`、
  `changeOrigin`、`rewrite`、`headers`、`secure`、`ws` は使えます。動いているバックエンドに頼れないストーリーでは、
  [リクエストをモック](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)してください。
- **`node_modules` のパッケージ**はプラグインに渡しません。ただし、エイリアスと、プラグインが生成するモジュールは使えます。
- **フレームワークのプラグイン**（React Router、TanStack Start、Remix、Astro）は除外します。サーバーを含むアプリ全体をビルドするプラグインだからです。
  React Router、TanStack、SvelteKit、Next.js、Nuxt、Astro には[専用の対応](../get-started/frameworks/index.md)があります。Remix にはありません。
- **ライブラリの型定義を書き出すプラグイン**（`vite-plugin-dts`、`unplugin-dts`）は除外します。型定義は Vite のバンドルと一緒に書き出されますが、
  Soroe はそのバンドルを作りません。動かすと、ビルドのたびにプロジェクト全体の型を検査することになります。
- **`bun test`** は Vite の設定を読みません。Vitest と `soroe test` は読みます。
- `css.modules` の `localsConvention` 以外の設定、WebAssembly の `?init`、Vite だけが知っているエイリアスで指定した
  [モジュールのモック](../writing-stories/mocking-data-and-modules/mocking-modules.md)。

Vite の設定を変えたら、開発サーバーを起動し直してください。`import.meta.glob()` に一致するファイルを新しく足したときは、その glob を
書いたファイルを保存すると表示されます。

<!-- translated from: 9532ac5c6770 -->
