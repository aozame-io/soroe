# インストール

Soroe を開発用の依存パッケージとして追加し、最初のファイルを作ります。

```sh
bun add -d @soroe/soroe
bunx soroe init
```

`init` は次のファイルを書き出します。すでにあるファイルには触れません。

| ファイル                          | 役割                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `soroe.config.ts`                 | ストーリーの場所、使うレンダラー、カタログのタイトル、サイドバーの並び順（[リファレンス](../api/main-config.md)）              |
| `.soroe/preview.ts`               | すべてのストーリーで共有する設定: parameters、デコレーター、グローバル CSS（[リファレンス](../api/preview.md)）                |
| `src/stories/Example.stories.tsx` | 2 つのストーリーを持つ例のボタン。レンダラーに合わせて書きます（Vue、Svelte、Lit、Angular、Astro、プレーンな HTML では `.ts`） |
| `src/stories/Button.vue`          | 例のコンポーネント。コンポーネントを別のファイルに書くレンダラーだけです（`Button.svelte`、`Button.astro`）                    |
| `bunfig.toml`                     | コンポーネントのファイルをコンパイルするプラグイン。Vue、Svelte、Angular と、下のフレームワークだけです                        |

レンダラーは `package.json` から選びます。React（`react` と `react-dom`）、Preact、Vue、Svelte、Lit、Angular、hono のうち、依存パッケージで
最初に見つかったものを使い、どれも無ければプレーンな HTML にします。別のレンダラーを使うには、設定ファイルで `renderer` を指定します
（[フレームワーク](./frameworks/index.md)）。

Next.js、Nuxt、SvelteKit、Astro のプロジェクト（依存パッケージに `next`、`nuxt`、`@sveltejs/kit`、`astro` のどれかがある）では、
`init` が設定に `renderer` の代わりにフレームワークのプリセットを書きます（[フレームワーク](./frameworks/index.md#meta-frameworks)）。

プロジェクトにすでにある `bunfig.toml` は書き換えず、足す行を表示します。Vue や Svelte のプロジェクトで、`vite.config.*` に
コンポーネント用の Vite のプラグインがあれば、Soroe がそこからプラグインを読むので `bunfig.toml` は書きません
（[Vite を使うプロジェクト](../configure/vite.md)）。

素の `tsc` は `.vue`、`.svelte`、`.astro` のインポートの型を知らないので、例のストーリーでエラーを出します。足す宣言は
フレームワークのページにあります（[Vue](./frameworks/vue.md)、[Svelte](./frameworks/svelte.md)、
[Astro](./frameworks/astro.md)）。`vue-tsc` と `svelte-check` なら、何も足さずに済みます。

## パッケージ {#packages}

| npm のパッケージ                                                             | 用途                                                                             |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`@soroe/soroe`](https://www.npmjs.com/package/@soroe/soroe)                 | カタログと `soroe` コマンド                                                      |
| [`@soroe/addon-a11y`](https://www.npmjs.com/package/@soroe/addon-a11y)       | axe-core による[アクセシビリティ検査](../writing-tests/accessibility-testing.md) |
| [`@soroe/addon-mdx`](https://www.npmjs.com/package/@soroe/addon-mdx)         | [MDX のページ](../writing-docs/mdx.md)                                           |
| [`@soroe/eslint-plugin`](https://www.npmjs.com/package/@soroe/eslint-plugin) | ストーリーファイルの [lint ルール](../configure/integration/eslint-plugin.md)    |

必須なのは最初の 1 つだけです。どれも毎回同じバージョンでリリースされるので、バージョンを揃えてください。1.0 までは、
0.2.0 のようなマイナーバージョンで動作が変わることがあります。各リリースで増えた機能と変わった動作は[新着情報](../whats-new.md)に
まとめています。

### プレリリース {#pre-releases}

正式版になる前のバージョンは専用のタグで公開され、既定のバージョンを置き換えることはありません。プレリリースはいつもあるとは限りません。
`bun info @soroe/soroe dist-tags` で今あるタグを確認できます。次の変更を早めに試すには、次のどれかを入れます。

```sh
bun add -d @soroe/soroe@rc      # release candidate: expected to become the next release unchanged
bun add -d @soroe/soroe@beta    # feature complete, still being tested
bun add -d @soroe/soroe@alpha   # work in progress: APIs may still change
```

アドオンと lint プラグインも同じタグにしてください（`@soroe/soroe@beta` なら `@soroe/addon-mdx@beta`）。

## カタログを起動する {#start-the-catalog}

```sh
bunx soroe dev
```

開発サーバーは <http://localhost:6006> で待ち受けます。ストーリーファイルを追加・変更・削除すると、再読み込みせずに
カタログが更新されます。`-p` で別のポートを選び、`--open` でブラウザーを開きます。

どこにでも置ける静的サイトを作るには、次のコマンドを使います。

```sh
bunx soroe build     # writes catalog-static/
bunx soroe preview   # serves catalog-static/ to check it
```

ホスティングは[公開](../sharing/publish.md)、すべてのコマンドとオプションは [CLI リファレンス](../api/cli.md)を見てください。

## Bun を使わない場合 {#without-bun}

Soroe はどのパッケージマネージャーでも入れられます。`soroe` コマンドは小さな Node.js のスクリプトで、見つけた Bun で
カタログを動かします。

```sh
npm i -D @soroe/soroe    && npx soroe dev
pnpm add -D @soroe/soroe && pnpm exec soroe dev
yarn add -D @soroe/soroe && yarn soroe dev
```

Bun は次の順で探します。`SOROE_BUN` のパス、このスクリプトを起動した Bun、`PATH` にある Bun 1.5.0 以降、自分で入れた
`@oven/bun-<os>-<cpu>` か `bun` のパッケージ、最後に npm（`npm pack`）で 1 回だけダウンロードして `~/.cache/soroe` に置いた
もの（場所は `SOROE_CACHE_DIR` で変えられます）。ダウンロードするバージョンは固定で、sha512 のハッシュで確かめます。
`SOROE_DEBUG=1` を設定すると、どの Bun を選んだかを表示します。

Bun のバイナリは任意の peer dependency なので、どのパッケージマネージャーも自動では入れません。すでに Bun があるプロジェクトが、
使わない 80 MB をダウンロードすることはありません。インストールスクリプトも無いので、pnpm に許可を求められることもありません。

- オフラインのマシンでは `PATH` に Bun を置くか、開発用の依存パッケージに `@oven/bun-<os>-<cpu>` を追加してください。
- Yarn Plug'n'Play には対応していません（Bun は zip ファイルの中のパッケージを読めません）。`.yarnrc.yml` に
  `nodeLinker: node-modules` を設定してください。

## 既存の Storybook プロジェクトに追加する {#add-it-to-an-existing-storybook-project}

Soroe は同じストーリーファイルを読みます。`stories` をそこに向け、`.storybook/preview.ts` の内容を `.soroe/preview.ts` に移し、
インポートを書き換えてください。すべての手順は[移行ガイド](../migration.md)にあります。

<!-- translated from: 6d96f4d60c03 -->
