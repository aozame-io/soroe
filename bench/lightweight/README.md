# 軽量系の Storybook 代替との比較

soroe を、Storybook と「軽い Storybook 代替」をうたうツールと、**同じカタログ**で比べる。
速さ（ビルド・dev 起動・HMR・インストール）と機能の両方。

- 計測結果: [results/dce0238/RESULTS.md](results/dce0238/RESULTS.md)（2026-12-21、soroe `dce0238`）
- やり直し: `mise run bench:lightweight`（または `bash bench/lightweight/run.sh [ツール名...]`）

## 何を比べたか

| ツール    | 版                                                             | 中身                         | 対象                                           |
| --------- | -------------------------------------------------------------- | ---------------------------- | ---------------------------------------------- |
| soroe     | `dce0238`（`bun pm pack` した tarball を入れる）               | Bun の bundler・dev サーバー | React, Vue（他に Preact/Svelte/Lit/hono/HTML） |
| Storybook | 11.0.7（`@storybook/react-vite` / `vue3-vite` + `addon-docs`） | Vite                         | 多数                                           |
| Ladle     | 5.1.1                                                          | Vite 6                       | React のみ                                     |
| StoryLite | 1.6.1（`@storylite/renderer-react`）                           | Vite 8                       | HTML/WC, React, Preact, Svelte, Vue, Solid     |
| Openstory | 0.1.0                                                          | Vite 7                       | React, Vue, Svelte, Solid                      |
| Histoire  | 1.0.0-beta.7（`@histoire/plugin-vue`）                         | Vite 8                       | Vue（Svelte はプラグイン）                     |

storybun（Bun ベース、`clusterize/storybun`）は npm に無く、この環境から GitHub の tarball も取れなかったので、
機能表だけに入れた（README から）。React Cosmos は fixture 形式で CSF と比べにくいので外した。

### カタログ

`examples/apps/{react,vue}` のショップ管理画面（10 部品・45 ストーリー・テーマのデコレーター・msw のハンドラー）を
全ツールで同じに使う。**play 関数だけは全ツールから外した**（Storybook と soroe と Openstory 以外は動かせないので、
揃えるため）。msw は Ladle だけ組み込みで動く。他は `parameters.msw` が無視され、UserList がエラー表示になる（描画はされる）。

- CSF をそのまま読むツール（soroe・Storybook・Openstory）は、ストーリーのファイルをそのまま渡す。
- Ladle・StoryLite は関数／独自オブジェクトの形、Histoire は `.story.vue` なので、同じ CSF のファイルを読んで
  その形に変える薄いラッパー（`templates/adapters/`）を `gen.ts` が作る。部品のコードとバンドルに入るものは同じ。
- `soroe/test` の `fn` は、Storybook では `storybook/test` に、他では何もしない関数（`templates/stub-soroe`）に向ける。

### 計測

| 項目             | やり方                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| rendered         | 静的ビルドの 45 ストーリーを 1 つずつ headless Chrome で開き、テーマの枠（`.app-root`）の中に中身が出たら OK。**数字は全ツール 45/45 を確かめたうえのもの**                                 |
| build            | 出力とバンドラーのキャッシュ（`node_modules/.vite` など）を消してからの静的ビルド。ツールを交互に 5 周、最初の 1 周は捨てる。中央値                                                         |
| dev: first story | キャッシュを消して dev サーバーを起動 → Button / Primary を開いてボタンが画面に出るまで。3 回の中央値                                                                                       |
| HMR              | Button のソースに属性を足して保存 → 画面に出るまで。3 回 × 3 保存の中央値。フレームを 5 ms ごとに見るので数 ms 遅めに出る（全ツール同じ）                                                   |
| install          | 空のキャッシュ・ロックファイル無しで `npm install --ignore-scripts` と `bun install`。1 回だけ（ネットワークで揺れる）。+packages / +node_modules は、フレームワークと msw だけの基準との差 |

## 結果（4 CPU のクラウドコンテナ、2026-12-21）

### React（45 ストーリー）

|           | build          | dev 起動 → 初表示 | HMR       | 増える node_modules           | npm install（冷） |
| --------- | -------------- | ----------------- | --------- | ----------------------------- | ----------------- |
| **soroe** | **0.18 s**     | **0.66 s**        | **17 ms** | **+2.8 MB / +1 パッケージ** ※ | 7.3 s             |
| StoryLite | 1.36 s（×7.5） | 1.55 s            | 277 ms    | +47.6 MB / +51                | 10.7 s            |
| Openstory | 2.42 s（×13）  | 1.73 s            | 52 ms     | +42.1 MB / +84                | 12.4 s            |
| Ladle     | 4.07 s（×22）  | 2.38 s            | 34 ms     | +58.0 MB / +361               | 18.1 s            |
| Storybook | 4.43 s（×24）  | 4.22 s            | 120 ms    | +106.4 MB / +41               | 15.0 s            |

### Vue（45 ストーリー）

|           | build          | dev 起動 → 初表示 | HMR       | 増える node_modules | npm install（冷） |
| --------- | -------------- | ----------------- | --------- | ------------------- | ----------------- |
| **soroe** | **0.68 s**     | **0.94 s**        | **31 ms** | **+2.8 MB / +1** ※  | 9.7 s             |
| Histoire  | 5.38 s（×7.9） | 6.66 s            | 58 ms     | +161.6 MB / +276    | 27.2 s            |
| Storybook | 6.26 s（×9.2） | 3.92 s            | 63 ms     | +120.3 MB / +116    | 18.0 s            |

全部の数字（出力サイズ、bun install、各回の値）は [RESULTS.md](results/dce0238/RESULTS.md) と同じフォルダの JSON。

### 読み方と注意（ひいき無しで）

- **※ soroe は Bun が要る。** 数字は Bun がある前提（CI で setup-bun 済み・開発機に bun あり）。Bun が無いマシンでは、
  初回の実行時に Bun 本体（約 80 MB、npm 経由・版固定）を一度だけ取ってくる（[docs/get-started/install.md](../../docs/get-started/install.md)）。
  そのぶんを足すと「増える node_modules が一番小さい」とは言えない。
- soroe の npm install は、tarball をローカルのファイルとして入れているので、レジストリからの取得 1 件ぶん有利。
  ほぼ依存ゼロ（同梱）なのが効いている。
- **ビルドの差の大半はバンドラーの差**（Bun.build と Vite/Rolldown）。soroe と Storybook は Docs（autodocs）も作っていて、
  Ladle・StoryLite・Openstory・Histoire はこのカタログでは Docs を作らない。つまり軽量系は「仕事が少ないのに遅い」側。
- soroe の Vue は React の 3.7 倍かかる（0.18 → 0.68 s）。`.vue` を Bun のプラグインで `@vue/compiler-sfc` に通すぶん。
  それでも 2 番手の 8 倍速いが、soroe の中では一番伸びしろがある所。
- StoryLite の HMR（約 280 ms）はほぼ毎回のフル再読み込み相当。静的ビルドの「1 ストーリー 1 ページ」は JavaScript 無しで
  事前描画されるだけで、React のストーリーは `[object Object]` になる（描画チェックはアプリの canvas ルートで行った）。
- Histoire は 1.0 の beta。初回の dev 起動（6.7 s）は依存の事前バンドルが重い。出力も 16 MB と一番大きい。
- install は 1 回きりでネットワークに左右される。順位の傾向（soroe < StoryLite/Openstory < Storybook/Ladle < Histoire）は
  パッケージ数・サイズと一致しているが、秒数そのものは目安。
- ストーリー数を増やしたとき（1k〜50k）の比較は Storybook とだけ別に行った（このリポジトリには入っていない）。
  軽量系との大規模の比較はまだ。

## 機能の比較

記号: ✅ ある / 🟡 一部・制限つき / ❌ 無い。2026-12-21 時点の各ツールの README・パッケージの中身から（soroe は [docs/STORYBOOK-PARITY.md](../../docs/STORYBOOK-PARITY.md)）。

|                                   | soroe                                                                       | Storybook 11               | Ladle 5                               | StoryLite 1.6                                          | Openstory 0.1                                  | Histoire 1.0β                               | storybun                     |
| --------------------------------- | --------------------------------------------------------------------------- | -------------------------- | ------------------------------------- | ------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------- | ---------------------------- |
| 中身                              | Bun                                                                         | Vite / Webpack             | Vite                                  | Vite                                                   | Vite                                           | Vite                                        | Bun                          |
| フレームワーク                    | React, Preact, Vue, Svelte, Lit, hono/jsx, HTML + Next/Nuxt/SvelteKit/Astro | ほぼ全部                   | React のみ                            | HTML/WC, React, Preact, Svelte, Vue, Solid             | React, Vue, Svelte, Solid                      | Vue（Svelte）                               | React                        |
| CSF3 をそのまま読む               | ✅                                                                          | ✅                         | 🟡 関数ストーリーのみ（`.args` 付き） | 🟡 CSF 風（`render` 必須、`parameters.renderer` 必須） | ✅（import を差し替え）                        | ❌ `.story.vue`                             | ❌ 関数の export のみ        |
| args / Controls                   | ✅                                                                          | ✅                         | ✅                                    | ✅                                                     | ✅                                             | 🟡 独自（`state`）                          | ❌                           |
| decorators・globals・ツールバー   | ✅                                                                          | ✅                         | 🟡 Provider のみ                      | ❌ デコレーター無し                                    | ✅                                             | 🟡 setup ファイル                           | 🟡 Wrapper・modes            |
| play 関数・インタラクションテスト | ✅ `soroe test`（Chrome）・bun test・Vitest                                 | ✅ Vitest                  | ❌                                    | ❌                                                     | 🟡 play あり（README）、テストランナーは未確認 | 🟡 独自の `histoire test`（Vitest browser） | ❌                           |
| msw                               | ✅ 本物の `msw-storybook-addon`                                             | ✅                         | ✅ 組み込み                           | ❌                                                     | ❌                                             | ❌                                          | ❌                           |
| a11y                              | ✅ `@soroe/addon-a11y`（axe）                                               | ✅                         | ✅ axe                                | ❌                                                     | ❌ 見当たらず                                  | 🟡 アクセシビリティ検査あり                 | ❌                           |
| Docs（autodocs・MDX・docgen）     | ✅                                                                          | ✅                         | 🟡 MDX ページ                         | 🟡 ホームの Markdown のみ                              | ❌                                             | 🟡 Markdown                                 | 🟡 部品カタログ（CLI）       |
| ビジュアルリグレッション          | ✅ `test --visual`                                                          | 🟡 Chromatic（有料）か自前 | ❌                                    | ❌                                                     | ❌                                             | ✅ `histoire visual`                        | ✅ 中心機能（GitHub Action） |
| Storybook のアドオン              | 🟡 互換モードで一部                                                         | ✅                         | ❌                                    | ❌                                                     | ❌（「アドオン不要」）                         | ❌                                          | ❌                           |
| AI エージェント向け（一覧・MCP）  | ❌（パリティ表で未）                                                        | ✅ マニフェスト・MCP       | ❌                                    | ❌（llms.txt は StoryLite 自身の文書）                 | 🟡 `list`・`inspect`（MCP は 0.1.0 では空）    | ✅ `histoire mcp`・スキル                   | 🟡 `storybun components`     |
| 成熟度                            | 0.0.x（未公開）                                                             | 安定                       | 安定、更新は 2025-11 が最後           | 1.x、活発                                              | 0.1（alpha）                                   | 1.0 beta                                    | npm 未公開                   |

### 見えたこと

1. **速さはどの項目でも soroe が 1 位**。build は軽量系の最速（StoryLite）の約 7.5 倍、Storybook の約 24 倍（React）。
   dev 起動も 2.3〜7 倍速く、HMR も最速。軽量系はどれも Vite の上なので、Vite 版 Storybook との差は 1.1〜3.3 倍しかない
   （Ladle の build は Storybook とほぼ同じ、Vue の Histoire は Storybook より遅い）。「軽量」はおもに機能の少なさと依存の少なさのことで、ビルドの速さではない。
2. **機能の幅は Storybook に次いで soroe**。CSF3 をそのまま読めて play・msw・a11y・Docs・VRT まで揃うのは、軽量系には無い。
   Openstory が CSF 互換で一番近いが、alpha で msw・a11y・Docs が無い。
3. **soroe に足りないのは AI エージェント向けの入口**。Storybook 11（マニフェスト・スキル・MCP）と Histoire（MCP・スキル）が
   動くものを出していて、Openstory（`list`/`inspect`、MCP は空）と storybun（`components`）は CLI だけ。詳しくは [docs/AI-AGENTS.md](../../docs/AI-AGENTS.md)。
   パリティ表でも ❌ のまま（マニフェスト・MCP）。差別化の次の一手の候補。
4. Bun 前提であること（Bun が無い環境では初回に約 80 MB）は、依存の軽さの比較では正直に書くべき弱点。

## ファイル

| ファイル                                           | 役目                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `run.sh`                                           | 全部を順に回す（pack → 生成・インストール → build → 描画チェック → dev → install → 表） |
| `tools.ts`                                         | 比べるツールの定義（版・設定ファイル・コマンド・URL）。版はここで固定                   |
| `gen.ts`                                           | `WORK` にツールごとのプロジェクトを作り、bun でインストールする                         |
| `build.ts` / `verify.ts` / `dev.ts` / `install.ts` | 各計測。単体でも動く（使い方は各ファイルの先頭）                                        |
| `report.ts`                                        | JSON から `RESULTS.md` を作る                                                           |
| `templates/`                                       | CSF → Ladle / StoryLite / Histoire のラッパー、`soroe/test` のスタブ                    |
| `results/<commit>/`                                | 計測結果（JSON と RESULTS.md）                                                          |

メモ: Playwright の Chrome が無い環境では `BUN_CHROME_PATH` に Chrome / Chromium を指定する。
クラウドセッションでは `BUN_CHROME_PATH=/opt/pw-browsers/chromium`。
