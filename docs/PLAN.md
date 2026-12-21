# 計画と設計の判断

Storybook の軽い代わりを Bun だけで作る。ここには「何を作るか」「なぜその形にしたか」「次に何をするか」を残す。

## ゴール

- 既存の Storybook のストーリー（CSF3）が、ほぼ書き換えずに動く
- 起動とビルドが速い（dev の起動は数十 ms、例の静的ビルドは 4 コア環境で約 60 ms）
- 依存が少ない。実行時に要るのは Bun と、使うフレームワーク（React・Preact・Vue・Svelte・Lit・hono のどれか）だけ
- Bun の新しい機能を、使える所では使う

## 全体の形

```
web-catalog dev / build
  ├─ indexer     ストーリーのファイルを実行せずに読み、index.json を作る
  │                Bun.Glob で探し、Bun.Transpiler.scan で export を取り、meta は文字列として読む
  │                JSDoc と *.docs.md は Bun.markdown（組み込みのパーサー、GFM のタグフィルタ）で HTML に
  ├─ builder     preview の入口（レンダラー・preview・各ストーリーへの動的 import）を生成して Bun.build
  ├─ server      Bun.serve の HTML ルートに preview を載せる（Bun が束ね・HMR・エラーオーバーレイを持つ）
  │                こちらは index を作り直して WebSocket で manager に知らせるだけ
  └─ static      manager・preview・index.json・CSS を 1 つのフォルダに出す（ストーリーごとに分割）

ブラウザ
  manager（親の画面、フレームワークなし） ⇄ postMessage（同じ origin だけ） ⇄ preview（iframe）
  preview: ストーリーの合成（args・decorators・loaders）→ レンダラーで描画 → play を実行
```

## 決めたこと

| 項目             | 決めたこと                                                                                  | 理由                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 実装の言語       | Bun（TypeScript）。Rust は使わない                                                          | 重い所（束ね・変換・Markdown・ファイル監視）は Bun 自身が Zig/C++ でやっている。Rust にしても速くなる所が残らず、配布と開発が重くなる |
| Rust を入れる所  | 計測でボトルネックが出たら、インデクサだけを napi のモジュールにする                        | インデクサは純粋な関数（文字列 → エントリ）なので、差し替えが閉じる。いまは 15 ストーリーで数 ms                                      |
| ストーリーの形式 | CSF3 互換。ID の規則も Storybook と同じ                                                     | 移行の手間を最小にし、URL もそのまま使える                                                                                            |
| 一覧の作り方     | 実行せずに静的に読む                                                                        | 起動を速くし、壊れたファイルがあっても他は動く。動的な title などは実行時の値を使う                                                   |
| dev の再読み込み | Bun の HMR に任せる                                                                         | 自前で束ね直さないので、変更から反映までが速い                                                                                        |
| manager の画面   | フレームワークなし                                                                          | 利用者のレンダラーと独立させ、配る JS を小さく保つ                                                                                    |
| レンダラー       | React・Preact・Vue・Svelte・Lit・hono/jsx・vanilla と、自作の差し込み口（`RendererModule`） | 主なフレームワークを一通り。どれも args を変えても部品の状態が残るように描き直す                                                      |
| .vue / .svelte   | Bun のバンドラープラグインで変換し、`bunfig.toml` の `[serve.static] plugins` に書く        | dev サーバー（`Bun.serve`）はプラグインを bunfig からしか受け取らない。`build` も同じ所を読めば設定が 1 か所で済む                    |
| Solid            | 今は入れない                                                                                | Solid 2 の JSX 変換（babel-preset-solid）がまだ rc。安定したら Bun のプラグインとして足す                                             |
| play の道具      | `find` / `type` / `waitFor` / `assert` / `sleep` だけを自前で持つ                           | testing-library を入れずに済む最小限。必要なら利用者が好きなものを使える                                                              |
| 型と lint        | 厳格な tsconfig と `bun lint --type-aware`。外から来る値は型ガードで絞る                    | ストーリーは利用者が書くもので、何が来るか分からない。`as` で信じずに確かめる                                                         |
| ビルドキャッシュ | いまは入れない。大規模リポで計測して遅くなったら検討する                                    | 例の静的ビルドは約 60 ms、dev は Bun の HMR が差分だけを束ねる。キャッシュの無効化を誤るほうが害が大きい                              |

## できていること

- CSF3: meta / story / args / argTypes / decorators / loaders / play / parameters / tags / includeStories / excludeStories / CSF2 の関数ストーリー
- Controls（型からの推測、`table.category`、リセット）、Actions、Interactions（段ごとの結果）、Code（ソースの断片）
- Docs ページ（自動）と Markdown の単独ページ、JSDoc の説明
- ツールバー: 背景・グリッド・アウトライン・ビューポート・ズーム・globalTypes・テーマ
- URL に args と globals を残す、キーボード操作
- dev: HMR、index の作り直し、エラーの帯、設定ファイルの読み直し
- 静的ビルド、`preview` コマンド、`init` コマンド
- ポータブルストーリー（`composeStories`）で単体テストに使う

## 次にやること（優先順）

1. **E2E を CI に入れる**: いまは手元の Playwright で確かめている（Controls・Actions・play・Docs・HMR・状態の保持・3 つのレンダラー）。`mise run test:e2e` として CI に足す
2. **ストーリーの検査ランナー**: 全ストーリーを描画して play を回し、失敗を一覧にする（Storybook の test-runner に当たる）
3. **アクセシビリティのパネル**: axe-core を preview で回して違反を出す
4. **Solid のレンダラー**: Solid 2 の JSX 変換が安定したら、Vue・Svelte と同じくプラグインつきで足す
5. **大きなリポジトリでの計測**: ストーリーが数千のとき、インデクサが重ければ Rust（napi）に差し替える
6. **npm への公開**: いまは TypeScript のまま Bun で動かす前提。Node でも使うなら束ねたものを出す
