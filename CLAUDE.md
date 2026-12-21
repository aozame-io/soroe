# CLAUDE.md

## 開発の入口

- 作業はすべて `mise run <タスク>` で行う（一覧は `mise tasks`）。package.json に scripts は無い。
- クローン直後は `mise install` の 1 回で、ツール（bun 1.5.0 ほか）と依存関係（bun install）まで揃う。
- コミット・push の前に `mise run check`（CI と同じ検査）を通す。git フック（pre-commit / pre-push。husky でも lefthook でも）も mise で動くので、`HUSKY=0` や `LEFTHOOK=0` で飛ばさない。

## Claude Code のクラウドセッション

- セッション開始時に `.claude/hooks/session-start.sh` が走り、mise 本体（npm の `@jdxcode/mise`。版は mise.toml の `min_version`）・ツール・依存関係を入れ、mise の shims を PATH の先頭に置く。コンテナ同梱の古い bun ではなく mise の bun 1.5.0 が使われる。
- 環境の許可ホストに `mise-versions.jdx.dev`（ツールの版情報）と `tuf-repo-cdn.sigstore.dev`（ツールの署名検証）が要る。api.github.com はこのリポジトリ以外を読めないので、無いと `mise install` が 403 で落ちる。
- クローンに origin/main が無いとき（pre-push が main と比べる）は、フックが取ってくる。
- 署名の検証を切って（`MISE_GITHUB_ATTESTATIONS=false` など）入れることはしない。
- `api.osv.dev` には届かないので、`mise run audit` は CI に任せる。
