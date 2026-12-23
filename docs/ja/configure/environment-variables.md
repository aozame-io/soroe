# 環境変数

キャンバスのコードはブラウザーで動くので、`process.env` はありません。Storybook と同じく、名前が `STORYBOOK_` で始まる変数
（シェルか `.env` ファイルのもの）は、ストーリーから `process.env.STORYBOOK_NAME` として読めます。`env` オプションで、
ほかの変数も読めるようにできます。

```ts file=soroe.config.ts project=env
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  env: (env) => ({ ...env, API_URL: process.env['API_URL'] ?? 'https://api.example.com' }),
});
```

`env` には名前と値のオブジェクトも渡せます。`process.env` 以外の式は `soroe.config.ts` の `define` で置き換えます。値はコードとして
挿入されるので、文字列は JSON にしてください。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  define: {
    'process.env.API_URL': JSON.stringify(process.env['API_URL'] ?? 'https://api.example.com'),
    'import.meta.env.FEATURE_FLAGS': JSON.stringify('search,checkout'),
  },
});
```

設定ファイルは Bun で動きます。Bun は `.env` ファイルを読み込むので、`.env`、`.env.local`、シェルの値を設定ファイルの中で使えます。
`process.env.NODE_ENV` は自動で設定されます。開発サーバーでは `development`、ビルドでは `production` です。

フレームワークのプリセットもそれぞれの公開用の変数を同じように渡します。[Next.js](../get-started/frameworks/nextjs.md) は
`NEXT_PUBLIC_*`、[Astro](../get-started/frameworks/astro.md) は `PUBLIC_*`、
[SvelteKit](../get-started/frameworks/sveltekit.md) は `$env/*/public` です。

Vite の設定があるプロジェクトでは、`import.meta.env` と Vite の `define` が、開発サーバーでも Vite と同じ値になります
（[Vite を使うプロジェクト](./vite.md)）。

`define` の値はビルドした JavaScript に含まれるので、公開してよい値だけを書いてください。

開発サーバーでは、`soroe.config.ts` の `define` をバンドラーに渡さず、`process.env.NAME` と単純な名前（`__APP_VERSION__`）は
実行時に設定します。`import.meta.env.NAME` のようなほかの式は、ビルドしたときだけ置き換わります。

<!-- translated from: bb5dfd8f2ab8 -->
