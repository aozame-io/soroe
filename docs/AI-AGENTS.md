# AI エージェント向け機能の調査（2026-12-21）

Storybook と似たツールが「AI のコーディングエージェント（Claude Code・Codex・Copilot など）向け」に何を用意しているかを、
一次情報（公式ドキュメントと、npm に公開されているパッケージの中身）で確かめた。最後に soroe が何をどの順で足すかの提案を書く。

調べた版: Storybook 11.0.7（`storybook`・`@storybook/addon-mcp`・`@storybook/mcp`）、Histoire 1.0.0-beta.7、Openstory 0.1.0、
StoryLite 1.6.1、Ladle 5.1.1、storybun（GitHub の README）、Blazing Story（公式ドキュメント）。

## まず用語

- **マニフェスト**: 「どんな部品があって、props は何で、使い方の例（ストーリーのコード）は何か」を 1 つの JSON にまとめたもの。
  エージェントはこれを読むと、ソースを grep せずに既存の部品を見つけて、正しい props で使える。
- **MCP**（Model Context Protocol）: エージェントが外部のツールを関数のように呼ぶための標準の通信方式。
  ツール側が「`docs-list` というツールがあります、引数はこれ」と申告し、エージェントがそれを呼ぶ。
- **スキル**（Agent Skills）: リポジトリに置く短い手順書（`.claude/skills/<名前>/SKILL.md` など）。
  エージェントは場面に合うスキルを読み、そこに書かれたコマンドを実行する。MCP と違ってサーバーが要らない。
- **AGENTS.md**: エージェント向けの README。リポジトリのルートに置くと、多くのエージェントが毎回読む。

## ツールごとの中身

### Storybook 11（いちばん作り込まれている）

Storybook 11 は「エージェント体験」を大きな柱にしていて、中身は 4 層になっている。

#### 1. マニフェスト（土台）

| URL                          | 中身                                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/manifests/components.json` | 部品ごとに `id`・`name`・`path`・`import`（import 文）・`description`・`summary`・`jsDocTags`・props（docgen の結果）・`stories`（各ストーリーの `id`・`name`・`snippet` = コード） |
| `/manifests/docs.json`       | MDX のページごとに `id`・`name`・`path`・`title`・`content`（MDX のソース）                                                                                                         |
| `/manifests/components.html` | 上の 2 つを人が読める形で見るデバッガー。生成のエラー・警告も出る                                                                                                                   |

- dev サーバーでも静的ビルドでも出る。設定は `features.componentsManifest`（MCP アドオンを入れると有効）。
- 載せたくないものはタグ `!manifest` で外す（ストーリー・ファイル単位・MDX の `<Meta tags={['!manifest']} />`）。`manifest` は既定のタグ。
- props の取り出しは `features.docgenServer`（サーバー側の docgen）。React は react-docgen 系、Vue は vue-component-meta、Svelte は svelte2tsx など。
- ドキュメントは「スキーマは公開 API ではなく変わりうる」と明記している。実際、型には `v`（版）があり V0 と V1 が並んでいる。

エージェントにできること: 「ボタンを作って」と言われたときに、新しく作る前に既存の `Button` を見つけ、その props とストーリーの書き方をまねる。
存在しない props をでっち上げるのを防ぐのが一番の狙い。

出典: [Manifests](https://storybook.js.org/docs/ai/manifests)、`storybook@11.0.7` の `ComponentsManifest` 型

#### 2. `storybook tools` CLI（エージェントが叩くコマンド）

npm の `storybook@11.0.7` の中に、エージェント向けのサブコマンドが入っている（ドキュメントのページには全部は書かれていないので、パッケージの中身で確認）。

| コマンド                                                           | できること                                                                            | 条件                     |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------ |
| `storybook tools docs list`                                        | 全部品と docs ページの一覧（id 付き）                                                 | マニフェスト             |
| `storybook tools docs show --id <id>`                              | 1 部品の props と使い方の例                                                           | マニフェスト             |
| `storybook tools docs show-story --storyId <id>`                   | 1 ストーリーのコード                                                                  | マニフェスト             |
| `storybook tools stories changed`                                  | コミットしていない変更が影響するストーリー                                            | モジュールグラフ（Vite） |
| `storybook tools stories find-by-component --componentPaths '[…]'` | ある部品ファイルを使っているストーリー                                                | モジュールグラフ（Vite） |
| `storybook tools stories preview --stories '[…]'`                  | ストーリーへの直リンク                                                                | dev サーバー             |
| `storybook tools test run [files…] [--changed [ref]]`              | ストーリーのテスト（play と a11y）を Vitest で回す。`--json` あり。失敗で終了コード 1 | Vitest アドオン          |
| `storybook tools review create --input '{…}'`                      | 「レビュー」を作る（下の 4）                                                          | dev サーバー             |

composition（`refs`）で取り込んだ別の Storybook も、マニフェストがあれば `--storybookId` で引ける。

#### 3. スキルと AGENTS.md（Storybook 11 の推奨）

- `storybook init` か `npx storybook automigrate skills` で、`storybookjs/skills` リポジトリの、入っている Storybook と同じ版のスキルを
  `.claude/skills/` と `.agents/skills/` にコピーする（中では `npx skills@latest add storybookjs/skills#v11.0.7 --agent claude-code universal --copy`）。
  版は `skills-lock.json` に残り、`storybook upgrade` で更新される。
- スキルは 6 つ: `/storybook-setup`、`/storybook-upgrade`、`/component-docs`（部品を調べる）、`/write-stories`（この版・このプロジェクトでの
  ストーリーの書き方）、`/test-stories`（テストを回す）、`/ui-review`（レビューを作る）。中身は `storybook skills <id>` が
  フレームワーク・設定に合わせて組み立てる。
- `AGENTS.md`（と、AGENTS.md を読み込んでいない `CLAUDE.md`）に、目印で囲った「Storybook」節を足す。中身は
  「UI を変えるときは ① 部品を調べる → ② ストーリーを書く → ③ `storybook tools test run` → ④ `/ui-review` を案内する」という手順。
  目印を消せば以後のアップグレードで上書きされない。

ドキュメントは MCP より**スキルを推奨**している。理由は「リポジトリに入るので全員が同じ版を使えて、dev サーバーも要らない」。

出典: [Connect your agent](https://storybook.js.org/docs/ai/connect.md)、[AGENTS.md](https://storybook.js.org/docs/ai/agents-md.md)、
[component-docs](https://storybook.js.org/docs/ai/skills/component-docs.md)、`storybook@11.0.7` の `dist/cli/skills`

#### 4. MCP サーバー（`@storybook/addon-mcp`）とレビュー

- アドオンを入れると、dev サーバーの `/mcp`（例 `http://localhost:6006/mcp`、HTTP）に MCP サーバーが立つ。パスは `endpoint` で変えられる。
- ツールは上の CLI と同じもの: `docs-list`・`docs-show`・`docs-show-story`（docs）、`stories-preview`・`stories-changed`・
  `stories-find-by-component`・`review-create`（dev）、`test-run`（test）。`/mcp` をブラウザで開くと、使えるツールの一覧とデバッガーへのリンクが出る。
- MCP でつないでも、手順の本文は `npx storybook skills <id> --mcp` で読ませるので、エージェントにはシェルも要る。
- **レビュー（`/ui-review`）**: エージェントが「変更の要約」と「影響するストーリーを 2〜5 のまとまりに分けたもの」を `review create` で
  dev サーバーに送ると、Storybook の画面にレビューのページ（要約・まとまりごとのサムネイル・前後の移動）とサイドバーのウィジェットが出る。
  ファイルが後から変わると「古いかも」の帯が出る。人が「AI が何を変えたか」を Storybook 上でまとめて見るための機能。
- **公開した Storybook**: Chromatic に上げると `<公開 URL>/mcp` に docs 系だけの MCP が立つ。自前で立てるなら
  `@storybook/mcp`（ライブラリ。`createStorybookMcpHandler()` に `components.json`・`docs.json` を読ませる、Node 22.12+）。
  つまり**マニフェストさえ Storybook と同じ形で出せば、公開側の MCP は公式のライブラリで立てられる**。

エージェントにできること: 社内のデザインシステムの Storybook（ローカルに無い）から部品と props を引く、変更したストーリーだけテストする、
変更の確認ページを人に渡す。

出典: [MCP server](https://storybook.js.org/docs/ai/reference/mcp-server.md)、[UI review](https://storybook.js.org/docs/ai/skills/ui-review.md)、
[Use a published Storybook](https://storybook.js.org/docs/ai/published-storybook.md)、`@storybook/addon-mcp@11.0.7`・`@storybook/mcp@11.0.7` の README と中身

### Histoire 1.0.0-beta.7（MCP が一番深い。ブラウザ操作まで）

- **MCP サーバー**: 2 通り。`histoire mcp --root <dir>`（stdio、エージェントが起動する）と、`histoire dev` が出す HTTP（例 `http://127.0.0.1:6007/mcp`、
  `HISTOIRE_MCP_TOKEN` で Bearer 認証）。
- **ツール**（約 15 個）:
  - カタログ: `histoire_get_project`（状態と使える機能）、`histoire_list_stories`（検索・ページ送り）、`histoire_get_story`（バリアント）、
    `histoire_get_docs`・`histoire_get_source`（ドキュメントとソース）、`histoire_get_preview`（共有用 URL）
  - ブラウザでの検査: `histoire_inspect_variant`（状態と props）、`histoire_inspect_dom`（DOM と位置・大きさ）、
    `histoire_inspect_accessibility`（ARIA のスナップショット）、`histoire_get_runtime_diagnostics`（起動時のエラー）
  - 重い処理（非同期のジョブ）: `histoire_capture_screenshot`（PNG）、`histoire_run_tests`（ストーリーのテスト）、
    `histoire_get_operation`・`histoire_cancel_operation`
  - カタログの版（`expectedRevision`）を渡すと、HMR で対象が変わったときに検出できる。
- **スキル**: npm パッケージに `skills/` が同梱（`histoire`・`histoire-mcp`・`histoire-testing`）。設定・MCP の使い方・テストの書き方。

エージェントにできること: 部品を探す・ソースとドキュメントを読む、に加えて、**実際に描画した結果の DOM・a11y ツリー・スクリーンショットを
取って自分の変更を目で確かめる**ところまで MCP だけでできる。Storybook の MCP にはスクリーンショットや DOM 検査は無い。

出典: `histoire@1.0.0-beta.7` の `skills/histoire-mcp/SKILL.md` と `dist/node/mcp`

### Openstory 0.1.0（「Storybook for Agents」を名乗るが、MCP はまだ空）

- CLI: `openstory list`（全ストーリーの一覧、`--json`・`--filter`）、`openstory inspect <id>`（1 ストーリーの title・import・export・args・
  argTypes・parameters・tags・play の有無）、`openstory generate [対象]`（部品のファイルから CSF3 のストーリーを作る）。
- dev サーバーは `/__openstory/manifest.json` にストーリーの一覧を出す。
- `--components` で、ストーリーのファイルが無くても全部品のストーリーをメモリ上で合成する。
- **MCP は 0.1.0 ではプレースホルダー**（`openstory/mcp` の中身は `MCP_PLACEHOLDER = true` だけ）。
- `generate` は AI ではなく静的解析（PascalCase の export を探して雛形を書く）。

エージェントにできること: CLI で一覧と詳細を JSON で取る。props の型やドキュメントは出ない。

出典: `openstory@0.1.0` の README と `dist/cli.mjs`・`dist/mcp.mjs`、[GitHub](https://github.com/millionco/openstory)

### storybun（npm 未公開、MCP 無し）

- `storybun components [検索語]`: ストーリーから「どの部品があるか」の目録を作る。1 行 1 部品の索引（名前・import のパス・要約）、
  検索すると上位 5 件を詳しく（import 文・ソースの位置・JSDoc・`cva`/`tv` のバリアントと既定値・ストーリー）。`--json`・`--full`。
- README が「コーディングエージェントが grep の代わりに使う入口」とはっきり書いている。大きいプロジェクトでは全部出すと数 MB になるので、
  **検索を入口にしている**のが設計の要点。
- ほかに `storybun list`（ストーリーのキー）、`storybun shot`（1 ストーリーの PNG）。

出典: [clusterize/storybun の README](https://github.com/clusterize/storybun)

### Blazing Story（Blazor 向け。参考）

- MCP（`/mcp/blazingstory`、Streamable HTTP）に `getComponents`・`getComponentParameters`・`getComponentStories`・`getCustomPages`・
  `getCustomPageContent`・`searchCustomPages`（BM25 の全文検索）。中身は Storybook の docs 系ツールとほぼ同じ役割。
- スキルは別リポジトリ（`gh skill install BlazingStory/agent-skills`）で、ストーリーとアドオンを書く手順。

出典: [MCP Server Feature](https://blazingstory.github.io/docs/mcp-server-feature)、[Agent Skills](https://blazingstory.github.io/docs/agent-skills)

### Ladle 5.1.1・StoryLite 1.6.1（AI 向けの機能は無い）

- **Ladle**: AI 向けの機能は無い。ビルドと dev で `meta.json`（全ストーリーの id・名前・ファイル・行・`meta`）を出すが、
  これはテストやスクリーンショットの道具向けで、props も使い方の例も入っていない。
- **StoryLite**: カタログ側の機能は無い。README の「llms.txt」は、StoryLite 自身のドキュメントを Context7 経由で AI に読ませるバッジのことで、
  ユーザーのカタログを AI に見せる機能ではない（`bench/lightweight/README.md` の機能表の「🟡 llms.txt」はこれに合わせて直した）。

## 並べると

|                          | Storybook 11                                | Histoire 1.0β              | Openstory 0.1        | storybun             | Ladle / StoryLite | soroe（今）                        |
| ------------------------ | ------------------------------------------- | -------------------------- | -------------------- | -------------------- | ----------------- | ---------------------------------- |
| 部品・props の一覧       | ✅ `components.json`                        | ✅ MCP                     | 🟡 ストーリーのみ    | ✅ `components`      | ❌                | 🟡 `index.json` と docgen はある   |
| 使い方の例（コード）     | ✅ `snippet`                                | ✅ ソース                  | ❌                   | ✅                   | ❌                | 🟡 Docs の Source ブロックのみ     |
| エージェント用 CLI       | ✅ `storybook tools …`                      | ✅（`histoire test` など） | ✅ `list`・`inspect` | ✅                   | ❌                | ❌                                 |
| MCP                      | ✅ dev の `/mcp`・公開側は `@storybook/mcp` | ✅ stdio と HTTP           | ❌（空）             | ❌                   | ❌                | ❌                                 |
| スキル・AGENTS.md        | ✅ 6 スキル、自動で入れて版を追う           | ✅ 3 スキル同梱            | ❌                   | ❌                   | ❌                | ❌                                 |
| 変更が影響するストーリー | ✅ `stories changed`・`test run --changed`  | ❌                         | ❌                   | ✅ `snapshot`（VRT） | ❌                | ❌                                 |
| 描画結果を見る           | 🟡 テストと a11y の結果                     | ✅ DOM・a11y ツリー・PNG   | ❌                   | ✅ `shot`            | ❌                | 🟡 `soroe test`（play・a11y・VRT） |
| 人向けのレビュー画面     | ✅ `/ui-review`                             | ❌                         | ❌                   | ❌                   | ❌                | ❌                                 |

## soroe への提案

方針は「独自機能は控え、Storybook の仕様に合わせる」なので、**Storybook 11 の形（URL・JSON の形・コマンド名・タグ）をそのまま**なぞる。
Histoire の DOM 検査や storybun の検索は良い所もあるが、Storybook に無いので入れない。

### 足す順番

1. **マニフェスト（`/manifests/components.json`・`docs.json`・`components.html`）** — いちばん先。**実装済み**（[docs/ai/manifests.md](ai/manifests.md)、`mise run test:manifest-mcp` で公式の `@storybook/mcp` が読めることを確かめる）。
   - 材料はもうある: `index.json`（ストーリーの一覧）、docgen（React・Vue ほか）、JSDoc の読み取り、`manifest` タグ（既定のタグとして実装済み）、
     composition（`refs`）。足すのは「部品ごとにまとめ直して、ストーリーのコードを `snippet` に入れて書き出す」部分と、`features.componentsManifest`。
   - これだけで、**公式の `@storybook/mcp`（Chromatic の公開 MCP と同じもの）がそのまま soroe のビルド結果で動く**ようになる。
     Chromatic を使わない（決定済み）利用者にも「公開したカタログを AI に読ませる」道ができる。
   - 形が Storybook と同じかは、開発用の依存として `@storybook/mcp` を入れ、soroe が出した JSON を読ませるテストで確かめる（本体の依存はゼロのまま）。
   - 注意: Storybook 自身が「スキーマは公開 API ではない」と書いている。版（`v`）を見て、11.0.7 の形に固定して追う。
2. **`soroe tools` の docs と test** — `docs list`・`docs show`・`docs show-story`（マニフェストを読むだけ。**実装済み**、[docs/ai/tools.md](ai/tools.md)。出力は `@storybook/mcp` と 1 文字まで同じことを `mise run test:manifest-mcp` で確かめる）と、
   `test run [files…] [--changed [ref]] [--json] [--a11y false]`（**実装済み**。soroe の runner で回し、出力の文面は addon-vitest と同じ）。
3. **スキルと AGENTS.md の節**（`component-docs`・`write-stories`・`test-stories`・`ui-review`・`setup` と `--mcp` は**実装済み**、[docs/ai/skills.md](ai/skills.md)。`soroe skills install` で置く）— `soroe init`（と移行用のコマンド）で `.claude/skills/`・`.agents/skills/` に 6 つのスキル相当を置き、
   AGENTS.md に目印付きの節を足す。中身は `storybook` を `soroe` に読み替えた手順。Storybook 本体（MIT）の `dist/cli/skills` が組み立てる文面は
   下敷きにできる（`storybookjs/skills` リポジトリのライセンスは未確認）が、名前とロゴは使わない（商標の方針どおり）。
   エージェントにとっては 1〜2 があって初めて意味が出るので、この順。
4. **`stories changed`・`stories find-by-component`・`test run --changed`**（3 つとも**実装済み**。ストーリーファイルから静的 import をたどる自前のグラフ。SB の出力と同じことを examples/apps/react で確認）— Bun.build の metafile（入力ファイルの依存）から
   「この部品ファイルを使うストーリー」を引く。パリティ表の 9（Change detection）と同じ土台なので、そちらと一緒にやる。
5. **MCP サーバー（dev の `/mcp`）**（SB の全ツールが**実装済み**、[docs/ai/mcp.md](ai/mcp.md)）— 2〜4 の同じ処理を MCP の名前（`docs-list` など）で出すだけ。ただし Storybook 自身が
   スキルを推奨しているので優先度は低め。依存ゼロの方針なので、MCP の Streamable HTTP（JSON-RPC）を自前で最小限に書くか、
   `@storybook/mcp` を任意の依存として読む形にするかは、そのときに決める。
6. **レビュー（`review create` と `/ui-review` の画面）**（**実装済み**。`stories preview` も）— 管理画面にページとサイドバーのウィジェットが要り、一番大きい。最後。

### やらない・後回し

- Chromatic の公開 MCP（Chromatic とは連携しない、決定済み）。代わりに 1 の「`@storybook/mcp` で自前で立てられる」をドキュメントに書く。
- Openstory の `generate`（部品から雛形を作る）: Storybook 11 では `/storybook-setup` スキルがエージェントに書かせる形で、
  静的な生成コマンドは無い。
- ~~Histoire の DOM・a11y ツリー・スクリーンショットの MCP ツール~~: ユーザーが「SB に無い良いものは作ってよい」と決めたので、
  SB 互換の後に `soroe tools inspect dom / a11y-tree / screenshot`（MCP は `inspect-*`）として**実装済み**（[docs/ai/tools.md](ai/tools.md)）。

### 正直なところ

- AI 向けの機能は Storybook 10.x〜11 の間に形が何度も変わっている（MCP 中心 → スキル中心）。追いかけるコストは高い。
  1（マニフェスト）は形が比較的固く、公式の MCP ライブラリにそのまま乗れるので、投資の割に効く。3 以降は Storybook の次の版を見てからでも遅くない。
- 「軽量系の中で AI 向けの入口が無いのは soroe だけ」というより、**ちゃんと動くものを出しているのは Storybook と Histoire だけ**
  （Openstory の MCP は空、StoryLite・Ladle は無し、storybun は CLI のみ）。差別化というより、Storybook からの乗り換えで
  「AI の連携が消える」のを防ぐための機能、と見るのが正しい。
