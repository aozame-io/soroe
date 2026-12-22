# CLAUDE.md

## 開発の入口

- 作業はすべて `mise run <タスク>` で行う（一覧は `mise tasks`）。package.json に scripts は無い。
- クローン直後は `mise install` の 1 回で、ツール（bun 1.5.0 ほか）と依存関係（bun install）まで揃う。
- コミット・push の前に `mise run check`（CI と同じ検査）を通す。git フック（pre-commit / pre-push。husky でも lefthook でも）も mise で動くので、`HUSKY=0` や `LEFTHOOK=0` で飛ばさない。

## スクリプトは Bun の TypeScript で書く

- リポジトリのスクリプト（scripts/・tests/ の補助・bench/ など）は **シェル（.sh）ではなく、`bun <ファイル>.ts` で動く TypeScript** で書く。外のコマンドは `Bun.$` か `Bun.spawn` で呼ぶ。mise のタスクやワークフローからも `bun scripts/xxx.ts` で起こす。
- mise.toml の `run` やワークフローの `run:` に書く 1〜数行のコマンドはそのままでよい。長くなる・分岐する・使い回すなら .ts に切り出す。
- 例外はシェルでしか書けない 2 本だけ: `.claude/hooks/session-start.sh`（bun と mise を入れる前に動く）と `scripts/hook-env.sh`（lefthook の rc。sh が source する）。この 2 本は shellcheck / shfmt で見る。

## Claude Code のクラウドセッション

- セッション開始時に `.claude/hooks/session-start.sh` が走り、mise 本体（npm の `@jdxcode/mise`。版は mise.toml の `min_version`）・ツール・依存関係を入れ、mise の shims を PATH の先頭に置く。コンテナ同梱の古い bun ではなく mise の bun 1.5.0 が使われる。
- 環境の許可ホストに `mise-versions.jdx.dev`（ツールの版情報）と `tuf-repo-cdn.sigstore.dev`（ツールの署名検証）が要る。api.github.com はこのリポジトリ以外を読めないので、無いと `mise install` が 403 で落ちる。
- クローンに origin/main が無いとき（pre-push が main と比べる）は、フックが取ってくる。
- 署名の検証を切って（`MISE_GITHUB_ATTESTATIONS=false` など）入れることはしない。
- `api.osv.dev` には届かないので、`mise run audit` は CI に任せる。

## 画面の見た目（packages/ui）

- Soroe 自身の画面の色・文字・余白・部品は `packages/ui`（デザインシステム）にある。決まりは `packages/ui/docs/Rules.mdx`、開くのは `mise run dev:ui`。
- スタイルは CSS Modules（`*.module.css`）で書き、値は `--soroe-*` のトークンで書く。Stylelint の `soroe/*` が止める。外すときは `stylelint-disable-next-line <ルール> -- <理由>`。

## ドキュメントの訳

- `docs/` の英語が原文で、`docs/ja/`・`docs/zh/` に同じ形の訳がある。`docs/` のページを足す・直すときは、2 つの訳も同じ PR で直し、`mise run docs:translated -- <直した訳>` で印を付ける。決まりは docs/_translations.md。

## リリース（npm への公開）

- 手順と仕組みは docs/RELEASE.md。版は `mise run release:version -- <patch|alpha|beta|rc|x.y.z>` で 4 パッケージ一緒に上げる。
- **正式版（`x.y.z`）に上げる PR（`release` ラベル）は Claude がマージしない。** 「リリースの承認」（環境 `release-approval`）の承認もしない。どちらも人がする。
- プレリリース（`-alpha.N`・`-beta.N`・`-rc.N`、`prerelease` ラベル）に上げる PR は、Claude がマージしてよい。
- 環境 `npm` のデプロイの承認、npm の dist-tag の手作業、`scripts/release.ts` の `PUBLIC_RELEASE` を true にする変更（一般公開）は、人に頼まれない限りしない。
