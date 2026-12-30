# よくある質問

## Bun は必要ですか？ {#do-i-need-bun}

カタログは Bun 1.5.0 以降で動きますが、自分で入れる必要はありません。npm・pnpm・Yarn で入れた場合、`soroe` コマンドは
見つかった Bun を使うか、1 回だけダウンロードします（[インストール](./get-started/install.md#without-bun)）。

## `npx soroe` や、ドキュメントにある機能が動かないのはなぜですか？ {#why-does-npx-soroe-or-a-documented-feature-not-work}

パッケージ名は `@soroe/soroe` で、`soroe` はコマンドの名前です。先にパッケージを入れてから、そのプロジェクトで
`bunx soroe` か `npx soroe` を実行してください。

コマンドは動くのにオプションが認識されないときは、使っているバージョンより新しい機能の説明を読んでいるのかもしれません。
[新着情報](./whats-new.md)を見てください。

## なぜ速いのですか？ {#why-is-it-fast}

解析・バンドル・配信はすべて Bun がネイティブで処理し、ストーリーファイルは実行せずにインデックスします。開発サーバーは
変更したファイルだけをビルドし直し、カタログの UI も小さく作っています。小さなカタログの静的ビルドは
1 秒もかかりません（[計測結果](../../README.md#speed)）。

## Storybook のストーリーを使えますか？ {#can-i-use-my-storybook-stories}

使えます。CSF 3、CSF 2 の関数ストーリー、CSF Factories が同じ id と URL で動きます。
[Storybook から移行する](./migration.md)を見てください。

## どの UI ライブラリに対応していますか？ {#which-ui-libraries-are-supported}

React、Preact、Vue 3、Svelte 5、Lit、Angular、hono/jsx、プレーンな HTML と Web Components、さらに Next.js・Nuxt・SvelteKit・Astro・React Router・TanStack Start の
プロジェクトに対応しています（[フレームワーク](./get-started/frameworks/index.md)）。ほかのライブラリは
[独自のレンダラー](./api/renderer.md)で追加できます。

## props にコントロールが付かないのはなぜですか？ {#why-does-a-prop-have-no-control}

コントロールは arg の値、`argTypes`、meta の `component` の型から決まります。props を読み取れないとき
（[読み取るもの](./writing-docs/autodocs.md#docgen)）は、`args` で値を渡すか、`argTypes` に書いてください
（[コントロール](./essentials/controls.md)）。関数の行には、値を選ぶコントロールの代わりに [JavaScript を書く欄](./essentials/controls.md#writing-javascript-for-a-function)があります。

## ストーリーがサイドバーに出ません {#my-story-does-not-appear-in-the-sidebar}

ファイルが設定の `stories` に一致しているか、エクスポートが `excludeStories` で除かれていないか、`!dev` や
`hideFromSidebar` を設定したタグが付いていないかを確かめてください。`title` には、計算した値ではなく普通の文字列を
書く必要があります。

## Vue や Svelte のファイルがコンパイルされません {#a-vue-or-svelte-file-does-not-compile}

ビルドが `no plugin compiles .vue files`（または `.svelte`）で止まるなら、コンパイルするプラグインが設定されていません。プロジェクトのフォルダの `bunfig.toml` に、プラグイン `@soroe/soroe/plugins/vue` か `@soroe/soroe/plugins/svelte` を
追加してください（[Vue](./get-started/frameworks/vue.md)、[Svelte](./get-started/frameworks/svelte.md)）。新しいプロジェクトでは `soroe init` がこのファイルを書き出します。

## 利用状況を収集していますか？ {#does-soroe-collect-telemetry}

いいえ。どこにも何も送りません。

## カタログの UI を翻訳できますか？ {#can-the-catalog-ui-be-translated}

UI は英語・日本語・簡体字中国語に対応していて、ブラウザーの言語に合わせて表示されます。
[言語](./configure/features-and-behavior.md#language)を見てください。ストーリー自体のロケールは
[i18n アドオン](./addons/bundled/i18n.md)で切り替えられます。

## 不具合はどこに報告すればよいですか？ {#how-do-i-report-a-bug}

[GitHub の issue](https://github.com/aozame-io/soroe/issues/new/choose) で報告してください。日本語でも英語でも
かまいません。機能の要望や、Storybook との違いも受け付けています。Soroe は当面 1 人で開発しているため、プルリクエストは
まだ受け付けていません。

セキュリティの問題は issue に書かず、[SECURITY.md](../../SECURITY.md) に書いた方法で、非公開で報告してください。

<!-- translated from: 369d86abf216 -->
