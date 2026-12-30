# CLAUDE.md

## 開発の入口

- 作業はすべて `mise run <タスク>` で行う（一覧は `mise tasks`）。package.json に scripts は無い。
- クローン直後は `mise install` の 1 回で、ツール（bun 1.5.0 ほか）と依存関係（bun install）まで揃う。
- コミット・push の前に `mise run check`（CI と同じ検査）を通す。git フック（pre-commit / pre-push。husky でも lefthook でも）も mise で動くので、`HUSKY=0` や `LEFTHOOK=0` で飛ばさない。

## 構成の決まり（docs/ARCHITECTURE.md）

- どこに何を置き、何が何を import してよいかは docs/ARCHITECTURE.md。`mise run lint:arch` が import を辿って確かめる（check と pre-push に入っている）。
- `src/` は動く場所で 5 つの段に分かれる: `shared`（どちらでも）→ `story`（ストーリーを動かす）→ `ui`（ブラウザーの画面）→ `compile`（バンドラーの変換）→ `server`（Bun の機能）。上の段（後ろ）が下の段（前）を読む。`ui` と、Bun の側（`compile`・`server`）は互いに読まない。
- `src/` の直下（公開の入口だけ）と段の直下にはファイルを足さない。段の中の話題のフォルダ（`src/server/visual/` など）に置く。迷ったら docs/ARCHITECTURE.md の「どこに置くか」。
- ブラウザーで動くコード（`src/ui`・`src/story/renderers`）から辿れるファイルで、`node:*`・`Bun.*` を使わない。
- lint:arch で落ちたら、`dev-tools.config.ts` の `known` や `over` に足さずに、置き場所か読み方を直す。`known` は、前からある違反を減らしていくための一覧。
- ファイルやフォルダを動かすときは `mise run move -- <今の場所> <新しい場所>`。import・`#internal/...`・package.json の exports・設定・ドキュメントのパスまで直す。

## スクリプトは Bun の TypeScript で書く

- リポジトリのスクリプト（scripts/・tests/ の補助・bench/ など）は **シェル（.sh）ではなく、`bun <ファイル>.ts` で動く TypeScript** で書く。外のコマンドは `Bun.$` か `Bun.spawn` で呼ぶ。mise のタスクやワークフローからも `bun scripts/xxx.ts` で起こす。
- mise.toml の `run` やワークフローの `run:` に書く 1〜数行のコマンドはそのままでよい。長くなる・分岐する・使い回すなら .ts に切り出す。
- 例外はシェルでしか書けない `.claude/hooks/session-start.sh`（bun と mise を入れる前に動く）だけ。shellcheck / shfmt で見る。

## ループの文を書かない

- `for`・`for…of`・`while` などは lint が止める。`map`・`filter`・`find` などで書く。速さのため、途中で抜けるため、`await` で順番に待つためなど、
  ループが要るときだけ、直前の行に `// oxlint-disable-next-line no-restricted-syntax -- <理由>` と書いて使う。
- 決まりより前からあるループの数は、ファイルごとに `oxlint-suppressions.json` にある。**減らすだけで、増やさない**（`--suppress-all` や
  `--suppress-rule` で書き直さない）。減ったら `mise run fmt` が一覧を直すので、一緒にコミットする。

## 外から来るデータは Valibot のモデルで確かめる（docs/DATA.md）

- 設定・リクエスト・メッセージ・ファイル・URL・環境変数など、外から来るデータは Valibot のモデルで確かめ、そのあとは確かめた値と型（`InferOutput`）だけを引き回す。
  読むのは `src/shared/model/read.ts` の `readJson`・`readBody`・`read`。`JSON.parse` や `.json()` を直に呼ぶと lint が止める。
- 文字列と数には、必ずブランドと最小・最大を付ける（`src/shared/model/text.ts` の `text`・`shownText`・`amount`）。コードに書いた決まった値は `literal`・`picklist` でよい。
- 形がいくつかあるものは、目印（`type` など）で分けるユニオン（`variant`）にする。
- 前からある違反の数は `oxlint-suppressions.json` にある。減らすだけで、増やさない。

## Rust を足すとき

- 整形（rustfmt）・検査（clippy）・試験（cargo test）は npm の `@aozame/dev-tools`（`dev-tools rust`）が行い、`mise run fmt`・`check`・pre-push（試験は除く）・CI に入っている。`.rs` か `Cargo.toml` を置いた時点で効く。版は `rust-toolchain.toml`。
- 新しい crate にも試験を書き、`Cargo.lock` をコミットする。
- clippy の決まりを外すときは `#[expect(<決まり>, reason = "<理由>")]`。`dev-tools.config.ts` で決まりを足すのはよい。
- 最初の crate を足す PR で、mise.toml の `audit` に `-L <Cargo.lock>`、dependabot.yml に `cargo`、ci.yml に `target` のキャッシュも足す。

## Claude Code のクラウドセッション

- セッション開始時に `.claude/hooks/session-start.sh` が走り、mise 本体（npm の `@jdxcode/mise`。版は mise.toml の `min_version`）・ツール・依存関係を入れ、mise の shims を PATH の先頭に置く。コンテナ同梱の古い bun ではなく mise の bun 1.5.0 が使われる。
- 環境の許可ホストに `mise-versions.jdx.dev`（ツールの版情報）と `tuf-repo-cdn.sigstore.dev`（ツールの署名検証）が要る。api.github.com はこのリポジトリ以外を読めないので、無いと `mise install` が 403 で落ちる。
- クローンに origin/main が無いとき（pre-push が main と比べる）は、フックが取ってくる。
- 署名の検証を切って（`MISE_GITHUB_ATTESTATIONS=false` など）入れることはしない。
- `api.osv.dev` には届かないので、`mise run audit` は CI に任せる。

## どんな入力でも守る約束のテスト（tests/oracles）

- 「どんな入力でもこうなる」と言い切れる約束は、例を並べる試験に加えて `tests/oracles/` に書く。往復（URL に書いて読む、
  保存して読む）、操作を重ねる状態、並べ替えや統合の規則、Storybook と同じにすると決めた規則が向く。
- 書き方は `tests/oracles/catalog/sharedLinks.test.ts` を手本にし、`oracle()`（`tests/oracles/oracle.ts`）を使う。約束の文、それが
  書いてある場所（docs・Storybook の動き・決定）、入力の作り方、必ず試す端の入力を書く。
- 期待する値は、試すコードを呼ばずに出す。実装を書き写した期待値や、約束の書かれていない動きは試験にしない。
- バグを直すときは、先に端の入力を足して落ちるのを見てから直す。落ちた入力を狭めて通すことはしない。
- 動かすのは `bun test` と fast-check（Vitest は入れない）。入力は毎回同じ。広く探すときは `ORACLE_RUNS=5000 ORACLE_SEED=7`
  を付ける。抜けは `bun bench/mutation/mutate.ts <ファイル>` で見る。

## 配る大きさとビルドの上限（tests/checks/budget.json）

- `mise run test:budget`（CI の check ジョブ）が、公開する tarball のファイルの数・大きさと、examples/react のビルドが読むモジュール・書き出すファイルの量を、上限と比べる。
- 落ちたら、まず減らせないかを見る（使う側が読まないファイルを配っていないか、ビルドで要らないモジュールを読んでいないか）。要る増加なら `mise run test:budget -- --update` で上限を上げ、何が増えたかを PR に書く。

## 画面の見た目（Najimu の部品）

- Soroe 自身の画面の部品・アイコン・トークンは Najimu（<https://github.com/aozame-io/najimu>）のもの。使う分だけを `scripts/vendor/ui/` に並べ、`vendor/ui/` に束ねて `#ui`・`#ui/jsx` から読む。写しを持たず、足りないものや直したいものは Najimu に頼む。決まりは `docs/UI.md`。
- スタイルは CSS Modules（`*.module.css`）で書き、値は `--soroe-*` のトークンで書く。Stylelint の `soroe/*` が止める。外すときは `stylelint-disable-next-line <ルール> -- <理由>`。

## PR に付けるレビューの手引き（pr-review-notes スキル）

- PR を出したら・push し直したら、頼まれるのを待たずに `pr-review-notes` スキル（`.claude/skills/pr-review-notes`）を読み、その手順でレビューの手引きを PR のコメントに付ける。見る重さの点（0〜1。1 が高い）、出力の前後、図が入る。
- 画面が変わる PR では、撮る画面を PR の本文の `soroe-shots` に書く。CI が変更前と変更後を撮り、GitHub Actions の成果物に置いてコメントで貼る。画面写真をリポジトリやブランチに置かない。
- `src/`・`packages/`・ショーケースを変える PR には、CI がその PR のデモ（`<サイト>/pr/<番号>/`）へのリンクをコメントで付ける（`preview.yml`。必須チェックではない）。手元では `mise run site:pr` で同じものを作れる。
- 確かめていないことを確かめたと書かない。点を下げたいときは、段を低く書かずに確かめを足す。

## ドキュメントの訳

- `docs/` の英語が原文で、`docs/ja/`・`docs/zh/` に同じ形の訳がある。`docs/` のページを足す・直すときは、2 つの訳も同じ PR で直し、`mise run docs:translated -- <直した訳>` で印を付ける。決まりは docs/_translations.md。

## 日本語の文章は yomiyasu で整える

- `docs/ja/` のページの日本語を足す・直すときは、毎回 `yomiyasu` スキル（`.claude/skills/yomiyasu`）を読み、
  コミットの前にその手順で推敲する。頼まれるのを待たない。手順と、このリポジトリだけの決まりは docs/_translations.md の「日本語の推敲」。
- `.claude/skills/yomiyasu` は [nanaism/yomiyasu](https://github.com/nanaism/yomiyasu)（MIT）の写しなので、手で直さない。

## マージの品質基準（docs/MERGE.md）

- PR を main に入れてよい条件は docs/MERGE.md。マージする前に、1（機械が確かめる）と 2（読んで決める）を満たし、見る重さの段（低・中・高）ごとの条件も満たしているかを確かめる。
- 緑にするために基準のほうを動かさない（試験を飛ばす、上限や除外の一覧に足す、CI のジョブを外すなど。一覧は docs/MERGE.md の「抜け道を使っていない」）。要るなら訳を PR に書く。
- 点が「高」の PR は、書いたのと別のセッションか人が差分を全部読んでから入れる。見る重さの点だけで、止めも通しもしない。
- 基準を満たさないまま入れるのは、あおきがその PR についてそう言ったときだけ。

## リリース（npm への公開）

- 手順と仕組みは docs/RELEASE.md。版は `mise run release:version -- <patch|alpha|beta|rc|x.y.z>` で全パッケージ一緒に上げる。
- **正式版（`x.y.z`）に上げる PR（`release` ラベル）は Claude がマージしない。** 「リリースの承認」（環境 `release-approval`）の承認もしない。どちらも人がする。
- プレリリース（`-alpha.N`・`-beta.N`・`-rc.N`、`prerelease` ラベル）に上げる PR は、Claude がマージしてよい。
- 環境 `npm` のデプロイの承認、npm の dist-tag の手作業、`scripts/release/release.ts` の `PUBLIC_RELEASE` を true にする変更（一般公開）は、人に頼まれない限りしない。
